<?php
// ─────────────────────────────────────────────────────────────────────────────
// get_requests.php — Fetch pending producer requests (for admin panel)
// Place at: C:/xampp/htdocs/api/get_requests.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

// FIX: was 'include user_test' (missing file extension + wrong name)
require_once 'db.php';

$stmt = $conn->prepare(
    "SELECT pr.*, u.username, u.email
     FROM producer_requests pr
     JOIN users u ON pr.user_id = u.id
     WHERE pr.status = 'pending'
     ORDER BY pr.id DESC"
);
$stmt->execute();
$result = $stmt->get_result();

$requests = [];
while ($row = $result->fetch_assoc()) {
    $requests[] = $row;
}

echo json_encode($requests);
$stmt->close();
?>
