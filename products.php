<?php
// ─────────────────────────────────────────────────────────────────────────────
// products.php — Manage products (producers add; shop page reads)
// Place at: C:/xampp/htdocs/api/products.php
// ─────────────────────────────────────────────────────────────────────────────
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: GET, POST, DELETE, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once 'db.php';

// Converts a numeric cost into the loyalty rule Architect asked for:
// every full £10 spent earns 10 points.
function points_from_cost(float $cost): int {
    return max(0, (int) floor($cost / 10) * 10);
}

// ── GET — fetch all active products (for the shop page) ───────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Specific product fetch for detail pages or targeted refreshes.
    if (isset($_GET['id'])) {
        $id = intval($_GET['id']);
        $stmt = $pdo->prepare('SELECT * FROM products WHERE id = :id LIMIT 1');
        $stmt->execute([':id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        echo json_encode([
            'success' => (bool) $row,
            'product' => $row ?: null,
            'message' => $row ? null : 'Product not found.',
        ]);
        exit();
    }

    // If producer_id is provided, return only that producer's products
    if (isset($_GET['producer_id'])) {
        $pid  = intval($_GET['producer_id']);
        $stmt = $pdo->prepare('SELECT * FROM products WHERE producer_id = :pid ORDER BY id DESC');
        $stmt->execute([':pid' => $pid]);
    } else {
        // Public shop: only return products that are active AND actually in stock.
        // This stops the shop from advertising items that are already unavailable.
        $stmt = $pdo->query('SELECT * FROM products WHERE active = 1 AND quantity > 0 ORDER BY id DESC');
    }

    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['success' => true, 'products' => $rows]);
    exit();
}

// ── POST — producer adds a new product ───────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    $producer_id  = intval($body['producer_id']  ?? 0);
    $name         = trim($body['name']            ?? '');
    $producer     = trim($body['producer']        ?? 'Local Producer');
    $category     = trim($body['category']        ?? 'Vegetables');
    $description  = trim($body['description']     ?? '');
    $price        = trim($body['price']           ?? '');
    $price_per_kg = trim($body['pricePerKg']      ?? '');
    $grams        = trim($body['grams']           ?? '');
    $amount       = trim($body['amount']          ?? '1 Unit');
    $cost         = floatval(preg_replace('/[^0-9.]/', '', $price));
    $quantity     = max(0, intval($body['quantity'] ?? 0));
    $expiry_date  = trim($body['expiryDate']       ?? '');
    $image        = trim($body['image']            ?? '');
    $low_stock    = max(0, intval($body['lowStockThreshold'] ?? 20));
    $points       = points_from_cost($cost);

    if (!$producer_id || !$name || $cost <= 0) {
        echo json_encode(['success' => false, 'message' => 'Producer, product name, and valid price are required.']);
        exit();
    }

    // Only real producer accounts should be able to create producer products.
    $producerCheck = $pdo->prepare("SELECT id, username FROM users WHERE id = :id AND role = 'producer' LIMIT 1");
    $producerCheck->execute([':id' => $producer_id]);
    $producerRow = $producerCheck->fetch(PDO::FETCH_ASSOC);

    if (!$producerRow) {
        echo json_encode(['success' => false, 'message' => 'Only approved producers can create products.']);
        exit();
    }

    $stmt = $pdo->prepare(
        'INSERT INTO products
            (producer_id, name, producer, category, description, price, price_per_kg, grams,
             amount, cost, points, quantity, expiry_date, image, low_stock_threshold, active, created_at)
         VALUES
            (:producer_id, :name, :producer, :category, :description, :price, :price_per_kg, :grams,
             :amount, :cost, :points, :quantity, :expiry_date, :image, :low_stock, 1, NOW())'
    );

    $stmt->execute([
        ':producer_id'  => $producer_id ?: null,
        ':name'         => $name,
        ':producer'     => $producer,
        ':category'     => $category,
        ':description'  => $description,
        ':price'        => $price,
        ':price_per_kg' => $price_per_kg,
        ':grams'        => $grams,
        ':amount'       => $amount,
        ':cost'         => $cost,
        ':points'       => $points,
        ':quantity'     => $quantity,
        ':expiry_date'  => $expiry_date ?: null,
        ':image'        => $image,
        ':low_stock'    => $low_stock,
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Product added to shop.',
        'id'      => $pdo->lastInsertId(),
        'points'  => $points,
    ]);
    exit();
}

// ── PATCH — update quantity or toggle active ──────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id   = intval($body['id'] ?? 0);
    $producer_id = intval($body['producer_id'] ?? 0);

    if (!$id || !$producer_id) {
        echo json_encode(['success' => false, 'message' => 'Product ID and producer ID are required.']);
        exit();
    }

    $owner = $pdo->prepare('SELECT id FROM products WHERE id = :id AND producer_id = :producer_id LIMIT 1');
    $owner->execute([':id' => $id, ':producer_id' => $producer_id]);
    if (!$owner->fetch(PDO::FETCH_ASSOC)) {
        echo json_encode(['success' => false, 'message' => 'You can only edit your own products.']);
        exit();
    }

    if (isset($body['quantity'])) {
        $qty = max(0, intval($body['quantity']));
        $pdo->prepare('UPDATE products SET quantity = :q WHERE id = :id')
            ->execute([':q' => $qty, ':id' => $id]);
    }

    if (isset($body['active'])) {
        $active = $body['active'] ? 1 : 0;
        $pdo->prepare('UPDATE products SET active = :a WHERE id = :id')
            ->execute([':a' => $active, ':id' => $id]);
    }

    echo json_encode(['success' => true]);
    exit();
}

// ── DELETE — producer removes their product ───────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $id = intval($_GET['id'] ?? 0);
    $producer_id = intval($_GET['producer_id'] ?? 0);

    if (!$id || !$producer_id) {
        echo json_encode(['success' => false, 'message' => 'Product ID and producer ID are required.']);
        exit();
    }

    $stmt = $pdo->prepare('DELETE FROM products WHERE id = :id AND producer_id = :producer_id');
    $stmt->execute([':id' => $id, ':producer_id' => $producer_id]);

    if ($stmt->rowCount() === 0) {
        echo json_encode(['success' => false, 'message' => 'You can only remove your own products.']);
        exit();
    }

    echo json_encode(['success' => true, 'message' => 'Product removed.']);
    exit();
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
