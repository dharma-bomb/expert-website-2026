import { ArrowRight } from 'lucide-react'
import { products } from '../content/data'
import { FadeUp, FlyIn, SectionHead, SmartImage } from '../components/ui'
import { useDetail } from '../components/layout/Detail'
import { content as C, words } from '../content/content'


/** What we do — simple product grid */
export function Products() {
  const { open } = useDetail()
  return (
    <section id="what-we-do" className="section overflow-x-clip bg-smoke" aria-labelledby="products-title">
      <div className="shell">
        <SectionHead id="products-title" eyebrow={C.products.eyebrow} title={C.products.title} highlight={words(C.products.highlight)}
          aside={C.products.intro} />
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <article key={p.key} className="group">
              <FlyIn index={i}>
                <SmartImage src={p.image} alt={p.name} ratio="4/5" className="rounded-2xl bg-white shadow-[0_18px_40px_-30px_rgba(0,0,0,0.35)]" imgClassName="transition-transform duration-700 ease-premium group-hover:scale-[1.04]" />
              </FlyIn>
              <FadeUp delay={0.35 + (i % 4) * 0.1}>
                <h3 className="mt-4 font-display text-lg font-bold tracking-tight">{p.name}</h3>
                <p className="mt-1 text-sm text-graphite">{p.description}</p>
                <button onClick={() => open(p.solution)} className="mt-2 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink hover:text-orange">
                  Explore <ArrowRight className="size-4 text-orange transition-transform group-hover:translate-x-1" />
                </button>
              </FadeUp>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
