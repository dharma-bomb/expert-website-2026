import { values } from '../content/data'
import { assets } from '../config/assets'
import { content as C, words } from '../content/content'
import { FadeUp, Headline } from '../components/ui'

/** Why Expert — sticky headline, simple list */
export function WhyExpert() {
  return (
    <section id="why" className="section bg-white" aria-labelledby="why-title">
      <div className="shell grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="eyebrow mb-6">{C.why.eyebrow}</p>
          <Headline id="why-title" text={C.why.title} highlight={words(C.why.highlight)} className="h-lg" />
          <p className="lead mt-8">{C.why.intro}</p>
        </div>
        <ol className="border-t border-line">
          {values.map((v) => (
            <FadeUp key={v.no}>
              <li className="grid gap-4 border-b border-line py-9 sm:grid-cols-[72px_1fr]">
                <img src={assets.icons[v.icon]} alt="" className="size-12" loading="lazy" />
                <div>
                  <p className="font-display text-xs font-bold text-orange">{v.no}</p>
                  <h3 className="mt-1 font-display text-2xl font-extrabold tracking-tight">{v.title}</h3>
                  <p className="mt-2 max-w-lg text-graphite">{v.text}</p>
                </div>
              </li>
            </FadeUp>
          ))}
        </ol>
      </div>
    </section>
  )
}
