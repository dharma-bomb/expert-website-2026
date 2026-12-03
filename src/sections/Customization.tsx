import { useEffect, useRef, useState } from 'react'
import { MoveHorizontal } from 'lucide-react'
import { methods } from '../content/data'
import { FadeUp, Headline, SmartImage } from '../components/ui'
import { gsap, ScrollTrigger, useReducedMotion } from '../lib/motion'
import { content as C, words } from '../content/content'


/** Branding methods with a drag-to-compare blank → branded view */
export function Customization() {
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
