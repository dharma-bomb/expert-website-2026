/**
 * All editable website content.
 *
 * The JSON files in /content are the website's built-in text and images.
 * The Expert Admin panel (Google Sheet "Website Content" tab) can change any of them live,
 * add new items or hide items — without a rebuild. See admin-panel/ADMIN-PANEL-SETUP.md.
 */
import company from '../../content/company.json'
import opening from '../../content/opening.json'
import about from '../../content/about.json'
import products from '../../content/products.json'
import solutions from '../../content/solutions.json'
import processSteps from '../../content/process.json'
import branding from '../../content/branding.json'
import industries from '../../content/industries.json'
import clients from '../../content/clients.json'
import why from '../../content/why.json'
import contact from '../../content/contact.json'
import workspace from '../../content/workspace.json'

export const content = { company, opening, about, products, solutions, process: processSteps, branding, industries, clients, why, workspace, contact }
export type Content = typeof content

type AnyItem = { id?: string; name?: string; title?: string }
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
/** Stable id of a list item (new items added in the admin get one from their name). */
export const itemId = (it: AnyItem) => it.id || slug(it.name || it.title || '')

/** Comma-separated "orange words" → list */
export const words = (s?: string) => (s || '').split(',').map((w) => w.trim()).filter(Boolean)

/** Image path from the admin / sheet → URL the browser can load. Google Drive share links work too. */
export function img(p?: string) {
  if (!p) return ''
  const v = p.trim()
  const drive = v.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=|thumbnail\?(?:.*&)?id=)([\w-]{20,})/)
  if (drive) return `https://lh3.googleusercontent.com/d/${drive[1]}=w1600`
  if (/^(https?:|data:|blob:)/.test(v)) return v
  return import.meta.env.BASE_URL + v.replace(/^\/+/, '')
}

/**
 * Apply Google Sheet values. Keys look like:
 *   about.title                         (a field)
 *   products.items.backpack.name        (a field of one list item, by its id)
 *   opening.captions.kit.title          (a field of a fixed group)
 */
export function applyOverrides(values: Record<string, unknown>) {
  const root = content as unknown as Record<string, Record<string, unknown>>
  for (const [key, raw] of Object.entries(values)) {
    const val = String(raw ?? '').replace(/\\n/g, '\n').trim()
    if (!val) continue
    const [sec, field, item, sub] = key.trim().split('.')
    const s = root[sec]
    if (!s || !field) continue
    if (!item) { if (typeof s[field] === 'string') s[field] = val; continue }
    const group = s[field]
    let target: Record<string, unknown> | undefined
    if (Array.isArray(group)) {
      target = (group as AnyItem[]).find((x) => itemId(x) === item) as Record<string, unknown> | undefined
      // a new item added from the admin panel
      if (!target && sub && /^[a-z0-9-]+$/.test(item)) { target = { id: item }; (group as unknown[]).push(target) }
    } else if (group && typeof group === 'object') target = (group as Record<string, Record<string, unknown>>)[item]
    if (!target || !sub) continue
    if (Array.isArray(target[sub]) || sub === 'includes') target[sub] = val.split('\n').map((x) => x.trim()).filter(Boolean)
    else if (target[sub] === undefined || typeof target[sub] === 'string') target[sub] = val
  }
  // drop items marked "Hide on website", and new items that are still missing their name
  for (const sec of Object.values(root)) {
    for (const [k, list] of Object.entries(sec)) {
      if (!Array.isArray(list) || !list.length || typeof list[0] !== 'object') continue
      sec[k] = (list as Record<string, unknown>[]).filter((it) =>
        !/^(yes|true|1)$/i.test(String(it.hidden || '')) && Boolean(it.name || it.title))
    }
  }
}

const ENDPOINT = ((import.meta.env.VITE_CONTENT_ENDPOINT as string | undefined) || (import.meta.env.VITE_ENQUIRY_ENDPOINT as string | undefined) || '').trim()
const CACHE_KEY = 'ecs-sheet-content'

/** Fetch the sheet's values (waits at most `timeout` ms; falls back to the last values seen). */
export async function loadSheetOverrides(timeout = 1500) {
  if (!ENDPOINT || import.meta.env.MODE === 'single') return
  let cached: Record<string, unknown> | null = null
  try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null') } catch { /* storage unavailable */ }
  const fresh = fetch(`${ENDPOINT}${ENDPOINT.includes('?') ? '&' : '?'}action=content`, { redirect: 'follow' })
    .then((r) => r.json())
    .then((d) => {
      if (d && d.result === 'success' && d.values && typeof d.values === 'object') {
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(d.values)) } catch { /* ignore */ }
        return d.values as Record<string, unknown>
      }
      return null
    })
    .catch(() => null)
  const got = await Promise.race([fresh, new Promise<undefined>((r) => setTimeout(r, timeout))])
  const values = got || cached
  if (values) {
    try { applyOverrides(values) } catch { /* never let a bad cell break the site */ }
  }
}
