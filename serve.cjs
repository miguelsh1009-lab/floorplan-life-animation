// Serve only the animation, never the repository or other projects on this machine.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const routes = new Set([
  'index.html', 'style.css', 'app.js', 'detail.js', 'walk.js', 'cinematic.js',
  'vendor/three.module.min.js', 'vendor/three.core.min.js', 'assets/raw/plan-126.jpg',
]);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg' };
const port = Number(process.env.PORT || 8474);
http.createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (!routes.has(file) || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end();
  fs.readFile(path.join(__dirname, file), (error, data) => {
    if (error) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Content-Length': data.length });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'));
