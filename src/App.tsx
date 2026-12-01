import { useEffect } from 'react'
import { SmoothScroll, ScrollTrigger, gsap } from './lib/motion'
import { DetailProvider } from './components/layout/Detail'
import { Navbar } from './components/layout/Navbar'
import { Footer } from './components/layout/Footer'
import { Cursor } from './components/layout/Cursor'
import { Opening } from './sections/Opening'
import { About } from './sections/About'
import { Products } from './sections/Products'
import { Solutions } from './sections/Solutions'
import { HowWeWork } from './sections/HowWeWork'
import { Customization } from './sections/Customization'
import { Industries } from './sections/Industries'
import { Clients } from './sections/Clients'
import { WhyExpert } from './sections/WhyExpert'
import { Contact } from './sections/Contact'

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
    <SmoothScroll>
      <DetailProvider>
        <Navbar />
        <main id="main">
          <Opening />
          <About />
          <Products />
          <Solutions />
          <HowWeWork />
          <Customization />
          <Industries />
          <Clients />
          <WhyExpert />
          <Contact />
        </main>
        <Footer />
        <Cursor />
      </DetailProvider>
    </SmoothScroll>
  )
}
