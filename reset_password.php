<?php
// ─────────────────────────────────────────────────────────────────────────────
// reset_password.php — Password reset request
// Place at: C:/xampp/htdocs/api/reset_password.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once 'db.php';

$data  = json_decode(file_get_contents('php://input'), true);
$email = trim($data['email'] ?? '');

if (!$email) {
    echo json_encode(["error" => "Email is required."]);
    exit;
}

// Use prepared statement — never inject raw email into SQL
$stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    // In production: generate a token, store it, and send via PHPMailer.
    // For the prototype this simulates a successful response.
    echo json_encode(["success" => "A reset link has been sent to " . htmlspecialchars($email) . "."]);
} else {
    echo json_encode(["error" => "No account found with that email address."]);
}

$stmt->close();
?>
