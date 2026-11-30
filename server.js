// 의존성 없는 정적 서버 (Render 웹 서비스용)
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, 'public'), PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon' };
http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/config.js') {
    res.writeHead(200, { 'Content-Type': TYPES['.js'], 'Cache-Control': 'no-store' });
    const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_ANON_KEY;
    return res.end(u && k ? `window.SUPA_CONFIG=${JSON.stringify({ url: u, key: k })};` : '// 기본 설정 사용');
  }
  if (url === '/healthz') { res.writeHead(200); return res.end('ok'); }
  let file = path.normalize(path.join(ROOT, url === '/' ? 'index.html' : url));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('없는 페이지'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=86400' });
    res.end(data);
  });
}).listen(PORT, () => console.log('Steal an Egg on :' + PORT));
