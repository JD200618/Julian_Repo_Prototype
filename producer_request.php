<?php
// ─────────────────────────────────────────────────────────────────────────────
// producer_request.php — Customer submits a request to become a producer
// Place at: C:/xampp/htdocs/api/producer_request.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once 'db.php';

$data = json_decode(file_get_contents("php://input"), true);

if (empty($data['user_id']) || empty($data['business_info'])) {
    echo json_encode(["success" => false, "error" => "Missing required fields."]);
    exit;
}

$uid  = intval($data['user_id']);
$info = trim($data['business_info']);

// Check if there's already a pending/approved request from this user
$check = $conn->prepare(
    "SELECT id, status FROM producer_requests WHERE user_id = ? AND status IN ('pending','approved')"
);
$check->bind_param("i", $uid);
$check->execute();
$existing = $check->get_result()->fetch_assoc();
$check->close();

if ($existing) {
    $msg = $existing['status'] === 'approved'
        ? "You are already a producer."
        : "You already have a pending request.";
    echo json_encode(["success" => false, "error" => $msg]);
    exit;
}

// Insert using prepared statement
$stmt = $conn->prepare(
    "INSERT INTO producer_requests (user_id, business_info, status) VALUES (?, ?, 'pending')"
);
$stmt->bind_param("is", $uid, $info);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Request submitted. An admin will review it soon."]);
} else {
    echo json_encode(["success" => false, "error" => "Database error. Please try again."]);
}
$stmt->close();
?>
