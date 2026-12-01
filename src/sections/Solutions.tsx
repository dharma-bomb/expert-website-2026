import { ArrowUpRight } from 'lucide-react'
import { solutions } from '../content/data'
import { FlyIn, SectionHead, SmartImage } from '../components/ui'
import { useDetail } from '../components/layout/Detail'
import { content as C, words } from '../content/content'


/** Our solutions — clean cards; each opens a detail panel */
export function Solutions() {
  const { open } = useDetail()
  return (
    <section id="solutions" className="section overflow-x-clip bg-white" aria-labelledby="solutions-title">
      <div className="shell">
        <SectionHead id="solutions-title" eyebrow={C.solutions.eyebrow} title={C.solutions.title} highlight={words(C.solutions.highlight)}
          aside={C.solutions.intro} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {solutions.map((s, i) => (
            <FlyIn key={s.id} index={i + 3} distance={0.8} className="h-full">
              <a href={`#solution-${s.id}`} onClick={(e) => { e.preventDefault(); open(s.id) }}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition-shadow duration-500 hover:shadow-[0_24px_60px_-30px_rgba(17,17,18,0.35)]">
                <SmartImage src={s.image} alt="" ratio="4/5" className="bg-smoke" imgClassName="transition-transform duration-700 ease-premium group-hover:scale-105" />
                <div className="flex flex-1 flex-col p-6">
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
