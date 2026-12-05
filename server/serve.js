// Serves Block Party on this Mac (blockparty.<domain> through the Cloudflare Tunnel). No packages needed.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.env.PORT || 8788, HOST = process.env.HOST || '127.0.0.1';
const DIR = path.resolve(process.env.GAME_DIR || path.join(__dirname, '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p === '/health') { res.writeHead(200); return res.end('ok'); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(DIR, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (!file.startsWith(DIR + path.sep) || /\/\./.test(p) || /^\/(server|mac)\//.test(p)) { res.writeHead(404); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': /\.(png|webp|woff2)$/.test(file) ? 'public, max-age=3600' : 'no-cache' });
    res.end(data);
  });
}).listen(PORT, HOST, () => console.log(`[${new Date().toISOString()}] Block Party on http://${HOST}:${PORT}  dir=${DIR}`));
