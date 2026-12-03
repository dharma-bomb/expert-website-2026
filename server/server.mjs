// Web server for expertcorporatesolutions.com: the pre-rendered site in dist/, plus
// /mcp (AI assistants), /api/quote (quote requests) and /healthz. Node.js 20+ built-ins only.
// Run:  npm run build  then  npm start   ->  http://localhost:8080
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { ROOT } from './catalog.mjs'
import { handleMcp, isQuoteCall } from './mcp.mjs'
import { submitQuote, validateQuote } from './leads.mjs'
import { fetchSheetCatalog, readLive, saveLive } from './sheetCatalog.mjs'

const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT) || 8080
const CANONICAL_HOST = process.env.CANONICAL_HOST || '' // e.g. www.expertcorporatesolutions.com
const MAX_BODY = 64 * 1024

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.mp4': 'video/mp4', '.webm': 'video/webm', '.glb': 'model/gltf-binary',
}
const CORS_PATHS = new Set(['/mcp', '/catalog.json', '/llms.txt'])

// ---------- rate limits (per IP, in memory) ----------
const buckets = new Map()
function limited(key, max, windowMs) {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || now > b.reset) { buckets.set(key, { n: 1, reset: now + windowMs }); return false }
  b.n++
  return b.n > max
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k) }, 60_000).unref()
const clientIp = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?'

// ---------- helpers ----------
function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { 'Content-Type': type, ...extra })
  res.end(body)
}
const json = (res, status, data, extra) => send(res, status, JSON.stringify(data), 'application/json; charset=utf-8', extra)

function readBody(req) {
  return new Promise((resolve, reject) => {
    const tooLarge = () => Object.assign(new Error('too large'), { status: 413 })
    if (Number(req.headers['content-length']) > MAX_BODY) { req.resume(); return reject(tooLarge()) }
    let size = 0
    let over = false
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > MAX_BODY) over = true // keep draining so we can still reply 413
      else chunks.push(c)
    })
    req.on('end', () => (over ? reject(tooLarge()) : resolve(Buffer.concat(chunks).toString('utf8'))))
    req.on('error', reject)
  })
}

function resolveFile(urlPath) {
  let decoded
  try { decoded = decodeURIComponent(urlPath) } catch { return null }
  if (decoded.includes('\0')) return null
  if (/(^|\/)\./.test(decoded)) return null // no hidden files (.template.html etc.)
  const full = path.resolve(DIST, '.' + path.posix.normalize('/' + decoded))
  if (full !== DIST && !full.startsWith(DIST + path.sep)) return null // path traversal
  try {
    const st = fs.statSync(full)
    if (st.isDirectory()) {
      const idx = path.join(full, 'index.html')
      return fs.existsSync(idx) ? { file: idx, dir: true } : null
    }
    return { file: full, dir: false }
  } catch { return null }
}

// ---------- routes ----------
async function mcpRoute(req, res, ip) {
  if (req.method === 'GET' || req.method === 'DELETE') return send(res, 405, 'Method Not Allowed', undefined, { Allow: 'POST, OPTIONS' })
  if (req.method !== 'POST') return send(res, 405, 'Method Not Allowed', undefined, { Allow: 'POST, OPTIONS' })
  if (limited(`mcp:${ip}`, 120, 60_000)) return json(res, 429, { jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests. Try again in a minute.' } })
  let body
  try { body = JSON.parse(await readBody(req)) } catch (e) {
    return json(res, e.status || 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: e.status === 413 ? 'Request too large' : 'Parse error' } })
  }
  if (isQuoteCall(body) && limited(`quote:${ip}`, 5, 10 * 60_000)) {
    return json(res, 429, { jsonrpc: '2.0', id: [].concat(body)[0]?.id ?? null, error: { code: -32000, message: 'Too many quote requests. Try again in 10 minutes.' } })
  }
  const out = await handleMcp(body)
  if (out.status === 202) { res.writeHead(202); return res.end() }
  return json(res, out.status, out.body)
}

async function quoteRoute(req, res, ip) {
  if (req.method !== 'POST') return send(res, 405, 'Method Not Allowed', undefined, { Allow: 'POST' })
  const wantsJson = String(req.headers.accept || '').includes('application/json')
  const reply = (status, data) => (wantsJson
    ? json(res, status, data)
    : status === 200 ? send(res, 303, '', undefined, { Location: '/thank-you/' }) : send(res, status, data.error || 'Error'))
  if (limited(`quote:${ip}`, 5, 10 * 60_000)) return reply(429, { ok: false, error: 'Too many requests. Please try again in 10 minutes.' })
  let raw
  try { raw = await readBody(req) } catch (e) { return reply(e.status || 400, { ok: false, error: 'Request too large' }) }
  let input
  const type = String(req.headers['content-type'] || '')
  try {
    input = type.includes('application/json') ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw))
  } catch { return reply(400, { ok: false, error: 'Could not read the form' }) }
  if (input.website) return reply(200, { ok: true, reference: null }) // honeypot: quietly accept, save nothing
  if (typeof input.items === 'string') { try { input.items = JSON.parse(input.items) } catch { input.items = [] } }
  const { quote, error } = validateQuote(input, 'Website form')
  if (error) return reply(400, { ok: false, error })
  const ref = await submitQuote(quote)
  return reply(200, { ok: true, reference: ref })
}

function staticRoute(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', undefined, { Allow: 'GET, HEAD' })
  const hit = resolveFile(url.pathname)
  if (hit?.dir && !url.pathname.endsWith('/')) return send(res, 301, '', undefined, { Location: url.pathname + '/' + url.search })
  if (!hit) {
    const nf = path.join(DIST, '404.html')
    return send(res, 404, req.method === 'HEAD' ? '' : (fs.existsSync(nf) ? fs.readFileSync(nf) : 'Not found'), 'text/html; charset=utf-8')
  }
  const ext = path.extname(hit.file).toLowerCase()
  const hashed = /[-.][A-Za-z0-9_-]{8}\.(js|css|woff2|svg|png|jpg|webp)$/.test(hit.file) && hit.file.includes(`${path.sep}assets${path.sep}`)
  const encoding = compressible(ext) ? pickEncoding(req) : null
  res.writeHead(200, {
    ...(encoding && { 'Content-Encoding': encoding }),
    Vary: 'Accept-Encoding',
    'Content-Type': TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : hashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
  })
  if (req.method === 'HEAD') return res.end()
  if (!encoding) return fs.createReadStream(hit.file).pipe(res)
  res.end(compressed(hit.file, encoding))
}

// ---------- compression (text files only; cached in memory per file version) ----------
const COMPRESSIBLE = new Set(['.html', '.css', '.js', '.mjs', '.json', '.txt', '.xml', '.svg'])
const compressible = (ext) => COMPRESSIBLE.has(ext)
function pickEncoding(req) {
  const ae = String(req.headers['accept-encoding'] || '')
  return /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null
}
const zcache = new Map()
function compressed(file, enc) {
  const mtime = fs.statSync(file).mtimeMs
  const key = `${enc}:${file}`
  const hit = zcache.get(key)
  if (hit && hit.mtime === mtime) return hit.buf
  const raw = fs.readFileSync(file)
  const buf = enc === 'br'
    ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } })
    : zlib.gzipSync(raw, { level: 9 })
  zcache.set(key, { mtime, buf })
  return buf
}

export async function handler(req, res) {
  const host = String(req.headers.host || '').toLowerCase()
  // One canonical host: the bare domain (and http) redirect to https://www...
  if (CANONICAL_HOST && host && host !== CANONICAL_HOST && !host.endsWith('.onrender.com') && !host.startsWith('localhost')) {
    return send(res, 301, '', undefined, { Location: `https://${CANONICAL_HOST}${req.url}` })
  }
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('X-Frame-Options', 'SAMEORIGIN')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (host.endsWith('.onrender.com')) res.setHeader('X-Robots-Tag', 'noindex, nofollow') // staging stays out of Google

  const url = new URL(req.url, 'http://localhost')
  if (CORS_PATHS.has(url.pathname)) {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID')
    res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id')
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end() }
  }

  const ip = clientIp(req)
  try {
    if (url.pathname === '/healthz') return send(res, 200, 'ok')
    if (url.pathname === '/mcp') return await mcpRoute(req, res, ip)
    if (url.pathname === '/api/quote') return await quoteRoute(req, res, ip)
    if (url.pathname.startsWith('/api/')) return json(res, 404, { error: 'Not found' })
    return staticRoute(req, res, url)
  } catch (e) {
    console.error('[server]', e)
    if (!res.headersSent) send(res, 500, 'Server error')
  }
}

// ---------- live catalogue: products from the admin panel ----------
// Every 2 minutes, read the sheet. If the products changed, re-render the pages (about a second).
const REFRESH_MS = Number(process.env.CATALOG_REFRESH_SECONDS || 120) * 1000
let lastJson = JSON.stringify(readLive())
let refreshing = false
async function refreshCatalog() {
  if (refreshing) return
  refreshing = true
  try {
    const list = await fetchSheetCatalog()
    if (!list) return
    const json = JSON.stringify(list)
    if (json === lastJson) return
    const { prerender } = await import('../scripts/prerender.mjs')
    saveLive(list)
    const r = await prerender(list)
    lastJson = json
    console.log(`[catalog] ${r.products} products from the admin panel; ${r.pages} pages updated`)
  } catch (e) {
    console.error('[catalog] refresh failed (site keeps the previous products):', e.message)
  } finally {
    refreshing = false
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('dist/ is missing. Run "npm run build" first.')
    process.exit(1)
  }
  http.createServer(handler).listen(PORT, () => console.log(`Site running at http://localhost:${PORT}  (MCP: http://localhost:${PORT}/mcp)`))
  if (fs.existsSync(path.join(ROOT, 'dist-ssr', 'entry-server.js')) && process.env.CATALOG_SOURCE !== 'file') {
    refreshCatalog()
    setInterval(refreshCatalog, REFRESH_MS).unref()
  }
}
