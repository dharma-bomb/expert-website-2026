/**
 * Product catalogue: data in /content/catalog.json, logic shared by the pages
 * (and later by the MCP server). Unknown values stay null and show as "on request".
 */
import raw from '../../content/catalog.json'
import rawCollections from '../../content/collections.json'

export type PriceTier = { min_qty: number | null; max_qty: number | null; unit_price_inr: number | null; lead_time_days: number | null }
export type Product = {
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
}

export const products = raw as unknown as Product[]

export const slugify = (s: string) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const categories = [...new Set(products.map((p) => p.category).filter((c): c is string => Boolean(c)))]
  .map((name) => ({ name, slug: slugify(name) }))

/** Gift collections shown under "Products" in the header. */
export const collections = rawCollections as { slug: string; name: string; blurb: string }[]

export const occasions = [...new Set(products.flatMap((p) => p.occasions))].map((name) => ({ name, slug: slugify(name) }))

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

export function filterProducts(list: Product[], f: { category?: string | null; occasion?: string | null; collection?: string | null }) {
  return list.filter((p) =>
    (!f.collection || (p.collections || []).includes(f.collection)) &&
    (!f.category || slugify(p.category || '') === slugify(f.category)) &&
    (!f.occasion || p.occasions.some((o) => slugify(o) === slugify(f.occasion!))))
}

export const productPath = (p: Product) => `/products/${p.slug}/`
