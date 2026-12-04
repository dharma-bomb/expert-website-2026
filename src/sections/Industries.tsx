import { industries } from '../content/data'
import { FadeUp, SectionHead, SmartImage } from '../components/ui'
import { content as C, words } from '../content/content'


/** Industries — simple grid, gentle image zoom + orange tint on hover */
export function Industries() {
  return (
    <section id="industries" className="section bg-smoke" aria-labelledby="ind-title">
      <div className="shell">
        <SectionHead id="ind-title" eyebrow={C.industries.eyebrow} title={C.industries.title} highlight={words(C.industries.highlight)}
          aside={C.industries.intro} />
        <div className="mt-10 grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {industries.map((ind, i) => (
            <FadeUp key={ind.key} delay={(i % 4) * 0.05}>
              <article className="mirror group rounded-3xl p-2" tabIndex={0}>
                <div className="relative overflow-hidden rounded-[1.25rem] bg-white">
                  <SmartImage src={ind.image} alt={ind.name} ratio="16/10" imgClassName="transition-transform duration-[1.2s] ease-premium group-hover:scale-105 group-focus:scale-105" />
                  <div className="absolute inset-0 bg-orange/0 transition-colors duration-500 group-hover:bg-orange/10" />
                </div>
                <div className="px-2 pb-2"><h3 data-reveal className="mt-4 font-display text-lg font-bold tracking-tight">{ind.name}</h3>
                <p className="mt-1 text-sm leading-relaxed text-graphite">{ind.line}</p></div>
              </article>
            </FadeUp>
          ))}
        </div>
      </div>
    </section>
  )
}
