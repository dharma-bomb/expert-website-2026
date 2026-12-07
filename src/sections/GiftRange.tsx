import { ArrowUpRight } from 'lucide-react'
import { giftRange as G } from '../content/giftRange'
import { words } from '../content/content'
import { FadeUp, Headline } from '../components/ui'

/** Plain, crawlable text about what we supply, so people searching for these products can find us. */
export function GiftRange() {
  return (
    <section id="gift-range" className="section bg-white" aria-labelledby="gift-range-title">
      <div className="shell">
        <div className="max-w-3xl">
          <p className="eyebrow mb-5">{G.eyebrow}</p>
          <Headline id="gift-range-title" text={G.title} highlight={words(G.highlight)} className="h-lg" />
          <FadeUp><p className="mt-5 text-base leading-relaxed text-graphite">{G.intro}</p></FadeUp>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {G.categories.map((c) => (
            <a key={c.title} href={c.category ? `/products/?category=${c.category}` : '/#contact'} className="mirror group flex flex-col rounded-3xl p-6">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-extrabold leading-snug tracking-tight">{c.title}</h3>
                <ArrowUpRight className="mt-1 size-5 shrink-0 text-mist transition-colors group-hover:text-orange" aria-hidden />
              </div>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {c.items.map((i) => <li key={i} className="rounded-full border border-line bg-white/60 px-2.5 py-1 text-xs text-graphite">{i}</li>)}
              </ul>
            </a>
          ))}
        </div>

        <div className="mirror mt-4 rounded-3xl p-6 sm:p-8">
          <h3 className="font-display text-xl font-extrabold tracking-tight">{G.servicesTitle}</h3>
          <ul className="mt-4 grid gap-x-8 gap-y-2.5 text-sm text-ink sm:grid-cols-2 lg:grid-cols-3">
            {G.services.map((s) => <li key={s} className="flex items-center gap-2.5"><span className="size-1.5 shrink-0 rounded-full bg-[#e85222]" />{s}</li>)}
          </ul>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-graphite">{G.outro}</p>
          <a href="/quote/" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-orange px-6 font-semibold text-white hover:bg-ink">Request a quote</a>
        </div>
      </div>
    </section>
  )
}
