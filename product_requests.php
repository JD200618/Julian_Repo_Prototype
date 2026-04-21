<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:3000');
header('Access-Control-Allow-Methods: GET, POST, PATCH, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit(); }

require_once 'db.php';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (($_GET['mode'] ?? '') === 'producers') {
        $stmt = $pdo->query(
            "SELECT id, username, name, surname, email
             FROM users
             WHERE role = 'producer'
             ORDER BY username ASC"
        );

        echo json_encode([
            'success' => true,
            'producers' => $stmt->fetchAll(PDO::FETCH_ASSOC),
        ]);
        exit();
    }

    if (($_GET['mode'] ?? '') === 'all') {
        $stmt = $pdo->query(
            "SELECT pr.*, 
                    p.username AS producer_username,
                    p.name AS producer_name,
                    p.surname AS producer_surname,
                    a.username AS admin_username
             FROM product_requests pr
             JOIN users p ON pr.producer_id = p.id
             LEFT JOIN users a ON pr.admin_id = a.id
             ORDER BY pr.id DESC"
        );

        echo json_encode([
            'success' => true,
            'requests' => $stmt->fetchAll(PDO::FETCH_ASSOC),
        ]);
        exit();
    }

    $producer_id = intval($_GET['producer_id'] ?? 0);
    if (!$producer_id) {
        echo json_encode(['success' => false, 'message' => 'producer_id is required.']);
        exit();
    }

    $stmt = $pdo->prepare(
        "SELECT pr.*, u.username AS producer_username, u.name AS producer_name, u.surname AS producer_surname
         FROM product_requests pr
         JOIN users u ON pr.producer_id = u.id
         WHERE pr.producer_id = :pid
         ORDER BY pr.id DESC"
    );
    $stmt->execute([':pid' => $producer_id]);

    echo json_encode([
        'success' => true,
        'requests' => $stmt->fetchAll(PDO::FETCH_ASSOC),
    ]);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);

    $producer_id  = intval($body['producer_id'] ?? 0);
    $admin_id     = intval($body['admin_id'] ?? 0) ?: null;
    $item_name    = trim($body['item_name'] ?? '');
    $request_note = trim($body['request_note'] ?? '');

    if (!$producer_id || !$item_name) {
        echo json_encode(['success' => false, 'message' => 'Producer and item name are required.']);
        exit();
    }

    $check = $pdo->prepare("SELECT id FROM users WHERE id = :id AND role = 'producer' LIMIT 1");
    $check->execute([':id' => $producer_id]);
    if (!$check->fetch()) {
        echo json_encode(['success' => false, 'message' => 'Selected user is not a producer.']);
        exit();
    }

    $stmt = $pdo->prepare(
        'INSERT INTO product_requests (producer_id, admin_id, item_name, request_note, status, created_at)
         VALUES (:producer_id, :admin_id, :item_name, :request_note, :status, NOW())'
    );

    $stmt->execute([
        ':producer_id' => $producer_id,
        ':admin_id' => $admin_id,
        ':item_name' => $item_name,
        ':request_note' => $request_note,
        ':status' => 'requested',
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Product request sent to producer.',
        'id' => $pdo->lastInsertId(),
    ]);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] === 'PATCH') {
    $body = json_decode(file_get_contents('php://input'), true);

    $request_id = intval($body['id'] ?? 0);
    $status = trim($body['status'] ?? '');
    $allowed = ['accepted', 'declined', 'fulfilled'];

    if (!$request_id || !in_array($status, $allowed, true)) {
        echo json_encode(['success' => false, 'message' => 'Valid request id and status are required.']);
        exit();
    }

    $stmt = $pdo->prepare('UPDATE product_requests SET status = :status WHERE id = :id');
    $stmt->execute([
        ':status' => $status,
        ':id' => $request_id,
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Request status updated.',
    ]);
    exit();
}

echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
?>
