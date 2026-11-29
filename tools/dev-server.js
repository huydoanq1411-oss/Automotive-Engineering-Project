const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const entryPages = new Set(['index.html', 'city.html', 'compare.html', 'ml.html']);
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
function createDevServer() {
  return http.createServer(async (req, res) => {
    const respond = (status, message) => { res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end(req.method === 'HEAD' ? undefined : message); };
    if (!['GET', 'HEAD'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD'); return respond(405, 'Method not allowed'); }
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { return respond(400, 'Invalid URL'); }
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    if (relative.includes('\\') || relative.includes('\0') || relative.split('/').some(part => part === '..' || part.startsWith('.'))) return respond(403, 'Forbidden');
    if (!entryPages.has(relative) && !/^(src|assets)\//.test(relative)) return respond(404, 'Not found');
    try {
      const target = await fs.promises.realpath(path.resolve(root, relative));
      if (!target.startsWith(root + path.sep)) return respond(403, 'Forbidden');
      const stat = await fs.promises.stat(target);
      if (!stat.isFile()) return respond(404, 'Not found');
      res.writeHead(200, { 'Content-Type': mime[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Content-Length': stat.size, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(target);
      stream.on('error', () => res.destroy());
      res.on('close', () => stream.destroy());
      stream.pipe(res);
    } catch (error) { respond(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500, 'File unavailable'); }
  });
}
if (require.main === module) {
  const args = process.argv.slice(2);
  let port = Number(process.env.PORT || 8765);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--port') port = Number(args[++i]);
    else if (args[i].startsWith('--port=')) port = Number(args[i].slice(7));
    else throw new Error(`Unknown argument: ${args[i]}`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new RangeError('Port must be 1..65535');
  const server = createDevServer();
  server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Port ${port} is in use. Try npm run dev -- --port 8766` : error.message); process.exitCode = 1; });
  server.listen(port, '127.0.0.1', () => console.log(`ADAS dev server: http://127.0.0.1:${port}\nCity: http://127.0.0.1:${port}/city.html\nPress Ctrl+C to stop.`));
  const close = () => { server.close(); server.closeAllConnections(); };
  process.on('SIGINT', close); process.on('SIGTERM', close);
}
module.exports = { createDevServer };
