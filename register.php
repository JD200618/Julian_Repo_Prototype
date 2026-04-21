<?php
// ─────────────────────────────────────────────────────────────────────────────
// register.php — Create a new customer account
// Place at: C:/xampp/htdocs/api/register.php
// ─────────────────────────────────────────────────────────────────────────────
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

require_once 'db.php';

$data = json_decode(file_get_contents("php://input"), true);

// ── Basic validation
if (
    empty($data['username']) ||
    empty($data['password']) ||
    empty($data['email']) ||
    empty($data['name']) ||
    empty($data['surname'])
) {
    echo json_encode(["error" => "All fields are required."]);
    exit;
}

$name     = trim($data['name']);
$surname  = trim($data['surname']);
$username = trim($data['username']);
$email    = trim($data['email']);
// Bcrypt hash — never store plain text passwords
$password = password_hash($data['password'], PASSWORD_BCRYPT);

// ── Use prepared statement to prevent SQL injection
$stmt = $conn->prepare(
    "INSERT INTO users (name, surname, username, password, email, role)
     VALUES (?, ?, ?, ?, ?, 'customer')"
);

if (!$stmt) {
    echo json_encode(["error" => "Server error. Please try again."]);
    exit;
}

$stmt->bind_param("sssss", $name, $surname, $username, $password, $email);

if ($stmt->execute()) {
    echo json_encode(["success" => true, "message" => "Account Created!"]);
} else {
    // Duplicate entry (username or email already taken)
    echo json_encode(["error" => "That username or email is already taken."]);
}

$stmt->close();
?>
