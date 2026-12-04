// Live product catalogue from the admin panel (Google Sheet "Catalogue" tab, via the website
// Apps Script ?action=catalog). Used at build time and by the running server.
// If the sheet can't be reached or has no products yet, the site uses content/catalog.json.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
export const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/var/data') ? '/var/data' : path.join(ROOT, 'data'))
export const LIVE_FILE = path.join(DATA_DIR, 'catalog-live.json')

/** The Apps Script /exec address (ENQUIRY_SHEET_URL, VITE_ENQUIRY_ENDPOINT, or .env / .env.production). */
export function sheetBaseUrl() {
  let base = process.env.ENQUIRY_SHEET_URL || process.env.VITE_ENQUIRY_ENDPOINT || ''
  for (const f of ['.env', '.env.production']) {
    if (base) break
    try {
      const m = fs.readFileSync(path.join(ROOT, f), 'utf8').match(/^VITE_ENQUIRY_ENDPOINT\s*=\s*(\S+)/m)
      if (m) base = m[1].replace(/^["']|["']$/g, '')
    } catch { /* no file */ }
  }
  return base
}

/** The Apps Script address for products: CATALOG_URL, or the base address + ?action=catalog. */
export function catalogUrl() {
  if (process.env.CATALOG_URL) return process.env.CATALOG_URL
  const base = sheetBaseUrl()
  return base ? `${base}${base.includes('?') ? '&' : '?'}action=catalog` : ''
}

/** Returns the products from the sheet, or null if unavailable or empty. */
export async function fetchSheetCatalog({ timeoutMs = 15000 } = {}) {
  const url = catalogUrl()
  if (process.env.CATALOG_SOURCE === 'file') return null
  if (!url) { console.error('[catalog] no Apps Script address set (VITE_ENQUIRY_ENDPOINT / CATALOG_URL)'); return null }
  try {
    const r = await fetch(url, {
      redirect: 'follow', signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ExpertWebsite/1.0)', Accept: 'application/json' },
    })
    const text = await r.text()
    let j
    try { j = JSON.parse(text) } catch {
      console.error(`[catalog] sheet did not return JSON (HTTP ${r.status}): ${text.replace(/\s+/g, ' ').slice(0, 200)}`)
      return null
    }
    if (j?.result !== 'success' || !Array.isArray(j.products)) {
      console.error(`[catalog] sheet answered without products: ${text.slice(0, 200)}`)
      return null
    }
    const list = j.products.filter((p) => p && p.sku && p.slug && p.name)
    if (!list.length) console.error(`[catalog] sheet has ${j.products.length} rows but none with SKU, slug and name`)
    return list.length ? list : null
  } catch (e) {
    console.error(`[catalog] could not reach the sheet: ${e.message}${e.cause ? ` (${e.cause.code || e.cause.message})` : ''}`)
    return null
  }
}

export function saveLive(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(LIVE_FILE, JSON.stringify(list, null, 2))
}
export function readLive() {
  try { const l = JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8')); return Array.isArray(l) && l.length ? l : null } catch { return null }
}
