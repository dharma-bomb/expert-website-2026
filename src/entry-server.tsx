// Server-side entry: renders pages to plain HTML at build time (pre-rendering).
// Used only by scripts/prerender.mjs, never shipped to the browser.
import { renderToString } from 'react-dom/server'
import { Page, headFor } from './Router'
import { setPath } from './lib/route'
import { products, setProducts } from './catalog/catalog'
import { solutions } from './content/data'

/** Every page to pre-render (call after setProducts). */
export const pathsFor = () => ['/', '/products/', ...products.map((p) => `/products/${p.slug}/`), '/corporate-gifts-chennai/', ...solutions.map((s) => `/solutions/${s.id}/`), '/byb/', '/quote/', '/thank-you/', '/privacy/', '/ai/', '/404']
export { setProducts }
export const currentProducts = () => products

export function render(path: string) {
  setPath(path)
  return { html: renderToString(<Page path={path} />), head: headFor(path) }
}

export { jsonLdFor, catalogJson, sitemapXml, robotsTxt, llmsTxt } from './seo/seo'
