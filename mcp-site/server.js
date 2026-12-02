// Serves dist/ plus the dynamic routes. Node.js built-ins only.
// Run: npm start   (then open http://localhost:8080)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/catalog.js';
import { catalogPage, notFoundPage } from './lib/render.js';

const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function securityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

function send(res, status, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, ...extra });
  res.end(body);
}

// Resolve a URL path to a file inside dist/, or null. Blocks path traversal.
function resolveFile(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return null; }
  if (decoded.includes('\0')) return null;
  const full = path.resolve(DIST, '.' + path.posix.normalize('/' + decoded));
  if (full !== DIST && !full.startsWith(DIST + path.sep)) return null;
  try {
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      const idx = path.join(full, 'index.html');
      return fs.existsSync(idx) ? { file: idx, dir: true } : null;
    }
    return { file: full, dir: false };
  } catch { return null; }
}

export function handler(req, res) {
  securityHeaders(res);
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (p === '/healthz') return send(res, 200, 'ok', 'text/plain; charset=utf-8');

  if (p === '/mcp' || p === '/api/quote') {
    // Built in later phases (3: MCP server, 4: quote form).
    return send(res, 501, JSON.stringify({ error: 'Not built yet in this prototype' }), 'application/json');
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(res, 405, 'Method not allowed', 'text/plain; charset=utf-8', { Allow: 'GET, HEAD' });
  }

  // Catalogue filters work without JavaScript: /products/?category=... or ?occasion=...
  if (p === '/products/' && (url.searchParams.get('category') || url.searchParams.get('occasion'))) {
    const html = catalogPage({ category: url.searchParams.get('category'), occasion: url.searchParams.get('occasion') });
    return send(res, 200, req.method === 'HEAD' ? '' : html);
  }

  const hit = resolveFile(p);
  if (hit && hit.dir && !p.endsWith('/')) {
    return send(res, 301, '', 'text/plain', { Location: p + '/' + url.search });
  }
  if (!hit) {
    return send(res, 404, req.method === 'HEAD' ? '' : notFoundPage());
  }

  const ext = path.extname(hit.file).toLowerCase();
  const cache = ext === '.html' ? 'no-cache' : 'public, max-age=3600';
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': cache });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(hit.file).pipe(res);
}

if (process.argv[1]?.endsWith('server.js')) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist/ is missing. Run "npm run build" first.');
    process.exit(1);
  }
  http.createServer(handler).listen(PORT, () => console.log(`Site running at http://localhost:${PORT}`));
}
