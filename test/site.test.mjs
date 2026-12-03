// Automated checks for the website, the MCP server and the quote API.
// Run: npm test   (builds the site first, then runs these checks against a local server)
// Uses a temporary quotes file and no Zoho keys, so nothing reaches the real CRM or sheet.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ecs-test-'))
process.env.QUOTES_FILE = path.join(TMP, 'quotes.jsonl')
process.env.DATA_DIR = TMP // ignore any live catalogue on this machine; tests use content/catalog.json
delete process.env.ZOHO_CLIENT_ID
delete process.env.ENQUIRY_SHEET_URL

const { handler } = await import('../server/server.mjs')
let server
let base

before(async () => {
  server = http.createServer(handler)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.close(); fs.rmSync(TMP, { recursive: true, force: true }) })

const get = (p, headers = {}) => fetch(base + p, { headers, redirect: 'manual' })
/** fetch() can't change the Host header, so use http.request when testing hosts (staging, bare domain). */
const headersFor = (host) => new Promise((resolve, reject) => {
  http.get(base + '/', { headers: { Host: host } }, (res) => { res.resume(); resolve({ status: res.statusCode, headers: res.headers }) }).on('error', reject)
})
let rpcId = 0
async function mcp(method, params, headers = {}) {
  const r = await fetch(base + '/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'X-Forwarded-For': `10.0.0.${rpcId % 200}`, ...headers },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  })
  return r.json()
}
const tool = async (name, args) => (await mcp('tools/call', { name, arguments: args })).result

// ---------- pages ----------
test('1. every page returns 200, unknown pages 404', async () => {
  for (const p of ['/', '/products/', '/products/steel-vacuum-bottle-750ml/', '/quote/', '/thank-you/', '/privacy/', '/ai/', '/healthz']) {
    assert.equal((await get(p)).status, 200, p)
  }
  assert.equal((await get('/no-such-page')).status, 404)
})

test('2. content is in the HTML without JavaScript (home and product)', async () => {
  const home = await (await get('/')).text()
  assert.match(home, /<h1[ >]/)
  assert.doesNotMatch(home, /enable JavaScript/i)
  const prod = await (await get('/products/steel-vacuum-bottle-750ml/')).text()
  assert.match(prod, /Steel Vacuum Bottle 750 ml/)
  assert.match(prod, /MOQ 50 units/)
  assert.match(prod, /545/) // a real price tier is visible
})

test('3. a product without a price says "Price on request"', async () => {
  const html = await (await get('/products/ceramic-coffee-mug-350ml/')).text()
  assert.match(html, /Price on request/)
})

test('4. each page has its own title, description and canonical URL', async () => {
  const seen = new Set()
  for (const p of ['/', '/products/', '/products/canvas-tote-bag/', '/quote/', '/ai/']) {
    const html = await (await get(p)).text()
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
    assert.ok(title && !seen.has(title), `unique title on ${p}`)
    seen.add(title)
    assert.match(html, /<meta name="description" content="[^"]{20,}"/, p)
    assert.match(html, /<link rel="canonical" href="https:\/\/www\.expertcorporatesolutions\.com\//, p)
  }
})

test('5. JSON-LD: Organization + LocalBusiness everywhere, Product + Breadcrumb on products, ItemList on catalogue', async () => {
  const ld = async (p) => JSON.parse((await (await get(p)).text()).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'].map((x) => x['@type'])
  assert.deepEqual((await ld('/')).slice(0, 2), ['Organization', 'LocalBusiness'])
  assert.ok((await ld('/products/')).includes('ItemList'))
  const prod = await ld('/products/steel-vacuum-bottle-750ml/')
  assert.ok(prod.includes('Product') && prod.includes('BreadcrumbList'))
})

test('6. offers appear only where a real price exists', async () => {
  const graph = async (p) => JSON.parse((await (await get(p)).text()).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
  const priced = (await graph('/products/steel-vacuum-bottle-750ml/')).find((x) => x['@type'] === 'Product')
  const unpriced = (await graph('/products/new-joiner-welcome-kit/')).find((x) => x['@type'] === 'Product')
  assert.equal(priced.offers.priceCurrency, 'INR')
  assert.equal(unpriced.offers, undefined)
})

test('7. sitemap, robots.txt, llms.txt and catalog.json', async () => {
  const sm = await (await get('/sitemap.xml')).text()
  assert.match(sm, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
  assert.match(sm, /\/products\/canvas-tote-bag\//)
  const robots = await (await get('/robots.txt')).text()
  assert.match(robots, /Disallow: \/api\//)
  assert.match(robots, /Sitemap: https:\/\/www\.expertcorporatesolutions\.com\/sitemap\.xml/)
  assert.match(await (await get('/llms.txt')).text(), /\/mcp/)
  const feed = await (await get('/catalog.json')).json()
  assert.ok(feed.products.length > 0 && feed.prices_exclude_gst === true)
})

// ---------- MCP ----------
test('8. MCP: GET is 405, notifications 202, unknown method -32601', async () => {
  assert.equal((await get('/mcp')).status, 405)
  const n = await fetch(base + '/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) })
  assert.equal(n.status, 202)
  assert.equal((await mcp('no/such/method')).error.code, -32601)
})

test('9. MCP: echoes a supported protocol version, else answers with the newest', async () => {
  for (const v of ['2025-11-25', '2025-06-18', '2025-03-26']) assert.equal((await mcp('initialize', { protocolVersion: v })).result.protocolVersion, v)
  assert.equal((await mcp('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25')
})

test('10. MCP: batch requests work', async () => {
  const r = await fetch(base + '/mcp', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ jsonrpc: '2.0', id: 1, method: 'ping' }, { jsonrpc: '2.0', id: 2, method: 'resources/list' }, { jsonrpc: '2.0', id: 3, method: 'prompts/list' }]),
  })
  const out = await r.json()
  assert.equal(out.length, 3)
  assert.deepEqual(out[1].result.resources, [])
  assert.deepEqual(out[2].result.prompts, [])
})

test('11. MCP: five tools with the right annotations', async () => {
  const tools = (await mcp('tools/list')).result.tools
  assert.deepEqual(tools.map((t) => t.name).sort(), ['check_lead_time', 'get_product', 'list_categories', 'request_quote', 'search_products'])
  for (const t of tools.filter((t) => t.name !== 'request_quote')) assert.equal(t.annotations.readOnlyHint, true, t.name)
  const rq = tools.find((t) => t.name === 'request_quote').annotations
  assert.deepEqual([rq.readOnlyHint, rq.destructiveHint, rq.openWorldHint], [false, false, true])
})

test('12. MCP: search_products finds products, respects limit, says prices exclude GST', async () => {
  const r = (await tool('search_products', { query: 'bottle', limit: 1 })).structuredContent
  assert.ok(r.count >= 1)
  assert.equal(r.products.length, 1)
  assert.equal(r.products[0].prices_exclude_gst, true)
  assert.match(r.note, /excluding GST/)
})

test('13. MCP: unknown values stay null and read "on request" (never invented)', async () => {
  const p = (await tool('get_product', { sku: 'SAMPLE-DW-002' })).structuredContent.product
  assert.equal(p.lowest_unit_price_inr, null)
  assert.equal(p.price_display, 'Price on request')
  assert.equal(p.hsn, null)
  const kit = (await tool('get_product', { sku: 'organic-cotton-crew-t-shirt' })).structuredContent.product
  assert.equal(kit.moq, null)
  assert.equal(kit.moq_display, 'MOQ on request')
})

test('14. MCP: check_lead_time gives dispatch date, feasibility and below-MOQ flag', async () => {
  const ok = (await tool('check_lead_time', { sku: 'SAMPLE-DW-001', quantity: 100, need_by: '2099-12-31' })).structuredContent
  assert.equal(ok.lead_time_days, 10)
  assert.match(ok.earliest_dispatch, /^\d{4}-\d{2}-\d{2}$/)
  assert.equal(ok.feasible, true)
  assert.equal(ok.below_moq, false)
  const low = (await tool('check_lead_time', { sku: 'SAMPLE-DW-001', quantity: 10 })).structuredContent
  assert.equal(low.below_moq, true)
})

test('15. MCP: bad input returns isError with a readable message, not a crash', async () => {
  const r = await tool('get_product', { sku: 'does-not-exist' })
  assert.equal(r.isError, true)
  assert.match(r.content[0].text, /No product/)
  const q = await tool('request_quote', { name: 'A', company: 'B', phone: '9876543210' })
  assert.equal(q.isError, true)
  assert.match(q.content[0].text, /email/)
})

test('16. MCP: list_categories returns categories, collections and contact details', async () => {
  const r = (await tool('list_categories', {})).structuredContent
  assert.ok(r.categories.length && r.collections.length && r.occasions.length)
  assert.equal(r.company.name, 'Expert Corporate Solutions')
})

// ---------- quotes ----------
test('17. request_quote via MCP saves the record first, tagged "AI agent (MCP)"', async () => {
  const r = (await tool('request_quote', { name: 'Test Person', company: 'TEST', email: 'test@example.com', phone: '9876543210', items: [{ sku: 'SAMPLE-DW-001', quantity: 100 }] })).structuredContent
  assert.match(r.reference, /^Q\d{6}-[0-9A-F]{6}$/)
  const saved = fs.readFileSync(process.env.QUOTES_FILE, 'utf8').trim().split('\n').map(JSON.parse).find((x) => x.ref === r.reference)
  assert.equal(saved.channel, 'AI agent (MCP)')
  assert.equal(saved.items[0].name, 'Steel Vacuum Bottle 750 ml')
})

test('18. web form: works without JavaScript (303 to /thank-you/) and as JSON', async () => {
  const form = await fetch(base + '/api/quote', {
    method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Forwarded-For': '10.1.0.1' },
    body: new URLSearchParams({ name: 'Form Test', company: 'TEST', email: 't@example.com', phone: '9876543210' }),
  })
  assert.equal(form.status, 303)
  assert.equal(form.headers.get('location'), '/thank-you/')
  const js = await fetch(base + '/api/quote', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Forwarded-For': '10.1.0.2' },
    body: JSON.stringify({ name: 'JSON Test', company: 'TEST', email: 't@example.com', phone: '9876543210' }),
  })
  assert.equal((await js.json()).ok, true)
  const last = fs.readFileSync(process.env.QUOTES_FILE, 'utf8').trim().split('\n').map(JSON.parse).at(-1)
  assert.equal(last.channel, 'Website form')
})

test('19. honeypot is accepted quietly and saves nothing; missing fields are rejected', async () => {
  const before = fs.readFileSync(process.env.QUOTES_FILE, 'utf8').length
  const spam = await fetch(base + '/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Forwarded-For': '10.2.0.1' }, body: JSON.stringify({ name: 'x', website: 'http://spam' }) })
  assert.equal((await spam.json()).ok, true)
  assert.equal(fs.readFileSync(process.env.QUOTES_FILE, 'utf8').length, before)
  const bad = await fetch(base + '/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Forwarded-For': '10.2.0.2' }, body: JSON.stringify({ name: 'x' }) })
  assert.equal(bad.status, 400)
})

test('20. limits: 5 quotes per 10 minutes per IP, 64 KB request size', async () => {
  const send = () => fetch(base + '/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Forwarded-For': '10.3.0.1' }, body: JSON.stringify({ name: 'R', company: 'T', email: 'r@example.com', phone: '9876543210' }) })
  const codes = []
  for (let i = 0; i < 6; i++) codes.push((await send()).status)
  assert.deepEqual(codes, [200, 200, 200, 200, 200, 429])
  const big = await fetch(base + '/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x'.repeat(70 * 1024) })
  assert.equal(big.status, 413)
})

// ---------- security & hosting ----------
test('21. security headers, CORS on /mcp, path traversal blocked, staging noindex', async () => {
  const r = await get('/')
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  assert.ok(r.headers.get('referrer-policy') && r.headers.get('x-frame-options') && r.headers.get('permissions-policy'))
  const opt = await fetch(base + '/mcp', { method: 'OPTIONS' })
  assert.equal(opt.headers.get('access-control-allow-origin'), '*')
  assert.equal((await get('/%2e%2e/package.json')).status, 404)
  assert.equal((await get('/..%2f..%2fpackage.json')).status, 404)
  assert.match((await headersFor('expert-website.onrender.com')).headers['x-robots-tag'] || '', /noindex/)
  assert.equal((await headersFor('www.expertcorporatesolutions.com')).headers['x-robots-tag'], undefined)
})
