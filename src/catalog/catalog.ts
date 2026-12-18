/**
 * Product catalogue: data in /content/catalog.json, logic shared by the pages
 * (and later by the MCP server). Unknown values stay null and show as "on request".
 */
import raw from '../../content/catalog.json'
import rawCollections from '../../content/collections.json'

export type PriceTier = { min_qty: number | null; max_qty: number | null; unit_price_inr: number | null; lead_time_days: number | null }
export type Product = {
  /** Extra photos after the main one (Gallery images in the admin). */
  images?: string[]
  /** Shopify variant ID: when set, the product page shows a Buy now button. */
  shopify_variant?: string | null
  sku: string
  slug: string
  name: string
  category: string | null
  /** Gift collections this product appears in (slugs from content/collections.json). */
  collections: string[]
  tag: string | null
  summary: string
  description: string
  occasions: string[]
  colours: string[]
  branding_methods: string[]
  specs: Record<string, string>
  hsn: string | null
  gst_rate: number | null
  moq: number | null
  price_tiers: PriceTier[]
  eco: boolean
  image: string | null
  /** Shown in the "Order online" strip on the home page (set in the admin panel). */
  featured?: boolean
  /** One-line headline for the home page card. */
  featured_text?: string | null
  brand?: string | null
  product_type?: string | null
  subcategory?: string | null
  /** Rich text from the admin (cleaned again by cleanHtml before it is shown). */
  description_html?: string
  key_features?: string[]
  tags?: string[]
  new_arrival?: boolean
  best_seller?: boolean
  tech_specs_html?: string
  b2b_price?: number | null
  lead_time?: string | null
  bulk_enquiry?: boolean
  customization?: boolean
  branding_charges?: string | null
  sample_available?: boolean | null
  sample_lt_days?: number | null
  production_lt_days?: number | null
  customization_lt_days?: number | null
}

/** Keeps only safe formatting tags from admin rich text (also runs in the prerender, without a DOM). */
export function cleanHtml(h: string | undefined | null): string {
  let s = String(h ?? '').replace(/<(script|style|iframe|object|embed)[\s\S]*?<\/\1>/gi, '')
  s = s.replace(/<\/?([a-z0-9]+)([^>]*)>/gi, (m, tag: string, attrs: string) => {
    const t = tag.toLowerCase(); const close = m[1] === '/'
    if (['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'h3', 'h4'].includes(t)) return close ? `</${t}>` : `<${t}>`
    if (t === 'a') {
      if (close) return '</a>'
      const href = (/href\s*=\s*"([^"]*)"/i.exec(attrs) || /href\s*=\s*'([^']*)'/i.exec(attrs) || [])[1] || ''
      return /^(https?:|mailto:|tel:)/i.test(href) ? `<a href="${href.replace(/"/g, '&quot;')}" rel="noopener">` : ''
    }
    return ''
  })
  return s.trim()
}

/**
 * The live catalogue comes from the admin panel (Google Sheet "Catalogue" tab). The server puts it
 * into every page as window.__CATALOG__; content/catalog.json is only the fallback.
 */
declare global { interface Window { __CATALOG__?: Product[] } }
const fromPage = typeof window !== 'undefined' && Array.isArray(window.__CATALOG__) ? window.__CATALOG__ : null
export let products: Product[] = normalise(fromPage ?? (raw as unknown as Product[]))

function normalise(list: Product[]): Product[] {
  return list.map((p) => ({
    ...p,
    category: p.category || null, tag: p.tag || null, summary: p.summary || '', description: p.description || '',
    collections: p.collections || [], occasions: p.occasions || [], colours: p.colours || [], branding_methods: p.branding_methods || [],
    specs: p.specs || {}, price_tiers: p.price_tiers || [], hsn: p.hsn || null, gst_rate: p.gst_rate ?? null, moq: p.moq ?? null,
    eco: p.eco === true, image: p.image || null, images: p.images || [], shopify_variant: p.shopify_variant || null,
    featured: p.featured === true, featured_text: p.featured_text || null,
    brand: p.brand || null, product_type: p.product_type || null, subcategory: p.subcategory || null,
    description_html: cleanHtml(p.description_html), key_features: p.key_features || [], tags: p.tags || [],
    new_arrival: p.new_arrival === true, best_seller: p.best_seller === true, tech_specs_html: cleanHtml(p.tech_specs_html),
    b2b_price: p.b2b_price ?? null, lead_time: p.lead_time || null, bulk_enquiry: p.bulk_enquiry === true,
    customization: p.customization === true, branding_charges: p.branding_charges || null,
    sample_available: typeof p.sample_available === 'boolean' ? p.sample_available : null,
    sample_lt_days: p.sample_lt_days ?? null, production_lt_days: p.production_lt_days ?? null, customization_lt_days: p.customization_lt_days ?? null,
  }))
}

export const slugify = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const categoriesOf = (list: Product[]) => [...new Set(list.map((p) => p.category).filter((c): c is string => Boolean(c)))].map((name) => ({ name, slug: slugify(name) }))
export let categories = categoriesOf(products)

/** Gift collections shown under "Products" in the header. */
export const collections = rawCollections as { slug: string; name: string; blurb: string }[]

const occasionsOf = (list: Product[]) => [...new Set(list.flatMap((p) => p.occasions))].map((name) => ({ name, slug: slugify(name) }))
export let occasions = occasionsOf(products)

/** Replace the catalogue (used when pre-rendering with the live list from the sheet). */
export function setProducts(list: Product[]) {
  products = normalise(list)
  categories = categoriesOf(products)
  occasions = occasionsOf(products)
}

export const findProduct = (key: string) => {
  const k = key.trim().toLowerCase()
  return products.find((p) => p.slug === k || p.sku.toLowerCase() === k) || null
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })
export const formatINR = (n: number | null) => (n == null ? null : inr.format(n))

export function lowestPrice(p: Product) {
  const prices = p.price_tiers.map((t) => t.unit_price_inr).filter((v): v is number => v != null)
  return prices.length ? Math.min(...prices) : null
}
export const priceLabel = (p: Product) => {
  const low = lowestPrice(p)
  return low == null ? 'Price on request' : `From ${formatINR(low)} / unit + GST`
}
export const moqLabel = (p: Product) => (p.moq == null ? 'MOQ on request' : `MOQ ${p.moq} units`)

/**
 * Products can be tagged with a solution (e.g. "welcome-kits") in the admin panel; the tag is stored in the product's
 * collections list next to the gift collections, so `?solution=welcome-kits` simply matches that tag.
 */
export function filterProducts(list: Product[], f: { category?: string | null; occasion?: string | null; collection?: string | null; solution?: string | null }) {
  return list.filter((p) =>
    (!f.collection || (p.collections || []).includes(f.collection)) &&
    (!f.solution || (p.collections || []).includes(f.solution)) &&
    (!f.category || slugify(p.category || '') === slugify(f.category)) &&
    (!f.occasion || p.occasions.some((o) => slugify(o) === slugify(f.occasion!))))
}

export const productPath = (p: Product) => `/products/${p.slug}/`

/** Products ticked "Show on landing page" in the admin panel. */
export const featuredProducts = () => products.filter((p) => p.featured)
