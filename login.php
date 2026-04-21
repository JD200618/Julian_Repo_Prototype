<?php
// ─────────────────────────────────────────────────────────────────────────────
// login.php — Authenticate a user and return their profile
// Place at: C:/xampp/htdocs/api/login.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once 'db.php';

$data = json_decode(file_get_contents("php://input"), true);

if (empty($data['username']) || empty($data['password'])) {
    echo json_encode(["success" => false, "error" => "Username and password are required."]);
    exit;
}

$username = trim($data['username']);

// ── Prepared statement — safe against SQL injection
// FIX: also SELECT name and loyalty_points so the frontend can display them
$stmt = $conn->prepare(
    "SELECT id, username, name, password, role, loyalty_points
     FROM users
     WHERE username = ?"
);
$stmt->bind_param("s", $username);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 1) {
    $row = $result->fetch_assoc();

    if (password_verify($data['password'], $row['password'])) {
        echo json_encode([
            "success" => true,
            "user"    => [
                "id"             => (int)$row['id'],
                "username"       => $row['username'],
                "name"           => $row['name'],           // FIX: was missing
                "role"           => $row['role'],
                "loyalty_points" => (int)($row['loyalty_points'] ?? 0), // FIX: was missing
            ]
        ]);
    } else {
        echo json_encode(["success" => false, "error" => "Invalid password."]);
    }
} else {
    echo json_encode(["success" => false, "error" => "User not found."]);
}

$stmt->close();
?>
