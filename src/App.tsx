import { useEffect } from 'react'
import { ScrollTrigger, gsap } from './lib/motion'
import { Shell } from './components/layout/Shell'
import { Opening } from './sections/Opening'
import { About } from './sections/About'
import { FeaturedProducts } from './sections/FeaturedProducts'
import { Products } from './sections/Products'
import { GiftRange } from './sections/GiftRange'
import { Solutions } from './sections/Solutions'
import { HowWeWork } from './sections/HowWeWork'
import { Customization } from './sections/Customization'
import { Industries } from './sections/Industries'
import { Clients } from './sections/Clients'
import { WhyExpert } from './sections/WhyExpert'
import { Workspace } from './sections/Workspace'
import { Contact } from './sections/Contact'
import { AskAi } from './sections/AskAi'

export default function App() {
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    window.addEventListener('load', refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])
  // text animations: eyebrows slide in, lead paragraphs and [data-reveal] text rise softly
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('main section:not(#home) .eyebrow').forEach((el) => {
        gsap.fromTo(el, { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      })
      gsap.utils.toArray<HTMLElement>('main section:not(#home) .lead, main section:not(#home) [data-reveal]').forEach((el) => {
        gsap.fromTo(el, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'power3.out', delay: 0.15, scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      })
    })
    return () => ctx.revert()
  }, [])

  return (
    <Shell>
          <Opening />
          <FeaturedProducts />
          <About />
          <Products />
          <Solutions />
          <GiftRange />
          <HowWeWork />
          <Customization />
          <Industries />
          <Clients />
          <WhyExpert />
          <Workspace />
          <AskAi />
          <Contact />
    </Shell>
  )
}
