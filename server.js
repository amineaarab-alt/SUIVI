// Serveur Node.js sans dépendance : sert index.html et stocke les données dans data/suivi.json
// Lancer :  node server.js   (variable PORT facultative)
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = process.env.PORT || 3000;
const FILE = path.join(__dirname, 'data', 'suivi.json');
fs.mkdirSync(path.dirname(FILE), { recursive: true });

const lire = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { rev: 0, data: null }; } };
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api.php' || url === '/api/data') {
    if (req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 10e6) req.destroy(); });
      req.on('end', () => {
        let inp; try { inp = JSON.parse(body); } catch (e) { return json(res, 400, { error: 'requete invalide' }); }
        if (!inp || typeof inp.data !== 'object' || inp.data === null) return json(res, 400, { error: 'requete invalide' });
        const cur = lire();
        if ((inp.rev | 0) !== cur.rev) return json(res, 409, cur);
        const next = { rev: cur.rev + 1, data: inp.data };
        fs.writeFileSync(FILE + '.tmp', JSON.stringify(next));
        fs.renameSync(FILE + '.tmp', FILE);
        json(res, 200, next);
      });
    } else json(res, 200, lire());
    return;
  }
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
  }
  res.writeHead(404); res.end('Introuvable');
}).listen(PORT, () => console.log('Application sur http://localhost:' + PORT));
