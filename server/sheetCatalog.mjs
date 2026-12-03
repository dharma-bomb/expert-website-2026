// Live product catalogue from the admin panel (Google Sheet "Catalogue" tab, via the website
// Apps Script ?action=catalog). Used at build time and by the running server.
// If the sheet can't be reached or has no products yet, the site uses content/catalog.json.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
export const DATA_DIR = process.env.DATA_DIR || (fs.existsSync('/var/data') ? '/var/data' : path.join(ROOT, 'data'))
export const LIVE_FILE = path.join(DATA_DIR, 'catalog-live.json')

/** The Apps Script address: CATALOG_URL, or the enquiry endpoint from .env / .env.production. */
export function catalogUrl() {
  if (process.env.CATALOG_URL) return process.env.CATALOG_URL
  let base = process.env.ENQUIRY_SHEET_URL || process.env.VITE_ENQUIRY_ENDPOINT || ''
  for (const f of ['.env', '.env.production']) {
    if (base) break
    try {
      const m = fs.readFileSync(path.join(ROOT, f), 'utf8').match(/^VITE_ENQUIRY_ENDPOINT\s*=\s*(\S+)/m)
      if (m) base = m[1].replace(/^["']|["']$/g, '')
    } catch { /* no file */ }
  }
  return base ? `${base}${base.includes('?') ? '&' : '?'}action=catalog` : ''
}

/** Returns the products from the sheet, or null if unavailable or empty. */
export async function fetchSheetCatalog({ timeoutMs = 15000 } = {}) {
  const url = catalogUrl()
  if (!url || process.env.CATALOG_SOURCE === 'file') return null
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) })
    const j = await r.json()
    if (j?.result !== 'success' || !Array.isArray(j.products)) return null
    const list = j.products.filter((p) => p && p.sku && p.slug && p.name)
    return list.length ? list : null
  } catch {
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
