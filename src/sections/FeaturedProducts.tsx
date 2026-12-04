import { ArrowRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { featuredProducts, moqLabel, priceLabel, productPath } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { FadeUp, SectionHead, SmartImage } from '../components/ui'
import { img } from '../content/content'

/**
 * "Order online": the products ticked "Show on landing page" in the admin panel,
 * each with its own headline. Hidden when nothing is ticked.
 */
export function FeaturedProducts() {
  const list = featuredProducts()
  const [added, setAdded] = useState<string | null>(null)
  if (!list.length) return null
  const add = (sku: string, name: string, moq: number | null) => {
    quoteList.add({ sku, name, qty: moq ?? 1 })
    setAdded(sku)
    setTimeout(() => setAdded((s) => (s === sku ? null : s)), 2500)
  }
  return (
    <section id="order-online" className="section overflow-x-clip" aria-labelledby="featured-title">
      <div className="shell">
        <SectionHead id="featured-title" eyebrow="Order online" title={'Ready to brand.\nReady to order.'} highlight={['order.']}
          aside={<>Pick a product, add it to your quote list and send it in one click. Prices exclude GST; every order is confirmed by quote.{' '}
            <a href="/products/" className="font-semibold text-ink underline decoration-orange underline-offset-4 hover:text-orange">See all products</a></>} />
        {/* Scattered gallery: tiles sit at slight angles and different sizes; on hover one comes forward and a frosted-glass panel shows the details. */}
        <div className="mt-14 columns-1 gap-7 sm:columns-2 lg:columns-3">
          {list.map((p, i) => {
            const rot = [-2.2, 1.6, -1, 2.4, -1.8, 1.1][i % 6]
            const ratio = ['4/5', '1/1', '5/6', '1/1', '4/5', '6/7'][i % 6]
            const drop = ['0px', '28px', '8px', '36px', '0px', '20px'][i % 6]
            return (
              <FadeUp key={p.sku} delay={(i % 3) * 0.1} className="mb-7 break-inside-avoid">
                <article className="group relative z-0 transition-[transform,z-index] duration-500 ease-premium hover:z-30 focus-within:z-30 [transform:translateY(var(--d))_rotate(var(--r))] hover:[transform:translateY(0)_rotate(0deg)_scale(1.04)] focus-within:[transform:translateY(0)_rotate(0deg)_scale(1.04)]"
                  style={{ ['--r' as string]: `${rot}deg`, ['--d' as string]: drop }}>
                  <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-smoke to-white shadow-[0_10px_30px_-18px_rgba(0,0,0,.35)] transition-shadow duration-500 group-hover:shadow-[0_30px_60px_-20px_rgba(0,0,0,.45)]">
                    <a href={productPath(p)} className="relative block" aria-label={p.name}>
                      {p.image
                        ? <SmartImage src={img(p.image)} alt={p.name} ratio={ratio} imgClassName="!object-contain p-[9%] mix-blend-multiply transition-transform duration-700 ease-premium group-hover:scale-[1.05]" />
                        : <div className="grid place-items-center text-xs text-graphite" style={{ aspectRatio: ratio }}>Photo coming soon</div>}
                      {p.tag && <span className="absolute left-4 top-4 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white">{p.tag}</span>}
                    </a>

                    {/* frosted-glass details panel */}
                    <div className="absolute inset-x-3 bottom-3 translate-y-[calc(100%+1rem)] rounded-2xl border border-white/70 bg-white/45 p-4 opacity-0 shadow-[0_8px_32px_rgba(0,0,0,.18),inset_0_1px_0_rgba(255,255,255,.9)] backdrop-blur-xl backdrop-saturate-150 transition-all duration-500 ease-premium group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:static [@media(hover:none)]:mx-3 [@media(hover:none)]:mb-3 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:bg-white [@media(hover:none)]:opacity-100 [@media(hover:none)]:backdrop-blur-none">
                      {p.featured_text && <p className="font-display text-[17px] font-bold leading-snug tracking-tight">{p.featured_text}</p>}
                      <h3 className={p.featured_text ? 'mt-1 text-sm font-semibold text-graphite' : 'font-display text-[17px] font-bold tracking-tight'}>
                        <a href={productPath(p)} className="hover:text-orange">{p.name}</a>
                      </h3>
                      <p className="mt-2 text-sm font-semibold">{priceLabel(p)} <span className="font-normal text-graphite">· {moqLabel(p)}</span></p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => add(p.sku, p.name, p.moq)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-orange px-4 text-[13px] font-semibold text-white hover:bg-ink">
                          <Plus className="size-4" /> {added === p.sku ? 'Added' : 'Add to quote'}
                        </button>
                        <a href={productPath(p)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ink/20 bg-white/60 px-4 text-[13px] font-semibold hover:border-ink">
                          View <ArrowRight className="size-4 text-orange" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              </FadeUp>
            )
          })}
        </div>
        {added && <p role="status" className="mt-6 text-sm">Added. <a href="/quote/" className="font-semibold text-orange underline">Review your quote list</a></p>}
      </div>
    </section>
  )
}
