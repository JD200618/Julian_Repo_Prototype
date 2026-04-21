<?php
// ─────────────────────────────────────────────────────────────────────────────
// admin_actions.php — Approve or reject producer requests
// Place at: C:/xampp/htdocs/api/admin_actions.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once 'db.php';

$method = $_SERVER['REQUEST_METHOD'];

// ── GET: fetch all pending requests ─────────────────────────────────────────
if ($method === 'GET') {
    $stmt = $conn->prepare(
        "SELECT pr.*, u.username, u.email
         FROM producer_requests pr
         JOIN users u ON pr.user_id = u.id
         WHERE pr.status = 'pending'
         ORDER BY pr.id DESC"
    );
    $stmt->execute();
    $result   = $stmt->get_result();
    $requests = [];
    while ($row = $result->fetch_assoc()) {
        $requests[] = $row;
    }
    echo json_encode($requests);
    $stmt->close();
    exit;
}

// ── POST: approve or reject ──────────────────────────────────────────────────
if ($method === 'POST') {
    $data   = json_decode(file_get_contents("php://input"), true);
    $reqId  = intval($data['id']     ?? 0);
    $action = trim($data['action']   ?? '');

    if (!$reqId || !in_array($action, ['approve', 'reject'], true)) {
        echo json_encode(["success" => false, "error" => "Invalid input data."]);
        exit;
    }

    if ($action === 'approve') {
        // Get user_id from the request
        $sel = $conn->prepare("SELECT user_id FROM producer_requests WHERE id = ?");
        $sel->bind_param("i", $reqId);
        $sel->execute();
        $row = $sel->get_result()->fetch_assoc();
        $sel->close();

        if (!$row) {
            echo json_encode(["success" => false, "error" => "Request not found."]);
            exit;
        }

        $uid = (int)$row['user_id'];

        // Promote user to producer role
        $upUser = $conn->prepare("UPDATE users SET role = 'producer' WHERE id = ?");
        $upUser->bind_param("i", $uid);
        $upUser->execute();
        $upUser->close();

        // Mark request as approved
        $upReq = $conn->prepare("UPDATE producer_requests SET status = 'approved' WHERE id = ?");
        $upReq->bind_param("i", $reqId);
        $upReq->execute();
        $upReq->close();

        echo json_encode(["success" => true]);

    } else {
        $upReq = $conn->prepare("UPDATE producer_requests SET status = 'rejected' WHERE id = ?");
        $upReq->bind_param("i", $reqId);
        $upReq->execute();
        $upReq->close();

        echo json_encode(["success" => true]);
    }
}
?>
