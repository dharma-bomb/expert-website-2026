import { ArrowRight, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { featuredProducts, moqLabel, priceLabel, productPath } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { FadeUp, SectionHead } from '../components/ui'
import { img } from '../content/content'

/**
 * "Order online": the products ticked "Show on landing page" in the admin panel.
 * A glass coverflow: the chosen product sits in the centre, the others tilt away on both sides.
 * The backdrop is the chosen photo, blurred. Click a side card, use the arrows, swipe or press ← →.
 */
export function FeaturedProducts() {
  const list = featuredProducts()
  const [active, setActive] = useState(() => Math.floor((featuredProducts().length - 1) / 2))
  const [added, setAdded] = useState<string | null>(null)
  const startX = useRef<number | null>(null)
  if (!list.length) return null
  const n = list.length
  const go = (i: number) => setActive(Math.max(0, Math.min(n - 1, i)))
  const cur = list[Math.min(active, n - 1)]
  const add = (sku: string, name: string, moq: number | null) => {
    quoteList.add({ sku, name, qty: moq ?? 1 })
    setAdded(sku)
    setTimeout(() => setAdded((s) => (s === sku ? null : s)), 2500)
  }
  const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(active + 1); if (e.key === 'ArrowLeft') go(active - 1) }
  const down = (e: PointerEvent) => { startX.current = e.clientX }
  const up = (e: PointerEvent) => {
    if (startX.current == null) return
    const dx = e.clientX - startX.current; startX.current = null
    if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1))
  }

  return (
    <section id="order-online" className="section overflow-x-clip" aria-labelledby="featured-title">
      <div className="shell">
        <SectionHead id="featured-title" eyebrow="Order online" title={'Ready to brand.\nReady to order.'} highlight={['order.']}
          aside={<>Pick a product, add it to your quote list and send it in one click. Prices exclude GST; every order is confirmed by quote.{' '}
            <a href="/products/" className="font-semibold text-ink underline decoration-orange underline-offset-4 hover:text-orange">See all products</a></>} />

        <FadeUp>
          <div className="relative mt-12 overflow-hidden rounded-[2.5rem] bg-ink" onKeyDown={onKey} role="region" aria-roledescription="carousel" aria-label="Featured products">
            {/* backdrop: the chosen photo, blurred, with a dark veil so the glass reads */}
            {list.map((p, i) => p.image && (
              <img key={p.sku} src={img(p.image)} alt="" aria-hidden loading="lazy" decoding="async"
                className={`pointer-events-none absolute inset-0 size-full scale-125 object-cover blur-3xl saturate-150 transition-opacity duration-700 ${i === active ? 'opacity-90' : 'opacity-0'}`} />
            ))}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/25 to-black/55" />

            {/* stage */}
            <div className="relative mx-auto h-[500px] max-w-6xl touch-pan-y select-none [perspective:1400px] sm:h-[560px]" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { startX.current = null }}>
              {list.map((p, i) => {
                const d = i - active
                const abs = Math.abs(d)
                const on = d === 0
                return (
                  <article key={p.sku} aria-roledescription="slide" aria-label={`${i + 1} of ${n}: ${p.name}`} aria-hidden={abs > 2 ? true : undefined}
                    onClick={() => !on && go(i)}
                    className={`absolute left-1/2 top-1/2 w-[236px] sm:w-[290px] ${on ? 'cursor-default' : 'cursor-pointer'} transition-[transform,opacity,filter] duration-700 ease-premium [transform-style:preserve-3d]`}
                    style={{
                      transform: `translate(-50%,-50%) translateX(${d * 70}%) translateZ(${on ? 60 : -abs * 80}px) rotateY(${d * -22}deg) scale(${on ? 1 : 1 - Math.min(abs, 3) * 0.08})`,
                      opacity: abs > 2 ? 0 : on ? 1 : 1 - abs * 0.28, zIndex: 10 - abs, pointerEvents: abs > 2 ? 'none' : 'auto',
                      filter: on ? 'none' : `saturate(.9)`,
                    }}>
                    <div className={`overflow-hidden rounded-[1.6rem] border border-white/45 bg-white/20 p-2 backdrop-blur-xl backdrop-saturate-150 ${on ? 'shadow-[0_40px_80px_-20px_rgba(0,0,0,.65),inset_0_1px_0_rgba(255,255,255,.7)]' : 'shadow-[0_20px_40px_-20px_rgba(0,0,0,.5),inset_0_1px_0_rgba(255,255,255,.5)]'}`}>
                      <a href={productPath(p)} tabIndex={on ? 0 : -1} aria-label={p.name} onClick={(e) => { if (!on) e.preventDefault() }}
                        className="relative block aspect-[4/5] overflow-hidden rounded-[1.15rem] bg-gradient-to-br from-white to-smoke">
                        {p.image
                          ? <img src={img(p.image)} alt={p.name} loading="lazy" decoding="async" draggable={false} className="size-full object-contain p-[8%] mix-blend-multiply" />
                          : <span className="grid size-full place-items-center text-xs text-graphite">Photo coming soon</span>}
                        {p.tag && <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur">{p.tag}</span>}
                      </a>
                      {/* glass caption */}
                      <div className="px-3 pb-3 pt-3.5 text-center text-white">
                        <p className="font-display text-[17px] font-bold leading-snug tracking-tight [text-wrap:balance]">{p.featured_text || p.name}</p>
                        {p.featured_text && <p className="mt-0.5 text-sm text-white/75">{p.name}</p>}
                        <p className={`mt-2 text-[13px] text-white/85 transition-opacity duration-500 ${on ? 'opacity-100' : 'opacity-0'}`}>{priceLabel(p)} · {moqLabel(p)}</p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {/* glass control bar, like a player: previous · actions for the chosen product · next */}
            <div className="relative mx-auto -mt-2 mb-7 flex w-[min(92%,44rem)] items-center gap-2 rounded-full border border-white/45 bg-white/15 px-2.5 py-2 shadow-[0_18px_40px_-20px_rgba(0,0,0,.6),inset_0_1px_0_rgba(255,255,255,.6)] backdrop-blur-xl sm:gap-3 sm:px-3">
              <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous product"
                className="grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/20 disabled:opacity-30"><ChevronLeft className="size-5" /></button>
              <div className="flex min-w-0 flex-1 items-center justify-center gap-2 sm:gap-3">
                <button type="button" onClick={() => add(cur.sku, cur.name, cur.moq)}
                  className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-orange px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-white hover:text-ink sm:px-5">
                  <Plus className="size-4" /> {added === cur.sku ? 'Added' : 'Add to quote'}
                </button>
                <a href={productPath(cur)} className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/60 px-3.5 text-[13px] font-semibold text-white transition-colors hover:bg-white hover:text-ink sm:px-5">
                  View <ArrowRight className="size-4" />
                </a>
              </div>
              <div className="hidden items-center gap-1.5 sm:flex" role="tablist" aria-label="Choose product">
                {list.map((p, i) => <button key={p.sku} type="button" role="tab" aria-selected={i === active} aria-label={p.name} onClick={() => go(i)}
                  className={`h-2 rounded-full transition-all ${i === active ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/70'}`} />)}
              </div>
              <button type="button" onClick={() => go(active + 1)} disabled={active === n - 1} aria-label="Next product"
                className="grid size-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/20 disabled:opacity-30"><ChevronRight className="size-5" /></button>
            </div>
          </div>
        </FadeUp>
        <p role="status" className="mt-5 min-h-6 text-sm">{added && <>Added. <a href="/quote/" className="font-semibold text-orange underline">Review your quote list</a></>}</p>
      </div>
    </section>
  )
}
