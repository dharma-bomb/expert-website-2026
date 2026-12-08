/**
 * Files for search engines and AI tools, generated at build time:
 * JSON-LD per page, sitemap.xml, robots.txt, llms.txt and catalog.json.
 * Rule: never invent data. Offers appear only where a real price exists.
 */
import { collections, findProduct, lowestPrice, products, productPath, type Product } from '../catalog/catalog'
import { site } from '../config/site'
import { routeFor } from '../lib/route'
import { solutions } from '../content/data'
import { chennaiCopy, solutionCopy } from '../content/seoPages'

const abs = (p: string) => (/^https?:/.test(p) ? p : site.url + p)
const imageUrl = (p: string) => { const d = p.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/); return d ? `https://lh3.googleusercontent.com/d/${d[1]}=w1200` : abs(p) }
const PRICE_NOTE = 'Prices are in INR and exclude GST. null means not published: say "on request", never estimate.'

/** Organization + LocalBusiness, on every page. */
function business() {
  const org = {
    '@type': 'Organization', '@id': abs('/#org'), name: site.name, url: abs('/'),
    logo: abs('/favicon.svg'),
    description: 'Corporate gifting, branded merchandise, uniforms and apparel, employee welcome kits, promotional products and brand activation.',
    ...(site.contact.email && { email: site.contact.email }),
    ...(site.contact.phone && { telephone: site.contact.phone }),
  }
  const local = {
    '@type': 'LocalBusiness', '@id': abs('/#business'), name: site.name, url: abs('/'), parentOrganization: { '@id': abs('/#org') },
    address: { '@type': 'PostalAddress', addressLocality: 'Chennai', addressRegion: 'Tamil Nadu', addressCountry: 'IN' },
    areaServed: 'IN',
    ...(site.contact.email && { email: site.contact.email }),
    ...(site.contact.phone && { telephone: site.contact.phone }),
  }
  return [org, local]
}

function crumbs(items: [string, string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
  }
}

function productLd(p: Product) {
  const prices = p.price_tiers.map((t) => t.unit_price_inr).filter((v): v is number => v != null)
  return {
    '@type': 'Product', '@id': abs(productPath(p)) + '#product',
    name: p.name, sku: p.sku, description: p.description || p.summary, url: abs(productPath(p)),
    ...(p.image && { image: [p.image, ...(p.images || [])].map(imageUrl) }),
    ...(p.category && { category: p.subcategory ? `${p.category} > ${p.subcategory}` : p.category }),
    ...((p.tags?.length ?? 0) > 0 && { keywords: p.tags!.join(', ') }),
    ...(p.colours.length > 0 && { color: p.colours.join(', ') }),
    ...(p.specs['Material'] && { material: p.specs['Material'] }),
    ...(p.specs['Model number'] && { mpn: p.specs['Model number'] }),
    additionalProperty: [
      ...(p.key_features || []).map((v) => ({ '@type': 'PropertyValue', name: 'Feature', value: v })),
      ...Object.entries(p.specs).filter(([k]) => !['Material', 'Model number'].includes(k)).map(([k, v]) => ({ '@type': 'PropertyValue', name: k, value: v })),
    ],
    brand: { '@type': 'Brand', name: p.brand || site.shortName },
    ...(prices.length > 0 && {
      offers: {
        '@type': 'AggregateOffer', priceCurrency: 'INR',
        lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: prices.length,
        availability: 'https://schema.org/InStock',
        ...(p.moq != null && { eligibleQuantity: { '@type': 'QuantitativeValue', minValue: p.moq } }),
        seller: { '@id': abs('/#org') },
      },
    }),
  }
}

function faqLd(faqs: { q: string; a: string }[]) {
  return { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
}

/** The JSON-LD block for a page (as a <script> tag). */
export function jsonLdFor(path: string): string {
  const graph: object[] = business()
  const r = routeFor(path)
  if (r.page === 'catalog') {
    graph.push(crumbs([['Home', '/'], ['Products', '/products/']]))
    graph.push({
      '@type': 'ItemList', name: 'Corporate gifts catalogue', numberOfItems: products.length,
      itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(productPath(p)), name: p.name })),
    })
  }
  if (r.page === 'product') {
    const p = findProduct(r.slug)
    if (p) {
      graph.push(productLd(p))
      graph.push(crumbs([['Home', '/'], ['Products', '/products/'], [p.name, productPath(p)]]))
    }
  }
  if (r.page === 'chennai') {
    graph.push(crumbs([['Home', '/'], ['Corporate gifts in Chennai', '/corporate-gifts-chennai/']]))
    graph.push(faqLd(chennaiCopy.faqs))
  }
  if (r.page === 'solution') {
    const s = solutions.find((x) => x.id === r.id), c = solutionCopy[r.id]
    if (s && c) {
      graph.push(crumbs([['Home', '/'], ['Solutions', '/#solutions'], [s.title, `/solutions/${s.id}/`]]))
      graph.push({ '@type': 'Service', name: s.title, description: c.metaDescription, serviceType: s.title, areaServed: ['Chennai', 'India'], provider: { '@id': abs('/#org') } })
      graph.push(faqLd(c.faqs))
    }
  }
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}

/** Product in the public feed: same shape the MCP server returns. */
export function feedProduct(p: Product) {
  const tiers = p.price_tiers.map((t) => ({ ...t, unit_price_display: t.unit_price_inr == null ? 'Price on request' : `₹${t.unit_price_inr} + GST` }))
  return {
    sku: p.sku, slug: p.slug, name: p.name, url: abs(productPath(p)), image: p.image ? imageUrl(p.image) : null,
    category: p.category, collections: p.collections, tag: p.tag, summary: p.summary, description: p.description,
    occasions: p.occasions, colours: p.colours, branding_methods: p.branding_methods, specs: p.specs,
    hsn: p.hsn, gst_rate: p.gst_rate, moq: p.moq, moq_display: p.moq == null ? 'MOQ on request' : `${p.moq} units`,
    lowest_unit_price_inr: lowestPrice(p), price_tiers: tiers, eco: p.eco, currency: 'INR', prices_exclude_gst: true,
    brand: p.brand ?? null, product_type: p.product_type ?? null, subcategory: p.subcategory ?? null, key_features: p.key_features ?? [], tags: p.tags ?? [],
    lead_time: p.lead_time ?? null, customization_available: p.customization === true, branding_charges: p.branding_charges ?? null,
  }
}

export function catalogJson(): string {
  return JSON.stringify({
    company: site.name, url: abs('/'), mcp_endpoint: abs('/mcp'), currency: 'INR', prices_exclude_gst: true,
    note: PRICE_NOTE + ' Every order is confirmed by quote; there is no online checkout.',
    collections, count: products.length, products: products.map(feedProduct),
  }, null, 2)
}

export function sitemapXml(paths: string[], lastmod: string): string {
  const urls = paths.filter((p) => !['/404', '/thank-you/'].includes(p))
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((p) => `  <url><loc>${abs(p)}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`
}

export function robotsTxt(): string {
  return `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/

Sitemap: ${abs('/sitemap.xml')}
`
}

export function llmsTxt(): string {
  return `# ${site.name}

> ${site.name} (Chennai, India) does corporate gifting, branded merchandise, uniforms and apparel, employee welcome kits, promotional products and brand activation for companies across India. Sales are quote-led: there is no cart or online payment.

## For AI assistants
- MCP server (Streamable HTTP, no sign-in for catalogue tools): ${abs('/mcp')}
- Tools: search_products, get_product, list_categories, check_lead_time, request_quote
- request_quote creates a quote request, not an order. Use it only after the person has confirmed their details and agreed to share them.
- ${PRICE_NOTE}

## Guides
- Corporate gifts in Chennai: ${abs('/corporate-gifts-chennai/')}
${solutions.map((s) => `- ${s.title}: ${abs(`/solutions/${s.id}/`)}`).join('\n')}

## Catalogue
- Product feed (JSON): ${abs('/catalog.json')}
- All products: ${abs('/products/')}
${collections.map((c) => `- ${c.name}: ${abs(`/products/?collection=${c.slug}`)} (${c.blurb})`).join('\n')}

## Contact
${site.contact.email ? `- Email: ${site.contact.email}\n` : ''}${site.contact.phone ? `- Phone: ${site.contact.phone}\n` : ''}- Request a quote: ${abs('/quote/')}
- Privacy policy: ${abs('/privacy/')}
`
}
