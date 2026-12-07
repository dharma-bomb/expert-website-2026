import { useLayoutEffect, useRef } from 'react'
import { ClipboardCheck, LayoutGrid, Package, PhoneCall, Stamp, Truck } from 'lucide-react'
import { steps } from '../content/data'
import { FadeUp, Headline } from '../components/ui'
import { gsap, useReducedMotion } from '../lib/motion'
import { content as C, words } from '../content/content'


const icons = { phone: PhoneCall, clipboard: ClipboardCheck, grid: LayoutGrid, stamp: Stamp, box: Package, truck: Truck }
const W = 1200
const Y = 70
const xs = steps.map((_, i) => ((i + 0.5) / steps.length) * W)
// wavy road through every node: arcs alternate up / down
const road = (() => {
  let d = `M0 ${Y} L${xs[0]} ${Y}`
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i], b = xs[i + 1], dy = i % 2 === 0 ? -42 : 42
    d += ` C${a + (b - a) * 0.35} ${Y + dy} ${a + (b - a) * 0.65} ${Y + dy} ${b} ${Y}`
  }
  return d + ` L${W} ${Y}`
})()

/** "How we work" — the roadmap. The orange route draws once when it comes into view. */
export function HowWeWork() {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ctx = gsap.context(() => {
      if (reduced) { gsap.set('[data-clip]', { attr: { width: W } }); gsap.set('[data-v-line]', { scaleY: 1 }); return }
      gsap.set('[data-node]', { opacity: 0, scale: 0.6 })
      gsap.set('[data-step-text]', { opacity: 0, y: 12 })
      const tl = gsap.timeline({ scrollTrigger: { trigger: '[data-road]', start: 'top 75%', once: true } })
      tl.to('[data-clip]', { attr: { width: W }, duration: 2.6, ease: 'power1.inOut' }, 0)
      steps.forEach((_, i) => {
        const at = (i + 0.5) / steps.length * 2.6 - 0.15
        tl.to(`[data-node="${i}"]`, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, at)
        tl.to(`[data-step-text="${i}"]`, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, at + 0.1)
      })
      // mobile: vertical line draws as you scroll
      gsap.fromTo('[data-v-line]', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-v-list]', start: 'top 70%', end: 'bottom 70%', scrub: true } })
    }, el)
    return () => ctx.revert()
  }, [reduced])

  return (
    <section ref={ref} id="how-we-work" className="section bg-white" aria-labelledby="how-title">
      <div className="shell">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Headline id="how-title" text={C.process.title} highlight={words(C.process.highlight)} className="h-lg" />
          <FadeUp className="lg:max-w-sm"><p className="text-base leading-relaxed text-graphite">{C.process.intro}</p></FadeUp>
        </div>

        {/* desktop roadmap */}
        <div className="mirror mt-12 hidden rounded-[2rem] px-6 py-8 lg:block"><ol data-road className="relative grid grid-cols-6" aria-label="Our process">
          {steps.map((s, i) => {
            const Icon = icons[s.icon]
            const above = i % 2 === 0
            return (
              <li key={s.no} className="relative flex flex-col items-center text-center">
                <div data-step-text={i} className={`flex h-36 w-full max-w-[220px] flex-col items-center px-2 ${above ? 'justify-end pb-6' : 'invisible'}`}>
                  {above && <StepText title={s.title} text={s.text} />}
                </div>
                <div data-node={i} className={`relative z-10 grid size-[104px] place-items-center rounded-full border-2 bg-white/60 shadow-[0_12px_24px_-10px_rgba(17,17,18,.35),inset_0_2px_0_rgba(255,255,255,.9)] backdrop-blur-md ${i === steps.length - 1 ? 'border-orange' : 'border-ink'}`}>
                  <Icon className="size-8 text-ink" strokeWidth={1.6} aria-hidden />
                  <span className="absolute -right-1 -top-1 grid size-8 place-items-center rounded-full bg-orange-dark font-display text-xs font-bold text-white">{s.no}</span>
                </div>
                <div data-step-text={i} className={`flex h-36 w-full max-w-[220px] flex-col items-center px-2 pt-6 ${above ? 'invisible' : ''}`}>
                  {!above && <StepText title={s.title} text={s.text} />}
                </div>
              </li>
            )
          })}
          <svg aria-hidden viewBox={`0 0 ${W} 140`} preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-[calc(9rem+52px-70px)] h-[140px] w-full overflow-visible">
            <defs>
              <clipPath id="road-clip"><rect data-clip x="0" y="-40" width="0" height="220" /></clipPath>
            </defs>
            <path d={road} fill="none" stroke="#e6e6e9" strokeWidth="24" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={road} fill="none" stroke="#E85222" strokeWidth="3" strokeDasharray="14 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" clipPath="url(#road-clip)" />
          </svg>
        </ol></div>

        {/* mobile / tablet: vertical timeline */}
        <div data-v-list className="mirror relative mt-10 rounded-[2rem] p-6 pl-6 lg:hidden">
          <span aria-hidden className="absolute bottom-10 left-[55px] top-10 w-2.5 rounded-full bg-[#e6e6e9]" />
          <span aria-hidden data-v-line className="absolute bottom-10 left-[59px] top-10 w-0.5 origin-top" style={{ backgroundImage: 'repeating-linear-gradient(#E85222 0 10px, transparent 10px 18px)' }} />
        <ol className="relative space-y-8 pl-20" aria-label="Our process">
          {steps.map((s, i) => {
            const Icon = icons[s.icon]
            return (
              <li key={s.no} className="relative min-h-16">
                <div className={`absolute -left-20 top-0 grid size-16 place-items-center rounded-full border-2 bg-white ${i === steps.length - 1 ? 'border-orange' : 'border-ink'}`}>
                  <Icon className="size-6" strokeWidth={1.6} aria-hidden />
                  <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-orange-dark text-[10px] font-bold text-white">{s.no}</span>
                </div>
                <h3 data-reveal className="pt-1 font-display text-xl font-bold tracking-tight">{s.title}</h3>
                <p data-reveal className="mt-1 text-graphite">{s.text}</p>
              </li>
            )
          })}
        </ol>
        </div>
      </div>
    </section>
  )
}

function StepText({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h3 data-reveal className="font-display text-lg font-bold leading-tight tracking-tight">{title}</h3>
      <p data-reveal className="mt-2 text-sm leading-relaxed text-graphite">{text}</p>
    </>
  )
}
