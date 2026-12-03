// Pre-rendering: writes every page's real text into dist/ (plus sitemap, robots, llms.txt and
// catalog.json), so Google, LinkedIn and AI tools can read it without running JavaScript.
// Runs after "vite build" and "vite build --ssr". The running server calls prerender() again
// whenever products change in the admin panel, so pages update without a new deploy.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js')
const templateFile = path.join(dist, '.template.html') // untouched copy of Vite's index.html

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** Renders all pages. products: the live list from the sheet, or null for content/catalog.json. */
export async function prerender(products = null) {
  const ssr = await import(pathToFileURL(ssrEntry).href)
  if (products) ssr.setProducts(products)

  if (!fs.existsSync(templateFile)) fs.copyFileSync(path.join(dist, 'index.html'), templateFile)
  let template = fs.readFileSync(templateFile, 'utf8')
  if (!template.includes('<div id="root"></div>')) throw new Error('index.html: empty <div id="root"></div> not found')
  // The same product list the page was rendered with, so the browser shows exactly the same thing.
  const data = JSON.stringify(ssr.currentProducts()).replace(/</g, '\\u003c')
  template = template.replace('</head>', `<script>window.__CATALOG__=${data}</script></head>`)

  // Remove product pages that no longer exist.
  const prodDir = path.join(dist, 'products')
  const keep = new Set(ssr.currentProducts().map((p) => p.slug))
  if (fs.existsSync(prodDir)) {
    for (const d of fs.readdirSync(prodDir, { withFileTypes: true })) {
      if (d.isDirectory() && !keep.has(d.name)) fs.rmSync(path.join(prodDir, d.name), { recursive: true, force: true })
    }
  }

  const paths = ssr.pathsFor()
  for (const p of paths) {
    const { html: appHtml, head } = ssr.render(p)
    let html = template.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
    html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, '')
    html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => ssr.jsonLdFor(p))
    if (head) {
      html = html
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(head.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(head.description)}`)
        .replace(/(<link rel="canonical" href=")[^"]*/, `$1${esc(head.url)}`)
        .replace(/(<meta property="og:url" content=")[^"]*/, `$1${esc(head.url)}`)
        .replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g, `$1${esc(head.title)}`)
        .replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g, `$1${esc(head.description)}`)
    }
    const out = p === '/404' ? path.join(dist, '404.html') : path.join(dist, p, 'index.html')
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out + '.tmp', html)
    fs.renameSync(out + '.tmp', out) // never serve a half-written page
  }

  const today = new Date().toISOString().slice(0, 10)
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), ssr.sitemapXml(paths, today))
  fs.writeFileSync(path.join(dist, 'robots.txt'), ssr.robotsTxt())
  fs.writeFileSync(path.join(dist, 'llms.txt'), ssr.llmsTxt())
  fs.writeFileSync(path.join(dist, 'catalog.json'), ssr.catalogJson())
  return { pages: paths.length, products: ssr.currentProducts().length }
}

// Run from "npm run build": use the sheet's products if reachable, else content/catalog.json.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  fs.rmSync(templateFile, { force: true })
  const { fetchSheetCatalog, saveLive } = await import('../server/sheetCatalog.mjs')
  const live = await fetchSheetCatalog()
  if (live) saveLive(live)
  const r = await prerender(live)
  console.log(`Pre-rendered ${r.pages} pages (${r.products} products from ${live ? 'the admin panel' : 'content/catalog.json'}) into dist/, plus sitemap.xml, robots.txt, llms.txt and catalog.json`)
}
