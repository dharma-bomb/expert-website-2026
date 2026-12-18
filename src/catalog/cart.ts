/**
 * The visitor's cart for products sold on Shopify ("Buy now" products), kept in this browser only.
 * Checkout opens Shopify's secure payment page with the cart's items.
 */
import { useSyncExternalStore } from 'react'

export const SHOPIFY_STORE = 'qkz3hy-ai.myshopify.com'

export type CartItem = { variant: string; sku: string; name: string; qty: number; image?: string | null }

const KEY = 'ecs-cart'
const listeners = new Set<() => void>()
let cache: CartItem[] | null = null
let drawerOpen = false

function read(): CartItem[] {
  if (cache) return cache
  try { cache = JSON.parse(localStorage.getItem(KEY) || '[]') } catch { cache = [] }
  if (!Array.isArray(cache)) cache = []
  return cache
}
function write(items: CartItem[]) {
  cache = items
  try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* private mode: keep in memory */ }
  listeners.forEach((l) => l())
}
function setOpen(v: boolean) { drawerOpen = v; listeners.forEach((l) => l()) }
const EMPTY: CartItem[] = []

export const cart = {
  items: read,
  add(item: CartItem) {
    const items = read()
    const i = items.findIndex((x) => x.variant === item.variant)
    write(i >= 0 ? items.map((x, n) => (n === i ? { ...x, qty: x.qty + item.qty } : x)) : [...items, item])
    setOpen(true)
  },
  setQty(variant: string, qty: number) { write(read().map((x) => (x.variant === variant ? { ...x, qty: Math.max(1, Math.round(qty) || 1) } : x))) },
  remove(variant: string) { write(read().filter((x) => x.variant !== variant)) },
  clear() { write([]) },
  open() { setOpen(true) },
  close() { setOpen(false) },
  checkoutUrl(items = read()) { return `https://${SHOPIFY_STORE}/cart/${items.map((i) => `${i.variant}:${i.qty}`).join(',')}` },
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
export function useCart() { return useSyncExternalStore(subscribe, read, () => EMPTY) }
export function useCartOpen() { return useSyncExternalStore(subscribe, () => drawerOpen, () => false) }
