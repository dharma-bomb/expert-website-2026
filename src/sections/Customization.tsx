import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { methods } from '../content/data'
import { FadeUp, Headline, SmartImage } from '../components/ui'
import { gsap, ScrollTrigger, useIsCompact, useReducedMotion } from '../lib/motion'
import { content as C, words } from '../content/content'


/** Simple drag-to-compare version (used when the visitor prefers reduced motion) */
function CustomizationClassic() {
  const [idx, setIdx] = useState(0)
  const [split, setSplit] = useState(55)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef(false)
  const reduced = useReducedMotion()
  const m = methods[idx]
  const img = { blank: m.blank, branded: m.branded }

  const sweep = (to = 55) => {
    if (reduced) return setSplit(to)
    const o = { v: 0 }
    gsap.to(o, { v: to, duration: 1.1, ease: 'power3.inOut', onUpdate: () => setSplit(o.v) })
  }
  useEffect(() => {
    const st = ScrollTrigger.create({ trigger: stage.current, start: 'top 70%', once: true, onEnter: () => { setSplit(0); sweep(55) } })
    return () => st.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const choose = (i: number) => { setIdx(i); setSplit(0); requestAnimationFrame(() => sweep(55)) }
  const fromPointer = (x: number) => {
    const r = stage.current?.getBoundingClientRect()
    if (r) setSplit(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)))
  }

  return (
    <section id="customization" className="section bg-white" aria-labelledby="custom-title">
      <div className="shell">
        <p className="eyebrow mb-6">{C.branding.eyebrow}</p>
        <Headline id="custom-title" text={C.branding.title} highlight={words(C.branding.highlight)} className="h-lg" />
        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] lg:gap-14">
          <div data-reveal role="tablist" aria-label="Branding methods" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
            {methods.map((x, i) => (
              <button key={x.key} role="tab" id={`tab-${x.key}`} aria-selected={i === idx} aria-controls="method-panel" onClick={() => choose(i)}
                onKeyDown={(e) => {
                  const n = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (idx + 1) % methods.length : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (idx - 1 + methods.length) % methods.length : -1
                  if (n >= 0) { e.preventDefault(); choose(n); document.getElementById(`tab-${methods[n].key}`)?.focus() }
                }}
                className={`group shrink-0 rounded-full border px-5 py-3 text-left transition-colors lg:rounded-none lg:border-0 lg:border-b lg:border-line lg:px-0 lg:py-5 ${i === idx ? 'border-orange bg-peach lg:bg-transparent' : 'border-line'}`}>
                <span className="flex items-baseline gap-4">
                  <span className={`hidden font-display text-xs font-bold lg:inline ${i === idx ? 'text-orange' : 'text-mist'}`}>0{i + 1}</span>
                  <span className={`whitespace-nowrap font-display text-sm font-bold tracking-tight lg:text-2xl ${i === idx ? 'text-ink' : 'text-mist group-hover:text-ink'}`}>{x.name}</span>
                </span>
                <span className={`ml-8 hidden overflow-hidden text-sm text-graphite transition-all duration-500 lg:block ${i === idx ? 'mt-2 max-h-20 opacity-100' : 'max-h-0 opacity-0'}`}>{x.description}</span>
              </button>
            ))}
          </div>
          <FadeUp>
            <div id="method-panel" role="tabpanel" aria-labelledby={`tab-${m.key}`}>
              <div ref={stage} data-cursor className="relative mx-auto aspect-[4/5] w-full max-w-[520px] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-3xl bg-smoke"
                onPointerDown={(e) => { drag.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); fromPointer(e.clientX) }}
                onPointerMove={(e) => drag.current && fromPointer(e.clientX)}
                onPointerUp={() => { drag.current = false }}>
                <SmartImage key={img.blank} src={img.blank} alt={`${m.name}: blank product`} className="!absolute inset-0" draggable={false} />
                <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                  <SmartImage key={img.branded} src={img.branded} alt={`${m.name}: branded product`} className="!absolute inset-0" draggable={false} />
                </div>
                <div className="pointer-events-none absolute inset-y-0" style={{ left: `${split}%` }}>
                  <div className="absolute inset-y-0 -ml-px w-0.5 bg-white" />
                  <div className="absolute top-1/2 -ml-6 -mt-6 grid size-12 place-items-center rounded-full bg-white text-ink shadow-lg"><MoveHorizontal className="size-5" /></div>
                </div>
                <span className="absolute left-4 top-4 rounded-full bg-orange-dark px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white">Branded</span>
                <span className="absolute right-4 top-4 rounded-full bg-ink px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white">Blank</span>
              </div>
              <label className="sr-only" htmlFor="compare-range">Compare blank and branded</label>
              <input id="compare-range" type="range" min={0} max={100} value={Math.round(split)} onChange={(e) => setSplit(+e.target.value)} className="sr-only focus:not-sr-only focus:mt-4 focus:w-full" />
              <div className="mx-auto mt-6 flex max-w-[520px] flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                <h3 className="font-display text-2xl font-extrabold tracking-tight">{m.name}</h3>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-orange">Best for · {m.bestFor}</p>
              </div>
              <p className="mt-2 text-graphite lg:hidden">{m.description}</p>
              <p className="mt-4 text-xs text-mist">Drag across the image to compare.</p>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  )
}

/* ====================================================================================================
 * Scroll-driven version: the section pins, and scrolling first reveals the branding (blank → branded),
 * then steps through the six branding types. Each type has its own reveal and its own camera move.
 * ==================================================================================================== */
type View = { rx: number; ry: number; rz: number; s: number; y: number }
type Style = { reveal: 'wipe' | 'iris' | 'peel' | 'scan' | 'blinds' | 'dissolve'; from: View; to: View; origin: string }
const V = (rx = 0, ry = 0, rz = 0, s = 1, y = 0): View => ({ rx, ry, rz, s, y })
const STYLES: Style[] = [
  { reveal: 'wipe', from: V(0, -22, 0, 0.88), to: V(0, 0, 0, 1.02), origin: '50% 50%' },          // screen printing: squeegee sweep, swings in from the side
  { reveal: 'iris', from: V(0, 0, 0, 1), to: V(0, 0, 0, 1.55), origin: '50% 42%' },              // embroidery: stitched circle grows while we zoom in on the logo
  { reveal: 'peel', from: V(16, 0, -4, 0.9), to: V(0, 0, 0, 1), origin: '50% 60%' },              // DTF: film peels diagonally, tilts up flat
  { reveal: 'scan', from: V(0, 24, 0, 0.9), to: V(0, -8, 0, 1.05), origin: '50% 50%' },           // UV: light bar scans down, product turns
  { reveal: 'blinds', from: V(0, 0, 0, 1.4), to: V(0, 0, 0, 1), origin: '50% 42%' },              // laser: engraved in lines while pulling back
  { reveal: 'dissolve', from: V(0, 0, 8, 0.82, 40), to: V(0, 0, 0, 1.05, 0), origin: '50% 50%' }, // sublimation: soaks in, spins level
]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function CustomizationScroll() {
  const root = useRef<HTMLElement>(null)
  const slides = useRef<(HTMLDivElement | null)[]>([])
  const brandedBox = useRef<(HTMLDivElement | null)[]>([])
  const fx = useRef<(HTMLDivElement | null)[]>([])
  const tagBranded = useRef<HTMLSpanElement>(null)
  const tagBlank = useRef<HTMLSpanElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState(0)    // 0 = blank, 1 = revealing, 2 = branded
  const idxRef = useRef(0)
  const compact = useIsCompact()
  const N = methods.length

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const proxy = { p: 0 }
    const render = (p: number) => {
      const g = p * N
      const cur = Math.min(N - 1, Math.floor(g + 0.0001))
      if (cur !== idxRef.current) { idxRef.current = cur; setIdx(cur) }
      const local = clamp(g - cur)
      const r0 = clamp((local - 0.28) / 0.5)
      setPhase((prev) => { const n = r0 <= 0 ? 0 : r0 >= 1 ? 2 : 1; return prev === n ? prev : n })
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
      if (tagBranded.current && tagBlank.current) { const on = r0 > 0.5; tagBranded.current.style.opacity = on ? '1' : '0.25'; tagBlank.current.style.opacity = on ? '0.25' : '1' }
      STYLES.forEach((st, i) => {
        const d = g - i
        const sl = slides.current[i], bx = brandedBox.current[i], f = fx.current[i]
        if (!sl || !bx || !f) return
        const enter = smooth(-0.15, 0.12, d)
        const exit = i === N - 1 ? 0 : smooth(0.88, 1.15, d)
        const visible = enter * (1 - exit)
        sl.style.opacity = String(visible)
        sl.style.visibility = visible < 0.01 ? 'hidden' : 'visible'
        const t = ease(clamp(d, 0, 1)), a = st.from, b = st.to
        sl.style.transformOrigin = st.origin
        sl.style.transform = `perspective(1100px) translateY(${lerp(a.y, b.y, t)}px) rotateX(${lerp(a.rx, b.rx, t)}deg) rotateY(${lerp(a.ry, b.ry, t)}deg) rotateZ(${lerp(a.rz, b.rz, t)}deg) scale(${lerp(a.s, b.s, t)})`
        const r = ease(clamp((d - 0.28) / 0.5))
        bx.style.clipPath = ''; bx.style.filter = ''; bx.style.opacity = '1'
        ;(bx.style as CSSStyleDeclaration & { webkitMaskImage: string }).webkitMaskImage = ''; bx.style.maskImage = ''
        f.style.opacity = '0'
        if (st.reveal === 'wipe') { bx.style.clipPath = `inset(0 ${100 - r * 100}% 0 0)`; f.style.cssText = `opacity:${r > 0 && r < 1 ? 1 : 0};left:${r * 100}%;top:0;bottom:0;width:6px;margin-left:-3px;background:linear-gradient(#fff,#ff6b2c,#fff);box-shadow:0 0 24px 6px rgba(255,107,44,.55)` }
        if (st.reveal === 'iris') { bx.style.clipPath = `circle(${r * 78}% at 50% 42%)`; f.style.cssText = `opacity:${r > 0 && r < 1 ? 1 : 0};left:50%;top:42%;width:${r * 156}%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:9999px;border:3px dashed rgba(255,255,255,.9);filter:drop-shadow(0 0 8px rgba(0,0,0,.4))` }
        if (st.reveal === 'peel') { const q = r * 200; bx.style.clipPath = `polygon(0 0, ${q}% 0, ${q - 100}% 100%, 0 100%)`; f.style.cssText = `opacity:${r > 0 && r < 1 ? 1 : 0};inset:0;background:linear-gradient(115deg,transparent ${q - 4}%,rgba(255,255,255,.9) ${q - 1}%,transparent ${q + 3}%)` }
        if (st.reveal === 'scan') { bx.style.clipPath = `inset(0 0 ${100 - r * 100}% 0)`; f.style.cssText = `opacity:${r > 0 && r < 1 ? 1 : 0};left:0;right:0;top:${r * 100}%;height:70px;margin-top:-35px;background:linear-gradient(transparent,rgba(160,120,255,.55),rgba(255,255,255,.95),rgba(160,120,255,.55),transparent);filter:blur(2px)` }
        if (st.reveal === 'blinds') { const m = `repeating-linear-gradient(to bottom,#000 0,#000 ${r * 12}px,transparent ${r * 12}px,transparent 12px)`; ;(bx.style as CSSStyleDeclaration & { webkitMaskImage: string }).webkitMaskImage = m; bx.style.maskImage = m; f.style.cssText = `opacity:${r > 0 && r < 1 ? 0.9 : 0};inset:0;background:radial-gradient(circle at 50% 42%,rgba(255,60,40,.35),transparent 45%);mix-blend-mode:screen` }
        if (st.reveal === 'dissolve') { bx.style.opacity = String(r); bx.style.filter = `blur(${(1 - r) * 16}px) saturate(${0.6 + r * 0.4})` }
      })
    }
    const ctx = gsap.context(() => {
      render(0)
      gsap.to(proxy, {
        p: 1, ease: 'none', onUpdate: () => render(proxy.p),
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${Math.round(window.innerHeight * (N * 0.9 + 0.4))}`, pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true },
      })
    }, el)
    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [N])

  const m = methods[idx]
  return (
    <section ref={root} id="customization" className="relative bg-white" aria-labelledby="custom-title">
      <div className="shell flex min-h-screen flex-col justify-center py-24 md:py-28">
        <p className="eyebrow mb-3">{C.branding.eyebrow}</p>
        <Headline id="custom-title" text={C.branding.title} highlight={words(C.branding.highlight)} className="h-md" />
        <div className="mt-6 grid items-center gap-6 lg:mt-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)] lg:gap-14">
          <div className="order-2 lg:order-1">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-orange">{phase === 0 ? 'Blank product' : phase === 1 ? 'Adding your brand…' : 'Your brand, applied'}</p>
            <ol aria-label="Branding methods" className="hidden lg:block">
              {methods.map((x, i) => (
                <li key={x.key} className="border-b border-line">
                  <div className={`flex items-baseline gap-4 py-3.5 transition-opacity duration-500 ${i === idx ? 'opacity-100' : 'opacity-35'}`}>
                    <span className={`font-display text-xs font-bold ${i === idx ? 'text-orange' : 'text-mist'}`}>0{i + 1}</span>
                    <span className="font-display text-2xl font-bold tracking-tight">{x.name}</span>
                  </div>
                  <div className={`grid transition-all duration-500 ${i === idx ? 'grid-rows-[1fr] pb-4 opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <p className="ml-9 overflow-hidden text-sm text-graphite">{x.description}<span className="mt-2 block text-xs font-semibold uppercase tracking-[0.14em] text-orange">Best for · {x.bestFor}</span></p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="lg:hidden">
              <h3 className="font-display text-2xl font-extrabold tracking-tight"><span className="mr-3 text-xs text-orange">0{idx + 1}</span>{m.name}</h3>
              <p className="mt-1 text-sm text-graphite">{m.description}</p>
              <div className="mt-3 flex gap-1.5" aria-hidden>{methods.map((x, i) => <span key={x.key} className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-8 bg-orange' : 'w-3 bg-line'}`} />)}</div>
            </div>
            <div className="mt-5 hidden h-1 overflow-hidden rounded-full bg-line lg:block" aria-hidden><div ref={bar} className="h-full origin-left bg-orange" style={{ transform: 'scaleX(0)' }} /></div>
            <p className="mt-3 text-xs text-mist">{compact ? 'Keep scrolling' : 'Keep scrolling to see each branding method'}</p>
          </div>
          <div className="order-1 lg:order-2">
            <div className="relative mx-auto aspect-[4/5] w-full overflow-hidden rounded-3xl bg-smoke" style={{ width: 'min(100%, 520px, calc(62vh * 0.8))' }}>
              {methods.map((x, i) => (
                <div key={x.key} ref={(n) => { slides.current[i] = n }} className="absolute inset-0 will-change-transform" style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? 'visible' : 'hidden' }} aria-hidden={i !== idx}>
                  <img src={x.blank} alt={`${x.name}: blank product`} className="absolute inset-0 size-full object-cover" loading="eager" decoding="async" draggable={false} />
                  <div ref={(n) => { brandedBox.current[i] = n }} className="absolute inset-0" style={{ clipPath: 'inset(0 100% 0 0)' }}>
                    <img src={x.branded} alt={`${x.name}: branded product`} className="absolute inset-0 size-full object-cover" loading="eager" decoding="async" draggable={false} />
                  </div>
                  <div ref={(n) => { fx.current[i] = n }} className="pointer-events-none absolute" style={{ opacity: 0 }} />
                </div>
              ))}
              <span ref={tagBranded} className="absolute left-4 top-4 z-10 rounded-full bg-orange-dark px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-opacity" style={{ opacity: 0.25 }}>Branded</span>
              <span ref={tagBlank} className="absolute right-4 top-4 z-10 rounded-full bg-ink px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-opacity">Blank</span>
            </div>
            <h3 className="mt-4 text-center font-display text-xl font-extrabold tracking-tight lg:hidden sr-only">{m.name}</h3>
          </div>
        </div>
      </div>
    </section>
  )
}

export function Customization() {
  const reduced = useReducedMotion()
  return reduced ? <CustomizationClassic /> : <CustomizationScroll />
}
