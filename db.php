<?php
// ─────────────────────────────────────────────────────────────────────────────
// db.php — Shared database connection
// Provides both $conn (mysqli) and $pdo (PDO) for all backend scripts.
// Place at: C:/xampp/htdocs/api/db.php
// ─────────────────────────────────────────────────────────────────────────────

define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'user_test');

// ── mysqli connection (used by login, register, admin_actions, producer_request)
$conn = mysqli_connect(DB_HOST, DB_USER, DB_PASS, DB_NAME);
if (!$conn) {
    http_response_code(500);
    echo json_encode(["error" => "Database connection failed: " . mysqli_connect_error()]);
    exit;
}

// ── PDO connection (used by orders.php, products.php)
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["error" => "PDO connection failed: " . $e->getMessage()]);
    exit;
}
?>
