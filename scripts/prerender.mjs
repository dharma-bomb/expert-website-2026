// Pre-rendering: writes every page's real text into dist/ at build time,
// so Google, LinkedIn and AI tools can read it without running JavaScript.
// Runs after "vite build" (browser files) and "vite build --ssr" (server entry).
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const dist = path.join(root, 'dist')
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js')
const { render, paths, jsonLdFor, catalogJson, sitemapXml, robotsTxt, llmsTxt } = await import(pathToFileURL(ssrEntry).href)

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
if (!template.includes('<div id="root"></div>')) throw new Error('dist/index.html: empty <div id="root"></div> not found')

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

let pages = 0
for (const p of paths) {
  const { html: appHtml, head } = render(p)
  let html = template.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
  html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, '')
  // Structured data for this page (replaces the generic block in index.html).
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => jsonLdFor(p))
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
  fs.writeFileSync(out, html)
  pages++
}

// Files for search engines and AI tools.
const today = new Date().toISOString().slice(0, 10)
fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemapXml(paths, today))
fs.writeFileSync(path.join(dist, 'robots.txt'), robotsTxt())
fs.writeFileSync(path.join(dist, 'llms.txt'), llmsTxt())
fs.writeFileSync(path.join(dist, 'catalog.json'), catalogJson())

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Pre-rendered ${pages} pages into dist/, plus sitemap.xml, robots.txt, llms.txt and catalog.json`)
