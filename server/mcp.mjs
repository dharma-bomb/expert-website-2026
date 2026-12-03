// MCP server: Streamable HTTP, stateless, JSON responses. Spec versions 2025-03-26 to 2025-11-25.
import {
  addWorkingDays, findProduct, loadCollections, loadCompany, loadProducts, publicProduct, searchProducts, SITE_URL, tierFor,
} from './catalog.mjs'
import { submitQuote, validateQuote } from './leads.mjs'

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26']
const SERVER_INFO = { name: 'expert-corporate-solutions', title: 'Expert Corporate Solutions catalogue', version: '1.0.0' }

const INSTRUCTIONS = `Catalogue of Expert Corporate Solutions (Chennai, India): corporate gifts, branded merchandise, apparel and welcome kits.
Rules:
- Prices are in INR and EXCLUDE GST. Always say so.
- A null price, MOQ or lead time means it is not published. Say "on request". Never estimate, guess or average.
- Sales are by quote only; there is no checkout. request_quote sends a quote REQUEST, not an order.
- Call request_quote only after the person has confirmed their name, company, email and phone and agreed to share them with Expert Corporate Solutions.
- Link the product URL when you mention a product.`

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }

const TOOLS = [
  {
    name: 'search_products', title: 'Search products', annotations: { title: 'Search products', ...RO },
    description: 'Search the catalogue by keyword, category or collection, occasion, budget per unit, quantity or eco. Returns full product details with URLs. Prices INR excluding GST; null = on request.',
    inputSchema: {
      type: 'object', additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Keywords, e.g. "steel bottle"' },
        category: { type: 'string', description: 'Category or collection, e.g. "Drinkware" or "new-joinee-kit"' },
        occasion: { type: 'string', description: 'e.g. "Employee onboarding", "Diwali and festive"' },
        budget_per_unit_inr: { type: 'number', minimum: 0, description: 'Maximum price per unit in INR, excluding GST' },
        quantity: { type: 'integer', minimum: 1, description: 'Units needed; hides products whose MOQ is higher' },
        eco_only: { type: 'boolean' },
        limit: { type: 'integer', minimum: 1, maximum: 30, default: 10 },
      },
    },
  },
  {
    name: 'get_product', title: 'Get product', annotations: { title: 'Get product', ...RO },
    description: 'One product by SKU or slug: specs, colours, branding methods, MOQ, price tiers and lead times. Prices INR excluding GST; null = on request.',
    inputSchema: { type: 'object', additionalProperties: false, required: ['sku'], properties: { sku: { type: 'string', description: 'SKU or URL slug' } } },
  },
  {
    name: 'list_categories', title: 'List categories', annotations: { title: 'List categories', ...RO },
    description: 'Categories, gift collections, occasions, industries served and company contact details.',
    inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  },
  {
    name: 'check_lead_time', title: 'Check lead time', annotations: { title: 'Check lead time', ...RO },
    description: 'Production lead time for a quantity, the earliest dispatch date (working days Mon–Sat from today), whether a needed-by date looks feasible, and whether the quantity is below the MOQ. Indicative only; confirmed in the quote.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['sku', 'quantity'],
      properties: {
        sku: { type: 'string' }, quantity: { type: 'integer', minimum: 1 },
        need_by: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'YYYY-MM-DD' },
      },
    },
  },
  {
    name: 'request_quote', title: 'Request a quote',
    annotations: { title: 'Request a quote', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    description: 'Send a quote REQUEST (not an order) to the Expert Corporate Solutions sales team; they reply by email or phone. Call ONLY after the person has confirmed their name, company, email and phone and agreed to share them. Returns a reference number.',
    inputSchema: {
      type: 'object', additionalProperties: false, required: ['name', 'company', 'email', 'phone'],
      properties: {
        name: { type: 'string', maxLength: 100 }, company: { type: 'string', maxLength: 150 },
        email: { type: 'string', maxLength: 150 }, phone: { type: 'string', maxLength: 20 },
        occasion: { type: 'string', maxLength: 100 }, quantity: { type: 'integer', minimum: 1 },
        budget_per_unit_inr: { type: 'number', minimum: 0 }, need_by: { type: 'string', description: 'YYYY-MM-DD' },
        city: { type: 'string', maxLength: 100 }, notes: { type: 'string', maxLength: 2000 },
        items: {
          type: 'array', maxItems: 50,
          items: { type: 'object', properties: { sku: { type: 'string' }, quantity: { type: 'integer', minimum: 1 }, colour: { type: 'string' }, branding: { type: 'string' } } },
        },
      },
    },
  },
]

const ok = (data) => ({ content: [{ type: 'text', text: JSON.stringify(data, null, 2) }], structuredContent: data, isError: false })
const fail = (message) => ({ content: [{ type: 'text', text: message }], isError: true })
const NOTE = 'Prices in INR excluding GST. null / "on request" = not published; do not estimate.'

const handlers = {
  search_products(a) {
    const limit = Math.min(30, Math.max(1, Number(a.limit) || 10))
    const found = searchProducts(loadProducts(), a)
    return ok({ count: found.length, returned: Math.min(limit, found.length), note: NOTE, products: found.slice(0, limit).map(publicProduct) })
  },
  get_product(a) {
    const p = findProduct(loadProducts(), a.sku)
    if (!p) return fail(`No product with SKU or slug "${a.sku}". Use search_products to find one.`)
    return ok({ note: NOTE, product: publicProduct(p) })
  },
  list_categories() {
    const products = loadProducts()
    const company = loadCompany()
    return ok({
      categories: [...new Set(products.map((p) => p.category).filter(Boolean))],
      collections: loadCollections(),
      occasions: [...new Set(products.flatMap((p) => p.occasions))],
      industries: ['IT and software', 'Banking and financial services', 'Manufacturing', 'Healthcare and pharma', 'Education', 'Startups'],
      company: {
        name: 'Expert Corporate Solutions', website: SITE_URL, location: company.location || null,
        email: company.email || null, phone: company.phone || null, quote_page: `${SITE_URL}/quote/`,
      },
      note: 'Sales are quote-led; there is no online checkout.',
    })
  },
  check_lead_time(a) {
    const p = findProduct(loadProducts(), a.sku)
    if (!p) return fail(`No product with SKU or slug "${a.sku}".`)
    const qty = Number(a.quantity)
    if (!(qty > 0)) return fail('quantity must be a positive whole number.')
    if (a.need_by && !/^\d{4}-\d{2}-\d{2}$/.test(a.need_by)) return fail('need_by must be YYYY-MM-DD.')
    const tier = tierFor(p, qty)
    const days = tier?.lead_time_days ?? null
    const today = new Date()
    const dispatch = days == null ? null : addWorkingDays(today, days).toISOString().slice(0, 10)
    let feasible = null
    if (dispatch && a.need_by) feasible = dispatch <= a.need_by
    return ok({
      sku: p.sku, name: p.name, quantity: qty,
      moq: p.moq, below_moq: p.moq == null ? null : qty < p.moq,
      lead_time_days: days, lead_time_display: days == null ? 'Lead time on request' : `${days} working days`,
      earliest_dispatch: dispatch, need_by: a.need_by || null, feasible,
      note: days == null
        ? 'Lead time is not published for this quantity: say "on request" and offer to request a quote.'
        : 'Indicative only (working days Mon–Sat, from today, before delivery transit). Confirmed in the quote.',
    })
  },
  async request_quote(a) {
    const items = Array.isArray(a.items) ? a.items.map((i) => {
      const p = findProduct(loadProducts(), i?.sku)
      return { ...i, name: p?.name || i?.sku, qty: i?.quantity }
    }) : []
    const { quote, error } = validateQuote({ ...a, items }, 'AI agent (MCP)')
    if (error) return fail(error)
    const ref = await submitQuote(quote)
    return ok({
      reference: ref, status: 'received',
      message: `Quote request ${ref} sent to Expert Corporate Solutions. This is a request, not an order; the sales team will reply to ${quote.email}.`,
    })
  },
}

// ---------- JSON-RPC ----------
const rpcError = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })

async function handleOne(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return rpcError(msg?.id, -32600, 'Invalid Request')
  const isNotification = msg.id === undefined
  if (isNotification) return null
  const { id, method, params = {} } = msg
  switch (method) {
    case 'initialize': {
      const asked = params.protocolVersion
      return { jsonrpc: '2.0', id, result: {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: { listChanged: false }, resources: {}, prompts: {} },
        serverInfo: SERVER_INFO, instructions: INSTRUCTIONS,
      } }
    }
    case 'ping': return { jsonrpc: '2.0', id, result: {} }
    case 'tools/list': return { jsonrpc: '2.0', id, result: { tools: TOOLS } }
    case 'resources/list': return { jsonrpc: '2.0', id, result: { resources: [] } }
    case 'resources/templates/list': return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } }
    case 'prompts/list': return { jsonrpc: '2.0', id, result: { prompts: [] } }
    case 'tools/call': {
      const h = handlers[params.name]
      if (!h) return rpcError(id, -32602, `Unknown tool: ${params.name}`)
      try {
        return { jsonrpc: '2.0', id, result: await h(params.arguments || {}) }
      } catch (e) {
        console.error(`[mcp] ${params.name} failed:`, e)
        return { jsonrpc: '2.0', id, result: fail('Something went wrong on our side. Please try again, or use ' + SITE_URL + '/quote/') }
      }
    }
    default: return rpcError(id, -32601, `Method not found: ${method}`)
  }
}

/** Handles a parsed JSON-RPC body (single or batch). Returns { status, body }. */
export async function handleMcp(body) {
  if (Array.isArray(body)) {
    if (!body.length) return { status: 400, body: rpcError(null, -32600, 'Empty batch') }
    const out = (await Promise.all(body.map(handleOne))).filter(Boolean)
    return out.length ? { status: 200, body: out } : { status: 202, body: null }
  }
  const out = await handleOne(body)
  return out ? { status: 200, body: out } : { status: 202, body: null }
}

export const isQuoteCall = (body) => [].concat(body).some((m) => m?.method === 'tools/call' && m?.params?.name === 'request_quote')
