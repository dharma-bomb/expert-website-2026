import { ArrowUpRight } from 'lucide-react'
import { solutions } from '../content/data'
import { FlyIn, SectionHead, SmartImage } from '../components/ui'
import { content as C, words } from '../content/content'


/** Our solutions — clean cards; each opens the products for that solution */
export function Solutions() {
  return (
    <section id="solutions" className="section overflow-x-clip bg-white" aria-labelledby="solutions-title">
      <div className="shell">
        <SectionHead id="solutions-title" eyebrow={C.solutions.eyebrow} title={C.solutions.title} highlight={words(C.solutions.highlight)}
          aside={C.solutions.intro} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {solutions.map((s, i) => (
            <FlyIn key={s.id} index={i + 3} distance={0.8} className="h-full">
              <a href={`/products/?solution=${s.id}`}
                className="mirror group flex h-full flex-col overflow-hidden rounded-3xl p-2">
                <SmartImage src={s.image} alt="" ratio="4/5" className="rounded-[1.25rem] bg-smoke" imgClassName="transition-transform duration-700 ease-premium group-hover:scale-105" />
                <div className="flex flex-1 flex-col px-4 pb-4 pt-5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-bold text-orange">{s.no}</span>
                    <ArrowUpRight className="size-5 text-mist transition-colors group-hover:text-orange" />
                  </div>
                  <h3 data-reveal className="mt-3 font-display text-xl font-extrabold tracking-tight">{s.title}</h3>
                  <p data-reveal className="mt-2 text-sm text-graphite">{s.summary}</p>
                </div>
              </a>
            </FlyIn>
          ))}
        </div>
      </div>
    </section>
  )
}
