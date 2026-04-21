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

// ── GET — fetch all active products (for the shop page) ───────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // If producer_id is provided, return only that producer's products
    if (isset($_GET['producer_id'])) {
        $pid  = intval($_GET['producer_id']);
        $stmt = $pdo->prepare('SELECT * FROM products WHERE producer_id = :pid ORDER BY id DESC');
        $stmt->execute([':pid' => $pid]);
    } else {
        // Public shop: return all active products
        $stmt = $pdo->query('SELECT * FROM products WHERE active = 1 ORDER BY id DESC');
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
    $points       = intval($body['points']         ?? 15);
    $quantity     = intval($body['quantity']       ?? 50);
    $expiry_date  = trim($body['expiryDate']       ?? '');
    $image        = trim($body['image']            ?? '');
    $low_stock    = intval($body['lowStockThreshold'] ?? 20);

    if (!$name || $cost <= 0) {
        echo json_encode(['success' => false, 'message' => 'Name and price are required.']);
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
    ]);
    exit();
}

// ── PATCH — update quantity or toggle active ──────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
    $body = json_decode(file_get_contents('php://input'), true);
    $id   = intval($body['id'] ?? 0);

    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'Product ID required.']);
        exit();
    }

    if (isset($body['quantity'])) {
        $qty = intval($body['quantity']);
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

    if (!$id) {
        echo json_encode(['success' => false, 'message' => 'Product ID required.']);
        exit();
    }

    $pdo->prepare('DELETE FROM products WHERE id = :id')->execute([':id' => $id]);
    echo json_encode(['success' => true, 'message' => 'Product removed.']);
    exit();
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
