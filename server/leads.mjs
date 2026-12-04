// Quote requests from the website and from AI assistants.
// 1. Always saved first to a local file (QUOTES_FILE, on Render: /var/data/quotes.jsonl).
// 2. Then sent to Zoho CRM as a Lead, if the Zoho keys are set.
// 3. Also copied to the Google Sheet (ENQUIRY_SHEET_URL, else the site's Apps Script address), so it shows in the admin Leads page.
// If Zoho or the sheet fails, the record is kept and the error is logged; the visitor still sees success.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { ROOT } from './catalog.mjs'
import { sheetBaseUrl } from './sheetCatalog.mjs'

const QUOTES_FILE = process.env.QUOTES_FILE || (fs.existsSync('/var/data') ? '/var/data/quotes.jsonl' : path.join(ROOT, 'data', 'quotes.jsonl'))
const LIMITS = { name: 100, company: 150, email: 150, phone: 20, occasion: 100, city: 100, notes: 2000, need_by: 10 }

const clean = (v, max) => (v == null ? '' : String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max))

/** Validates and normalises a quote. Returns { quote } or { error }. */
export function validateQuote(input, channel) {
  const q = {}
  for (const [k, max] of Object.entries(LIMITS)) q[k] = clean(input[k], max)
  q.quantity = input.quantity === '' || input.quantity == null ? null : Math.round(Number(input.quantity))
  q.budget_per_unit_inr = input.budget_per_unit_inr === '' || input.budget_per_unit_inr == null ? null : Number(input.budget_per_unit_inr)
  q.items = Array.isArray(input.items) ? input.items.slice(0, 50).map((i) => ({
    sku: clean(i?.sku, 40), name: clean(i?.name, 150), qty: Number(i?.qty ?? i?.quantity) || null,
    colour: clean(i?.colour, 50), branding: clean(i?.branding, 80),
  })) : []
  const missing = ['name', 'company', 'email', 'phone'].filter((k) => !q[k])
  if (missing.length) return { error: `Missing required field(s): ${missing.join(', ')}` }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.email)) return { error: 'Email address looks invalid' }
  if (q.phone.replace(/\D/g, '').length < 8) return { error: 'Phone number looks invalid' }
  if (q.quantity != null && !(q.quantity > 0)) return { error: 'Quantity must be a positive number' }
  if (q.budget_per_unit_inr != null && !(q.budget_per_unit_inr >= 0)) return { error: 'Budget must be a number' }
  if (q.need_by && !/^\d{4}-\d{2}-\d{2}$/.test(q.need_by)) return { error: 'need_by must be YYYY-MM-DD' }
  q.channel = channel
  return { quote: q }
}

function description(q) {
  const lines = [
    `Channel: ${q.channel}`,
    q.occasion && `Occasion: ${q.occasion}`,
    q.quantity != null && `Quantity: ${q.quantity}`,
    q.budget_per_unit_inr != null && `Budget per unit: ₹${q.budget_per_unit_inr}`,
    q.need_by && `Needed by: ${q.need_by}`,
    q.items.length && `Items:\n${q.items.map((i) => `- ${i.qty ?? '?'} × ${i.name || i.sku}${i.sku ? ` (${i.sku})` : ''}${i.colour ? `, ${i.colour}` : ''}${i.branding ? `, ${i.branding}` : ''}`).join('\n')}`,
    q.notes && `Notes: ${q.notes}`,
  ]
  return lines.filter(Boolean).join('\n')
}

// ---------- Zoho CRM (India data centre) ----------
let token = { value: null, expires: 0 }
async function zohoToken() {
  if (token.value && Date.now() < token.expires) return token.value
  const body = new URLSearchParams({
    grant_type: 'refresh_token', refresh_token: process.env.ZOHO_REFRESH_TOKEN,
    client_id: process.env.ZOHO_CLIENT_ID, client_secret: process.env.ZOHO_CLIENT_SECRET,
  })
  const r = await fetch('https://accounts.zoho.in/oauth/v2/token', { method: 'POST', body })
  const j = await r.json()
  if (!j.access_token) throw new Error(`token: ${JSON.stringify(j).slice(0, 200)}`)
  token = { value: j.access_token, expires: Date.now() + ((j.expires_in || 3600) - 120) * 1000 }
  return token.value
}
const zohoReady = () => Boolean(process.env.ZOHO_CLIENT_ID && process.env.ZOHO_CLIENT_SECRET && process.env.ZOHO_REFRESH_TOKEN)

async function toZoho(q) {
  const [first, ...rest] = q.name.split(/\s+/)
  const lead = {
    Last_Name: rest.length ? rest.join(' ') : first, First_Name: rest.length ? first : undefined,
    Company: q.company, Email: q.email, Phone: q.phone, City: q.city || undefined,
    Lead_Source: 'Website', Description: description(q),
  }
  const r = await fetch('https://www.zohoapis.in/crm/v7/Leads', {
    method: 'POST',
    headers: { Authorization: `Zoho-oauthtoken ${await zohoToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data: [lead], trigger: ['workflow'] }),
    signal: AbortSignal.timeout(15000),
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j?.data?.[0]?.status !== 'success') throw new Error(`HTTP ${r.status} ${JSON.stringify(j).slice(0, 300)}`)
  return j.data[0].details?.id
}

async function toSheet(q) {
  const url = sheetBaseUrl()
  const body = new URLSearchParams({
    Name: q.name, 'Company Name': q.company, Email: q.email, Phone: q.phone,
    'Requirement / Message': description(q), Source: q.channel, Reference: q.ref,
  })
  const r = await fetch(url, { method: 'POST', body, redirect: 'follow', signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  console.log(`[quote ${q.ref}] copied to the Google Sheet`)
}

/** Saves the quote, then pushes it on. Returns the reference number. */
export async function submitQuote(q) {
  q.ref = 'Q' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomBytes(3).toString('hex').toUpperCase()
  q.received_at = new Date().toISOString()
  fs.mkdirSync(path.dirname(QUOTES_FILE), { recursive: true })
  fs.appendFileSync(QUOTES_FILE, JSON.stringify(q) + '\n') // saved before anything else can fail

  if (zohoReady()) {
    toZoho(q).then((id) => console.log(`[quote ${q.ref}] Zoho lead ${id}`))
      .catch((e) => console.error(`[quote ${q.ref}] Zoho failed (record kept in ${QUOTES_FILE}): ${e.message}`))
  } else {
    console.log(`[quote ${q.ref}] saved to ${QUOTES_FILE} (Zoho keys not set)`)
  }
  if (sheetBaseUrl()) {
    toSheet(q).catch((e) => console.error(`[quote ${q.ref}] Sheet failed: ${e.message}`))
  }
  return q.ref
}
