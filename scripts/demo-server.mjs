import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png' };
export async function startServer(port = 0) {
  const server = http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method not allowed'); }
    const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    if (pathname === '/' || pathname === '/demo/') {
      res.writeHead(302, { Location: '/demo/mail.html' });
      return res.end();
    }
    const requestPath = pathname;
    if (!/^\/(demo|extension)\//.test(requestPath)) { res.writeHead(404); return res.end('Not found'); }
    let target;
    try { target = path.resolve(root, `.${decodeURIComponent(requestPath)}`); } catch { res.writeHead(400); return res.end('Invalid path'); }
    const allowed = ['demo','extension'].some(dir => target.startsWith(path.join(root, dir) + path.sep));
    if (!allowed) { res.writeHead(403); return res.end('Forbidden'); }
    try {
      const content = await fs.readFile(target);
      res.writeHead(200, { 'Content-Type':mime[path.extname(target)] || 'text/plain; charset=utf-8' });
      res.end(req.method === 'HEAD' ? undefined : content);
    } catch { res.writeHead(404); res.end('Not found'); }
  });
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(port,'127.0.0.1',resolve); });
  return { server, url:`http://127.0.0.1:${server.address().port}` };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const desired = Number(process.env.DEMO_PORT || 8767);
  let started;
  for (let offset=0; offset<10; offset++) {
    try { started = await startServer(desired + offset); break; }
    catch (error) { if(error.code !== 'EADDRINUSE') throw error; }
  }
  if (!started) throw new Error('No available demo port');
  console.log(`MailGuard local demo: ${started.url}/demo/mail.html`);
  for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => started.server.close(() => process.exit(0)));
}
