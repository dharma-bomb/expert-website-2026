import { FadeUp, Headline } from '../components/ui'
import { content as C, words } from '../content/content'


/** Brand philosophy — calm, lots of white space */
export function About() {
  return (
    <section id="about" className="section bg-white" aria-labelledby="about-title">
      <div className="shell">
        <p className="eyebrow mb-6">{C.about.eyebrow}</p>
        <Headline id="about-title" text={C.about.title} highlight={words(C.about.highlight)} className="h-lg" />
        <div className="mirror mt-10 grid gap-10 rounded-3xl p-8 sm:p-12 md:grid-cols-[1fr_1.4fr]">
          <FadeUp>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-graphite whitespace-pre-line">{C.about.left}</p>
          </FadeUp>
          <FadeUp delay={0.1}>
            <p className="whitespace-pre-line text-xl leading-relaxed text-ink sm:text-2xl">{C.about.body}</p>
          </FadeUp>
        </div>
      </div>
    </section>
  )
}
