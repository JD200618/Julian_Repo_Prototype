<?php
// ─────────────────────────────────────────────────────────────────────────────
// orders.php — Place and retrieve orders
// Place at: C:/xampp/htdocs/api/orders.php
// ─────────────────────────────────────────────────────────────────────────────
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once 'db.php';

// Loyalty rule: every full £10 spent earns 10 points.
function loyalty_points_from_total(float $total): int {
    return max(0, (int) floor($total / 10) * 10);
}

// ── GET ───────────────────────────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET') {

    // ── Branch A: Producer views orders for their products ────────────────────
    // URL: orders.php?producer_id=5
    if (isset($_GET['producer_id'])) {
        $producer_id = intval($_GET['producer_id']);

        if (!$producer_id) {
            echo json_encode(['success' => false, 'message' => 'producer_id is required.']);
            exit();
        }

        // Join orders → products — only returns orders for THIS producer's items
        $stmt = $pdo->prepare(
            'SELECT o.id,
                    o.customer_id,
                    o.product_id,
                    o.name,
                    o.producer,
                    o.type,
                    o.amount,
                    o.cost,
                    o.points,
                    o.order_type,
                    o.scheduled_for,
                    o.created_at,
                    p.name       AS product_name,
                    p.category   AS product_category,
                    p.quantity   AS stock_remaining
             FROM   orders   o
             JOIN   products p ON o.product_id = p.id
             WHERE  p.producer_id = :pid
             ORDER  BY o.id DESC'
        );
        $stmt->execute([':pid' => $producer_id]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => true,
            'orders'  => $rows,
            'count'   => count($rows),
        ]);
        exit();
    }

    // ── Branch B: Customer views their own order history ──────────────────────
    // URL: orders.php?customer_id=3
    $customer_id = intval($_GET['customer_id'] ?? 0);

    if (!$customer_id) {
        echo json_encode(['success' => false, 'message' => 'customer_id is required.']);
        exit();
    }

    $stmt = $pdo->prepare(
        'SELECT * FROM orders WHERE customer_id = :cid ORDER BY id DESC'
    );
    $stmt->execute([':cid' => $customer_id]);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $pts = $pdo->prepare('SELECT loyalty_points FROM users WHERE id = :id');
    $pts->execute([':id' => $customer_id]);
    $userRow = $pts->fetch();

    echo json_encode([
        'success'        => true,
        'orders'         => $rows,
        'loyalty_points' => (int)($userRow['loyalty_points'] ?? 0),
    ]);
    exit();
}

// ── POST — place a new order ──────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    $customer_id   = intval($body['customer_id'] ?? 0);
    $order_type    = in_array(trim($body['order_type'] ?? ''), ['Online','Delivery','Pickup']) ? trim($body['order_type']) : 'Online';
    $scheduled_for = trim($body['scheduled_for']   ?? '') ?: null;

    // New preferred format: one purchase request contains all basket lines.
    // We still support the old single-item format to avoid instant breakage.
    $items = [];
    if (!empty($body['items']) && is_array($body['items'])) {
        $items = $body['items'];
    } else {
        $items[] = [
            'product_id' => intval($body['product_id'] ?? 0),
            'quantity'   => max(1, intval($body['quantity'] ?? 1)),
            'amount'     => trim($body['amount'] ?? ''),
        ];
    }

    if (!$customer_id || empty($items)) {
        echo json_encode(['success' => false, 'message' => 'Customer and order items are required.']);
        exit();
    }

    try {
        $pdo->beginTransaction();

        $customerCheck = $pdo->prepare('SELECT id FROM users WHERE id = :id LIMIT 1');
        $customerCheck->execute([':id' => $customer_id]);
        if (!$customerCheck->fetch(PDO::FETCH_ASSOC)) {
            throw new RuntimeException('Customer account not found.');
        }

        $productQuery = $pdo->prepare(
            'SELECT id, name, producer, category, grams, amount, cost, quantity, active
             FROM products
             WHERE id = :id
             LIMIT 1
             FOR UPDATE'
        );

        $validatedItems = [];
        $totalSpend = 0.0;

        foreach ($items as $rawItem) {
            $product_id = intval($rawItem['product_id'] ?? 0);
            $quantity = max(1, intval($rawItem['quantity'] ?? 1));
            $amount = trim($rawItem['amount'] ?? '');

            if (!$product_id) {
                throw new RuntimeException('Each basket line must include a valid product.');
            }

            $productQuery->execute([':id' => $product_id]);
            $product = $productQuery->fetch(PDO::FETCH_ASSOC);

            if (!$product) {
                throw new RuntimeException('One of the selected products no longer exists.');
            }
            if (!(int) $product['active']) {
                throw new RuntimeException($product['name'] . ' is no longer available for purchase.');
            }
            if ($quantity > (int) $product['quantity']) {
                throw new RuntimeException(
                    $product['name'] . ' only has ' . (int) $product['quantity'] . ' left in stock.'
                );
            }

            $lineCost = round((float) $product['cost'] * $quantity, 2);
            $displayAmount = $amount ?: ($quantity . 'x ' . trim($product['grams'] ?: $product['amount'] ?: $product['name']));

            $validatedItems[] = [
                'product_id' => (int) $product['id'],
                'name'       => $product['name'],
                'producer'   => $product['producer'],
                'type'       => $product['category'],
                'amount'     => $displayAmount,
                'quantity'   => $quantity,
                'cost'       => $lineCost,
            ];
            $totalSpend += $lineCost;
        }

        $insertOrder = $pdo->prepare(
            'INSERT INTO orders
                (customer_id, product_id, name, producer, type, amount,
                 cost, points, order_type, scheduled_for, created_at)
             VALUES
                (:customer_id, :product_id, :name, :producer, :type, :amount,
                 :cost, :points, :order_type, :scheduled_for, NOW())'
        );
        $deductStock = $pdo->prepare('UPDATE products SET quantity = quantity - :qty WHERE id = :id');

        $runningSpend = 0.0;
        $orderIds = [];
        foreach ($validatedItems as $item) {
            // We assign points when the running basket total crosses each £10 boundary.
            // This keeps the purchase total correct even though the basket is stored as multiple rows.
            $pointsBefore = loyalty_points_from_total($runningSpend);
            $runningSpend = round($runningSpend + $item['cost'], 2);
            $pointsAfter = loyalty_points_from_total($runningSpend);
            $linePoints = $pointsAfter - $pointsBefore;

            $insertOrder->execute([
                ':customer_id'   => $customer_id,
                ':product_id'    => $item['product_id'],
                ':name'          => $item['name'],
                ':producer'      => $item['producer'],
                ':type'          => $item['type'],
                ':amount'        => $item['amount'],
                ':cost'          => $item['cost'],
                ':points'        => $linePoints,
                ':order_type'    => $order_type,
                ':scheduled_for' => $scheduled_for,
            ]);
            $orderIds[] = (int) $pdo->lastInsertId();

            $deductStock->execute([
                ':qty' => $item['quantity'],
                ':id'  => $item['product_id'],
            ]);
        }

        $totalPoints = loyalty_points_from_total($totalSpend);
        $pdo->prepare(
            'UPDATE users SET loyalty_points = loyalty_points + :pts WHERE id = :id'
        )->execute([':pts' => $totalPoints, ':id' => $customer_id]);

        $pdo->commit();

        echo json_encode([
            'success'       => true,
            'message'       => 'Order placed.',
            'order_ids'     => $orderIds,
            'points_earned' => $totalPoints,
            'total_spend'   => round($totalSpend, 2),
        ]);
        exit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        echo json_encode([
            'success' => false,
            'message' => $e->getMessage(),
        ]);
        exit();
    }
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
