// Catalogue logic for the server and the MCP tools. Node.js built-ins only.
// The data files are re-read on every call, so edits go live without a restart.
import fs from 'node:fs'
import path from 'node:path'
import { readLive } from './sheetCatalog.mjs'

export const ROOT = path.resolve(import.meta.dirname, '..')
const CONTENT = path.join(ROOT, 'content')
export const SITE_URL = 'https://www.expertcorporatesolutions.com'

const read = (name) => JSON.parse(fs.readFileSync(path.join(CONTENT, name), 'utf8'))

/** Products from the admin panel (last good copy), or content/catalog.json if there are none yet. */
export function loadProducts() {
  return (readLive() || read('catalog.json')).map((p) => ({
    ...p,
    collections: p.collections || [], occasions: p.occasions || [], colours: p.colours || [],
    branding_methods: p.branding_methods || [], specs: p.specs || {}, price_tiers: p.price_tiers || [],
    moq: Number.isFinite(p.moq) ? p.moq : null,
  }))
}
export const loadCollections = () => read('collections.json')
export const loadCompany = () => read('company.json')

/** Drive links -> a direct image address; site paths -> full URL. */
export function imageUrl(p) {
  if (!p) return null
  const d = String(p).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/)
  if (d) return `https://lh3.googleusercontent.com/d/${d[1]}=w1200`
  return /^https?:/.test(p) ? p : SITE_URL + p
}

export const slugify = (s) => String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function findProduct(products, key) {
  if (!key) return null
  const k = String(key).trim().toLowerCase()
  return products.find((p) => p.sku.toLowerCase() === k || p.slug === k) || null
}

export function lowestPrice(p) {
  const v = p.price_tiers.map((t) => t.unit_price_inr).filter((x) => x != null)
  return v.length ? Math.min(...v) : null
}

export function tierFor(p, qty) {
  const q = Number(qty)
  if (!Number.isFinite(q)) return null
  return p.price_tiers.find((t) => (t.min_qty == null || q >= t.min_qty) && (t.max_qty == null || q <= t.max_qty)) || null
}

/** Product as returned to AI assistants and in /catalog.json. Unknown stays null. */
export function publicProduct(p) {
  return {
    sku: p.sku, slug: p.slug, name: p.name, url: `${SITE_URL}/products/${p.slug}/`, image: imageUrl(p.image), images: (p.images || []).map(imageUrl),
    category: p.category ?? null, collections: p.collections, tag: p.tag ?? null, summary: p.summary ?? '', description: p.description ?? '',
    occasions: p.occasions, colours: p.colours, branding_methods: p.branding_methods, specs: p.specs,
    hsn: p.hsn ?? null, gst_rate: p.gst_rate ?? null,
    moq: p.moq, moq_display: p.moq == null ? 'MOQ on request' : `${p.moq} units`,
    lowest_unit_price_inr: lowestPrice(p),
    price_display: lowestPrice(p) == null ? 'Price on request' : `From ₹${lowestPrice(p)} per unit + GST`,
    price_tiers: p.price_tiers.map((t) => ({
      min_qty: t.min_qty ?? null, max_qty: t.max_qty ?? null,
      unit_price_inr: t.unit_price_inr ?? null, lead_time_days: t.lead_time_days ?? null,
      unit_price_display: t.unit_price_inr == null ? 'Price on request' : `₹${t.unit_price_inr} + GST`,
      lead_time_display: t.lead_time_days == null ? 'Lead time on request' : `${t.lead_time_days} working days`,
    })),
    eco: p.eco === true, currency: 'INR', prices_exclude_gst: true,
    brand: p.brand ?? null, product_type: p.product_type ?? null, subcategory: p.subcategory ?? null,
    key_features: p.key_features || [], tags: p.tags || [],
    lead_time: p.lead_time ?? null, customization_available: p.customization === true, bulk_orders_welcome: p.bulk_enquiry === true,
    branding_charges: p.branding_charges ?? null,
    sample_available: typeof p.sample_available === 'boolean' ? p.sample_available : null, sample_lead_time_days: p.sample_lt_days ?? null,
    production_lead_time_days: p.production_lt_days ?? null, customization_lead_time_days: p.customization_lt_days ?? null,
  }
}

export function searchProducts(products, f = {}) {
  const words = String(f.query || '').toLowerCase().split(/\s+/).filter(Boolean)
  const budget = f.budget_per_unit_inr != null ? Number(f.budget_per_unit_inr) : null
  const qty = f.quantity != null ? Number(f.quantity) : null
  return products.filter((p) => {
    if (f.category) {
      const c = slugify(f.category)
      if (slugify(p.category || '') !== c && !p.collections.includes(c)) return false
    }
    if (f.occasion && !p.occasions.some((o) => slugify(o) === slugify(f.occasion))) return false
    if (f.eco_only && !p.eco) return false
    if (words.length) {
      const hay = [p.name, p.sku, p.category, p.tag, p.summary, p.description, ...p.occasions, ...p.colours, ...p.branding_methods, ...p.collections]
        .filter(Boolean).join(' ').toLowerCase()
      if (!words.every((w) => hay.includes(w))) return false
    }
    if (budget != null && lowestPrice(p) != null && lowestPrice(p) > budget) return false // unknown price is kept
    if (qty != null && p.moq != null && qty < p.moq) return false
    return true
  })
}

/** Adds working days (Monday to Saturday) to a date. */
export function addWorkingDays(from, days) {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()))
  let left = days
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    if (d.getUTCDay() !== 0) left--
  }
  return d
}
