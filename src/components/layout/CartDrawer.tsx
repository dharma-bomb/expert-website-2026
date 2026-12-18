import { useEffect } from 'react'
import { Minus, Plus, ShoppingBag, X } from 'lucide-react'
import { cart, useCart, useCartOpen } from '../../catalog/cart'
import { img } from '../../content/content'

export function CartDrawer() {
  const items = useCart()
  const open = useCartOpen()
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') cart.close() }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])
  if (!open) return null
  const pieces = items.reduce((n, i) => n + i.qty, 0)
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Your cart">
      <button type="button" aria-label="Close cart" className="absolute inset-0 bg-ink/40" onClick={() => cart.close()} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-xl font-extrabold">Your cart</h2>
          <button type="button" aria-label="Close" onClick={() => cart.close()} className="grid size-10 place-items-center rounded-full hover:bg-smoke"><X className="size-5" aria-hidden /></button>
        </div>
        {items.length === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center text-graphite">
            <div><ShoppingBag className="mx-auto size-10" aria-hidden /><p className="mt-3">Your cart is empty.</p></div>
          </div>
        ) : (
          <ul className="flex-1 divide-y divide-line overflow-y-auto px-6">
            {items.map((i) => (
              <li key={i.variant} className="flex gap-4 py-5">
                {i.image ? <img src={img(i.image)} alt={i.name} className="size-20 shrink-0 rounded-xl bg-smoke object-cover" /> : <div className="size-20 shrink-0 rounded-xl bg-smoke" />}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{i.name}</p>
                  <p className="text-xs text-graphite">{i.sku}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full bg-smoke">
                      <button type="button" aria-label="Fewer" onClick={() => cart.setQty(i.variant, i.qty - 1)} className="grid size-9 place-items-center rounded-full hover:bg-white"><Minus className="size-4" aria-hidden /></button>
                      <span className="w-10 text-center text-sm font-semibold" aria-live="polite">{i.qty}</span>
                      <button type="button" aria-label="More" onClick={() => cart.setQty(i.variant, i.qty + 1)} className="grid size-9 place-items-center rounded-full hover:bg-white"><Plus className="size-4" aria-hidden /></button>
                    </div>
                    <button type="button" onClick={() => cart.remove(i.variant)} className="text-sm text-graphite underline hover:text-ink">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 && (
          <div className="border-t border-line px-6 py-5">
            <p className="text-sm text-graphite">{pieces} piece{pieces === 1 ? '' : 's'}. Price and GST are shown at secure checkout.</p>
            <a href={cart.checkoutUrl(items)} className="mt-4 flex min-h-13 items-center justify-center rounded-full bg-orange-dark px-8 py-4 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white hover:bg-[#a83815]">Checkout</a>
            <button type="button" onClick={() => cart.close()} className="mt-3 w-full text-center text-sm text-graphite underline hover:text-ink">Continue shopping</button>
          </div>
        )}
      </aside>
    </div>
  )
}
