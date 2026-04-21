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

    $customer_id   = intval($body['customer_id']   ?? 0);
    $product_id    = intval($body['product_id']    ?? 0);
    $name          = trim($body['name']            ?? '');
    $producer      = trim($body['producer']        ?? '');
    $type          = trim($body['type']            ?? '');
    $amount        = trim($body['amount']          ?? '');
    $cost          = floatval($body['cost']         ?? 0);
    $points        = intval($body['points']         ?? 10);
    $order_type    = in_array(trim($body['order_type'] ?? ''), ['Online','Delivery','Pickup']) ? trim($body['order_type']) : 'Online';
    // NEW: optional scheduled date-time for Delivery / Pickup orders
    $scheduled_for = trim($body['scheduled_for']   ?? '') ?: null;

    if (!$customer_id || !$name || $cost <= 0) {
        echo json_encode(['success' => false, 'message' => 'Invalid order data.']);
        exit();
    }

    $stmt = $pdo->prepare(
        'INSERT INTO orders
            (customer_id, product_id, name, producer, type, amount,
             cost, points, order_type, scheduled_for, created_at)
         VALUES
            (:customer_id, :product_id, :name, :producer, :type, :amount,
             :cost, :points, :order_type, :scheduled_for, NOW())'
    );
    $stmt->execute([
        ':customer_id'   => $customer_id,
        ':product_id'    => $product_id,
        ':name'          => $name,
        ':producer'      => $producer,
        ':type'          => $type,
        ':amount'        => $amount,
        ':cost'          => $cost,
        ':points'        => $points,
        ':order_type'    => $order_type,
        ':scheduled_for' => $scheduled_for,
    ]);

    // Award loyalty points
    $pdo->prepare(
        'UPDATE users SET loyalty_points = loyalty_points + :pts WHERE id = :id'
    )->execute([':pts' => $points, ':id' => $customer_id]);

    // Deduct stock
    if ($product_id) {
        $pdo->prepare(
            'UPDATE products SET quantity = GREATEST(0, quantity - 1) WHERE id = :id'
        )->execute([':id' => $product_id]);
    }

    echo json_encode([
        'success'       => true,
        'message'       => 'Order placed.',
        'id'            => $pdo->lastInsertId(),
        'points_earned' => $points,
    ]);
    exit();
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
