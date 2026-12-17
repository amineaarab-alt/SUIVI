<?php
// Stockage des données (sociétés, chantiers, travaux, autorisations) dans data/suivi.json
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$dir  = __DIR__ . '/data';
$file = $dir . '/suivi.json';
if (!is_dir($dir)) { mkdir($dir, 0755, true); }
$ht = $dir . '/.htaccess';
if (!file_exists($ht)) { file_put_contents($ht, "Require all denied\n"); } // données non lisibles directement

$fp = fopen($file, 'c+');
if (!$fp) { http_response_code(500); echo '{"error":"fichier inaccessible"}'; exit; }
flock($fp, LOCK_EX);
$raw = stream_get_contents($fp);
$cur = $raw ? json_decode($raw, true) : null;
if (!is_array($cur)) { $cur = ['rev' => 0, 'data' => null]; }

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $in = json_decode(file_get_contents('php://input'), true);
    if (!is_array($in) || !isset($in['data']) || !is_array($in['data'])) {
        http_response_code(400); echo '{"error":"requete invalide"}'; exit;
    }
    if ((int)($in['rev'] ?? 0) !== (int)$cur['rev']) {   // quelqu'un a enregistré entre-temps
        http_response_code(409); echo json_encode($cur, JSON_UNESCAPED_UNICODE); exit;
    }
    $cur = ['rev' => (int)$cur['rev'] + 1, 'data' => $in['data']];
    ftruncate($fp, 0); rewind($fp);
    fwrite($fp, json_encode($cur, JSON_UNESCAPED_UNICODE));
    fflush($fp);
}
echo json_encode($cur, JSON_UNESCAPED_UNICODE);
flock($fp, LOCK_UN);
fclose($fp);
