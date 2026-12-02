# Expert MCP-ready website (prototype)

New pre-rendered, MCP-ready site for expertcorporatesolutions.com. Built to `../REQUIREMENTS.md`.
This folder is separate from the live React site; nothing here is published until we host it.

## Run it (Git Bash, Node.js 20+)
```bash
cd mcp-site
npm run build     # writes the HTML into dist/
npm start         # http://localhost:8080
```
After editing anything in `data/`, `lib/` or `public/`, stop the server (Ctrl+C) and run both commands again.

## Where things are
| Path | What it is |
|---|---|
| `data/products.json` | Products. Unknown values stay `null` and show as "On request". |
| `data/site.json` | Company details, categories, occasions, industries, process steps, client names. |
| `lib/catalog.js` | Product logic (filters, prices, tiers), shared by the site and the MCP server. |
| `lib/render.js` | The HTML for every page. |
| `build.js` | Writes all pages into `dist/`. |
| `server.js` | Serves `dist/`, the catalogue filters, `/healthz`, and later `/mcp` and `/api/quote`. |
| `public/assets/` | CSS, JavaScript and images. Product photos go in `public/assets/products/<slug>.jpg`. |

## Progress
- [x] Phase 1: pages P1–P7 plus privacy page, 8 sample products, filters without JavaScript
- [ ] Phase 2: SEO and AI files (JSON-LD, sitemap, robots.txt, llms.txt, catalog.json, OG tags)
- [ ] Phase 3: MCP server (5 tools)
- [ ] Phase 4: quote list and quote form, saved to a local file
- [ ] Phase 5: WebMCP
- [ ] Phase 6: security, rate limits, accessibility, mobile, Lighthouse
- [ ] Phase 7: automated tests (`npm test`)
- [ ] Phase 8: Zoho CRM
- [ ] Phase 9: real content
- [ ] Phase 10: hosting (Render, domain)
