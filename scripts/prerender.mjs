// Pre-rendering: puts the site's real text into dist/index.html at build time,
// so Google, LinkedIn and AI tools can read it without running JavaScript.
// Runs after "vite build" (browser files) and "vite build --ssr" (server entry).
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const root = path.resolve(import.meta.dirname, '..')
const indexFile = path.join(root, 'dist', 'index.html')
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js')

const { render } = await import(pathToFileURL(ssrEntry).href)
const appHtml = render()

let html = fs.readFileSync(indexFile, 'utf8')
if (!html.includes('<div id="root"></div>')) throw new Error('dist/index.html: empty <div id="root"></div> not found')
html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`)
// The page now has content without JavaScript, so drop the "enable JavaScript" notice.
html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, '')
fs.writeFileSync(indexFile, html)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
const words = appHtml.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length
console.log(`Pre-rendered dist/index.html (${words} words of content in the HTML)`)
