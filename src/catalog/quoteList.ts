/**
 * The visitor's quote list, kept in this browser only (localStorage).
 * Nothing is sent anywhere until the visitor submits the quote form.
 */
import { useSyncExternalStore } from 'react'

export type QuoteItem = { sku: string; name: string; qty: number; colour?: string; branding?: string }

const KEY = 'ecs-quote-list'
const listeners = new Set<() => void>()
let cache: QuoteItem[] | null = null

function read(): QuoteItem[] {
  if (cache) return cache
  try { cache = JSON.parse(localStorage.getItem(KEY) || '[]') } catch { cache = [] }
  if (!Array.isArray(cache)) cache = []
  return cache
}
function write(items: QuoteItem[]) {
  cache = items
  try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* private mode: keep in memory */ }
  listeners.forEach((l) => l())
}
const EMPTY: QuoteItem[] = []

export const quoteList = {
  items: read,
  add(item: QuoteItem) {
    const items = read()
    const same = items.findIndex((i) => i.sku === item.sku && i.colour === item.colour && i.branding === item.branding)
    if (same >= 0) write(items.map((i, n) => (n === same ? { ...i, qty: item.qty } : i)))
    else write([...items, item])
  },
  setQty(index: number, qty: number) { write(read().map((i, n) => (n === index ? { ...i, qty: Math.max(1, qty || 1) } : i))) },
  remove(index: number) { write(read().filter((_, n) => n !== index)) },
  clear() { write([]) },
  /** One line per item, for the enquiry email / CRM. */
  summary(items = read()) {
    return items.map((i) => `${i.qty} × ${i.name} (${i.sku})${i.colour ? `, ${i.colour}` : ''}${i.branding ? `, ${i.branding}` : ''}`).join('\n')
  },
}

export function useQuoteList() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    read,
    () => EMPTY, // pre-rendering: empty list
  )
}
