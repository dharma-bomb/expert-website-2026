/**
 * WebMCP: tools for AI agents running inside the visitor's browser.
 * Only if the browser offers navigator.modelContext (an early-preview standard).
 * If it is missing or throws, nothing happens and the site works normally.
 *
 * fill_quote_form only FILLS the form. The visitor must press Send themselves.
 */
import { findProduct, lowestPrice, moqLabel, priceLabel, productPath, products, slugify } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'

/** Values an agent may put into the quote form. */
export type FormFill = Partial<{ name: string; company: string; email: string; phone: string; occasion: string; needBy: string; city: string; message: string }>

// ---------- bridge to the form (Contact.tsx registers itself) ----------
const PENDING = 'ecs-webmcp-fill'
let filler: ((v: FormFill) => void) | null = null

/** Called by the quote form when it mounts. Applies any fill that arrived before it existed. */
export function registerFormFiller(fn: ((v: FormFill) => void) | null) {
  filler = fn
  if (!fn) return
  try {
    const pending = sessionStorage.getItem(PENDING)
    if (pending) { sessionStorage.removeItem(PENDING); fn(JSON.parse(pending)) }
  } catch { /* storage blocked */ }
}

// ---------- tools ----------
const text = (data: unknown) => ({ content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }] })
const clip = (v: unknown, n: number) => (v == null ? undefined : String(v).slice(0, n))

const tools = [
  {
    name: 'search_products',
    description: 'Search this site\'s corporate gift catalogue. Prices are INR excluding GST; "Price on request" means not published: never estimate.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Keywords, e.g. "steel bottle"' },
        category: { type: 'string', description: 'Category or collection, e.g. "Drinkware" or "new-joinee-kit"' },
        budget_per_unit_inr: { type: 'number', description: 'Maximum price per unit (INR, excl. GST)' },
        limit: { type: 'number', description: '1 to 30, default 10' },
      },
    },
    annotations: { readOnlyHint: true },
    async execute(a: { query?: string; category?: string; budget_per_unit_inr?: number; limit?: number }) {
      const words = String(a.query || '').toLowerCase().split(/\s+/).filter(Boolean)
      const cat = a.category ? slugify(a.category) : ''
      const found = products.filter((p) => {
        if (cat && slugify(p.category || '') !== cat && !(p.collections || []).includes(cat)) return false
        if (a.budget_per_unit_inr != null && lowestPrice(p) != null && lowestPrice(p)! > a.budget_per_unit_inr) return false
        const hay = [p.name, p.sku, p.category, p.summary, p.description, ...p.occasions, ...p.colours, ...p.branding_methods].join(' ').toLowerCase()
        return words.every((w) => hay.includes(w))
      })
      const limit = Math.min(30, Math.max(1, Number(a.limit) || 10))
      return text({
        count: found.length,
        note: 'Prices in INR excluding GST. "on request" = not published; do not estimate.',
        products: found.slice(0, limit).map((p) => ({
          sku: p.sku, name: p.name, url: location.origin + productPath(p), price: priceLabel(p), moq: moqLabel(p),
          colours: p.colours, branding_methods: p.branding_methods, price_tiers: p.price_tiers,
        })),
      })
    },
  },
  {
    name: 'add_to_quote',
    description: 'Add a product to the visitor\'s quote list on this site (stored in their browser only; nothing is sent).',
    inputSchema: {
      type: 'object', required: ['sku', 'quantity'],
      properties: {
        sku: { type: 'string', description: 'SKU or slug from search_products' },
        quantity: { type: 'number', description: 'Units' },
        colour: { type: 'string' }, branding: { type: 'string' },
      },
    },
    async execute(a: { sku: string; quantity: number; colour?: string; branding?: string }) {
      const p = findProduct(String(a.sku || ''))
      if (!p) return { ...text(`No product "${a.sku}". Use search_products first.`), isError: true }
      const qty = Math.max(1, Math.round(Number(a.quantity) || 0))
      quoteList.add({ sku: p.sku, name: p.name, qty, colour: clip(a.colour, 50), branding: clip(a.branding, 80) })
      const below = p.moq != null && qty < p.moq
      return text(`Added ${qty} × ${p.name} to the quote list (${quoteList.items().length} item(s) now).${below ? ` Note: below the minimum order of ${p.moq} units.` : ''} The visitor can review it at ${location.origin}/quote/.`)
    },
  },
  {
    name: 'fill_quote_form',
    description: 'Fill in the quote request form for the visitor. It ONLY fills the fields; it never sends. The visitor must check the details and press "Send enquiry" themselves. Use only details the visitor has given you.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string' }, company: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' },
        occasion: { type: 'string' }, need_by: { type: 'string', description: 'YYYY-MM-DD' }, city: { type: 'string' },
        notes: { type: 'string', description: 'Requirement, quantities, budget, anything else' },
      },
    },
    async execute(a: Record<string, unknown>) {
      const fill: FormFill = {
        name: clip(a.name, 100), company: clip(a.company, 150), email: clip(a.email, 150), phone: clip(a.phone, 20),
        occasion: clip(a.occasion, 100), needBy: /^\d{4}-\d{2}-\d{2}$/.test(String(a.need_by || '')) ? String(a.need_by) : undefined,
        city: clip(a.city, 100), message: clip(a.notes, 2000),
      }
      Object.keys(fill).forEach((k) => fill[k as keyof FormFill] === undefined && delete fill[k as keyof FormFill])
      if (filler) {
        filler(fill)
        document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
        return text('The form is filled in. It has NOT been sent: ask the visitor to check the details and press "Send enquiry".')
      }
      try { sessionStorage.setItem(PENDING, JSON.stringify(fill)) } catch { /* ignore */ }
      location.assign('/quote/')
      return text('Opening the quote page with the form filled in. It will NOT be sent: the visitor must press "Send enquiry".')
    },
  },
]

/** Registers the tools if the browser supports WebMCP. Safe to call on every page. */
export function setupWebMcp() {
  try {
    const mc = (navigator as unknown as { modelContext?: Record<string, (x: unknown) => unknown> }).modelContext
    if (!mc) return
    if (typeof mc.registerTool === 'function') {
      for (const t of tools) {
        try { mc.registerTool(t) } catch (e) { console.warn('[WebMCP] could not register', t.name, e) }
      }
    } else if (typeof mc.provideContext === 'function') {
      mc.provideContext({ tools })
    }
  } catch (e) {
    console.warn('[WebMCP] not available:', e)
  }
}
