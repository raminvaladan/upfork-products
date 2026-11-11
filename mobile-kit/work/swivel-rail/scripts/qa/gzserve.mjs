// Serves a folder as a site does: gzip for text (JS, CSS, HTML, JSON, SVG), the rest as is, with
// the right types. For the first-view timing (§14): the review server sends the JavaScript
// uncompressed, 2 MB against the 477 KB a real host sends. node gzserve.mjs <dir> <port>
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';
const [dir, port] = process.argv.slice(2);
const types = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.wasm': 'application/wasm', '.ico': 'image/x-icon' };
const zipped = new Map();
createServer((req, res) => {
  let path = decodeURIComponent(req.url.split('?')[0]);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(dir, path));
  if (!file.startsWith(normalize(dir))) { res.writeHead(403); return res.end(); }
  let body;
  let key;
  try { const st = statSync(file); if (!st.isFile()) throw 0; key = `${file}:${st.mtimeMs}`; body = readFileSync(file); } catch { res.writeHead(404); return res.end(); }
  const ext = extname(file);
  // As UpFork's asset route sends them (frontend/src/app/assets/[set]/[...path]/route.ts): a sandboxed
  // preview loads its font across origins, and a font without this header never loads (2026-11-11).
  const head = { 'content-type': types[ext] || 'application/octet-stream', 'access-control-allow-origin': '*', 'timing-allow-origin': '*' };
  if (['.js', '.css', '.html', '.json', '.svg'].includes(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    // Keyed by the file's time too: a rebuilt export is served fresh (a stale index.html pointed at
    // scripts that were gone).
    if (!zipped.has(key)) zipped.set(key, gzipSync(body, { level: 9 }));
    body = zipped.get(key); head['content-encoding'] = 'gzip';
  }
  head['content-length'] = body.length;
  res.writeHead(200, head); res.end(body);
}).listen(+port, '127.0.0.1', () => console.log(`serving ${dir} on ${port}`));
