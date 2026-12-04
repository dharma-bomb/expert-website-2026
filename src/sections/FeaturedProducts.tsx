import { ArrowRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { featuredProducts, moqLabel, priceLabel, productPath } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { FadeUp, FlyIn, SectionHead, SmartImage } from '../components/ui'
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
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p, i) => (
            <article key={p.sku} className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white">
              <FlyIn index={i}>
                <a href={productPath(p)} className="relative block" aria-label={p.name}>
                  {p.image
                    ? <SmartImage src={img(p.image)} alt="" ratio="4/3" className="bg-smoke" imgClassName="transition-transform duration-700 ease-premium group-hover:scale-[1.04]" />
                    : <div className="grid aspect-[4/3] place-items-center bg-smoke text-xs text-graphite">Photo coming soon</div>}
                  {p.tag && <span className="absolute left-4 top-4 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white">{p.tag}</span>}
                </a>
              </FlyIn>
              <FadeUp delay={0.25 + (i % 3) * 0.1} className="flex flex-1 flex-col p-6">
                {p.featured_text && <p className="font-display text-xl font-bold leading-snug tracking-tight">{p.featured_text}</p>}
                <h3 className={p.featured_text ? 'mt-2 text-sm font-semibold text-graphite' : 'font-display text-xl font-bold tracking-tight'}>
                  <a href={productPath(p)} className="hover:text-orange">{p.name}</a>
                </h3>
                <p className="mt-4 text-sm font-semibold">{priceLabel(p)}</p>
                <p className="text-xs text-graphite">{moqLabel(p)}</p>
                <div className="mt-auto flex flex-wrap gap-3 pt-6">
                  <button type="button" onClick={() => add(p.sku, p.name, p.moq)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-orange px-5 text-sm font-semibold text-white hover:bg-ink">
                    <Plus className="size-4" /> {added === p.sku ? 'Added to quote' : 'Add to quote'}
                  </button>
                  <a href={productPath(p)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-sm font-semibold hover:border-ink">
                    View <ArrowRight className="size-4 text-orange transition-transform group-hover:translate-x-1" />
                  </a>
                </div>
              </FadeUp>
            </article>
          ))}
        </div>
        {added && <p role="status" className="mt-6 text-sm">Added. <a href="/quote/" className="font-semibold text-orange underline">Review your quote list</a></p>}
      </div>
    </section>
  )
}
