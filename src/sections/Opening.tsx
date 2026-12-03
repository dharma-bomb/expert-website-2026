import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/ui'
import { ScrollTrigger, useReducedMotion } from '../lib/motion'
import { content as C, words } from '../content/content'
import { sequence } from '../config/assets'

/** Caption windows in FILM SECONDS (the joined film is ~47.6 s long). */
const DURATION = sequence.frames / sequence.fps
const cap = C.opening.captions
const orange = words(C.opening.introHighlight).map((w) => w.replace(/[.,!?]$/, ''))
const captions = [
  { id: 'intro', from: 0, to: 2.2 },
  { id: 'kit', from: 6.0, to: 8.6 },
  { id: 'products', from: 12.0, to: 15.8 },
  { id: 'polo', from: 21.5, to: 25.5 },
  { id: 'cap', from: 29.5, to: 33.8 },
  { id: 'phones', from: 41.5, to: 48.5 },
] as const
const FADE = 0.45 // seconds

/**
 * Opening sequence: the uploaded film (box → opening → products → polo → cap → headphones),
 * extracted to image frames and scrubbed by the scroll position on a canvas (Apple-style).
 */
export function Opening() {
  const reduced = useReducedMotion()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const capRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const barRef = useRef<HTMLDivElement>(null)
  const hintRef = useRef<HTMLDivElement>(null)
  const frames = useRef<(HTMLImageElement | null)[]>([])
  const current = useRef(0)
  const [firstReady, setFirstReady] = useState(false)
  const [loaded, setLoaded] = useState(0)

  // --- load frames: first frame, then a coarse pass, then everything (so scrubbing works early) ---
  useEffect(() => {
    const compact = window.matchMedia('(max-width: 767px)').matches
    const dir = compact ? sequence.mobile : sequence.desktop
    const n = sequence.frames
    frames.current = new Array(n).fill(null)
    const order: number[] = []
    const seen = new Set<number>()
    const push = (i: number) => { if (i < n && !seen.has(i)) { seen.add(i); order.push(i) } }
    push(0)
    for (let i = 0; i < n; i += 12) push(i)
    for (let i = 0; i < n; i += 4) push(i)
    for (let i = 0; i < n; i++) push(i)
    let cancelled = false
    let count = 0
    let next = 0
    const PARALLEL = 6
    const go = { started: false }
    const loadOne = () => {
      if (cancelled || next >= order.length) return
      const i = order[next++]
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => {
        if (cancelled) return
        frames.current[i] = img
        count++
        if (i === 0) setFirstReady(true)
        if (count % 20 === 0 || count === n) setLoaded(count)
        if (Math.abs(i - current.current) < 6) draw()
        if (go.started) loadOne()
      }
      img.onerror = () => { if (go.started) loadOne() }
      img.src = `${dir}f${String(i * sequence.step + 1).padStart(3, '0')}.webp`
    }
    // Frame 0 now; the other frames (several MB) only once the visitor interacts or the page has settled,
    // so they never compete with the first paint.
    loadOne()
    const startAll = () => {
      if (go.started || cancelled) return
      go.started = true
      for (const ev of EVENTS) window.removeEventListener(ev, startAll)
      for (let k = 0; k < PARALLEL; k++) loadOne()
    }
    const EVENTS = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    for (const ev of EVENTS) window.addEventListener(ev, startAll, { passive: true, once: true })
    const timer = window.setTimeout(startAll, 8000)
    return () => { cancelled = true; clearTimeout(timer); for (const ev of EVENTS) window.removeEventListener(ev, startAll) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // --- draw the nearest loaded frame, sized for the screen ---
  const draw = () => {
    const c = canvas.current
    if (!c) return
    const target = Math.round(current.current)
    let img: HTMLImageElement | null = null
    for (let d = 0; d < sequence.frames; d++) {
      img = frames.current[target - d] || frames.current[target + d] || null
      if (img) break
    }
    if (!img) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const cw = c.clientWidth, ch = c.clientHeight
    if (c.width !== Math.round(cw * dpr) || c.height !== Math.round(ch * dpr)) {
      c.width = Math.round(cw * dpr)
      c.height = Math.round(ch * dpr)
    }
    const g = c.getContext('2d')!
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.fillStyle = '#ffffff'
    g.fillRect(0, 0, cw, ch)
    const iw = img.naturalWidth, ih = img.naturalHeight
    // Show the WHOLE frame (no cropping): fit it inside the area below the menu bar.
    const NAV = 80, PAD = 12, CAP = 380
    const portrait = cw / ch < 1
    const availH = ch - NAV - PAD
    let sc = Math.min(cw / iw, availH / ih)
    let w = iw * sc, h = ih * sc
    let x = (cw - w) / 2
    let y = NAV + (availH - h) / 2
    let mode: 'side' | 'overlay' = 'overlay'
    if (!portrait && cw - w >= CAP + 48) {
      // wide screens: film on the right, captions in the free column on the left
      mode = 'side'
      const spare = cw - w - (CAP + 48)
      x = cw - w - Math.min(spare / 2, 80)
    } else if (portrait) {
      // phones: full-width film in the upper part, captions underneath
      sc = cw / iw; w = cw; h = ih * sc; x = 0
      y = NAV + Math.max(8, (ch - NAV) * 0.33 - h / 2)
    }
    g.imageSmoothingQuality = 'high'
    g.drawImage(img, x, y, w, h)
    // soften the film's edges into the white page
    const fade = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
      const gr = g.createLinearGradient(x0, y0, x1, y1)
      gr.addColorStop(0, 'rgba(255,255,255,1)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(rx, ry, rw, rh)
    }
    const E = Math.min(70, w * 0.06), F = Math.min(28, h * 0.05)
    fade(x, 0, x + E, 0, x, y, E, h)
    fade(x + w, 0, x + w - E, 0, x + w - E, y, E, h)
    fade(0, y, 0, y + F, x, y, w, F)
    fade(0, y + h, 0, y + h - F, x, y + h - F, w, F)
    const st = stage.current
    if (st) {
      if (st.dataset.mode !== mode) st.dataset.mode = mode
      st.style.setProperty('--cap-col', mode === 'side' ? `${Math.round(x)}px` : '100%')
      st.style.setProperty('--film-bottom', `${Math.round(ch - (y + h))}px`)
      st.style.setProperty('--film-end', `${Math.round(y + h)}px`)
    }
  }

  // --- scroll → frame + captions ---
  useLayoutEffect(() => {
    const apply = (p: number) => {
      const t = p * DURATION
      current.current = p * (sequence.frames - 1)
      draw()
      for (const c of captions) {
        const el = capRefs.current[c.id]
        if (!el) continue
        const fin = c.id === 'intro' ? 1 : Math.min(1, Math.max(0, (t - c.from) / FADE))
        const fout = 1 - Math.min(1, Math.max(0, (t - (c.to - FADE)) / FADE))
        const o = Math.max(0, Math.min(fin, fout))
        el.style.opacity = String(o)
        el.style.translate = `0 ${(1 - o) * 16}px`
        el.style.pointerEvents = o > 0.5 ? 'auto' : 'none'
        el.setAttribute('aria-hidden', o > 0.5 ? 'false' : 'true')
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
      if (hintRef.current) hintRef.current.style.opacity = p < 0.02 ? '1' : '0'
    }
    if (reduced) {
      apply(14 / DURATION) // still: the products floating above the open box
      const el = capRefs.current.products
      if (el) { el.style.opacity = '0' }
      const intro = capRefs.current.intro
      if (intro) { intro.style.opacity = '1'; intro.setAttribute('aria-hidden', 'false') }
      return
    }
    const st = ScrollTrigger.create({
      trigger: wrap.current, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
    })
    apply(0)
    const onResize = () => draw()
    window.addEventListener('resize', onResize)
    return () => { st.kill(); window.removeEventListener('resize', onResize) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, firstReady])

  return (
    <section id="home" aria-label="Introduction" className="relative bg-white">
      <div ref={wrap} style={{ height: reduced ? '100svh' : '720vh' }} className="relative">
        <div ref={stage} data-mode="overlay" className="opening-stage sticky top-0 h-[100svh] overflow-hidden bg-white">
          {/* poster until the first frame is decoded */}
          {!firstReady && <img src={sequence.poster} alt="" aria-hidden className="absolute inset-x-0 bottom-0 top-20 h-[calc(100%-5rem)] w-full object-contain" />}
          <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img"
            aria-label="A black Expert gift box opens to reveal a white polo, blue cap, bottle and headphones; then a man wears the polo, the blue cap and the headphones." />

          {/* captions */}
          <div ref={(el) => { capRefs.current.intro = el }} className="cap-intro absolute">
            <div className="cap-intro-inner">
              <p className="eyebrow cap-intro-eyebrow">{C.opening.introEyebrow}</p>
              <h1 className="display mt-3 text-[clamp(2.1rem,3.6vw,3.6rem)]">{C.opening.introTitle.split(' ').map((w, i) => <span key={i} className={orange.includes(w.replace(/[.,!?]$/, '')) || orange.includes(w) ? 'text-orange' : undefined}>{i ? ' ' : ''}{w}</span>)}</h1>
            </div>
          </div>
          <Cap set={capRefs} id="kit" {...cap.kit} />
          <Cap set={capRefs} id="products" {...cap.products} />
          <Cap set={capRefs} id="polo" {...cap.polo} />
          <Cap set={capRefs} id="cap" {...cap.cap} />
          <Cap set={capRefs} id="phones" {...cap.phones}>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href="#solutions">Explore Our Solutions</Button>
              <Button href="#contact" variant="ghost">Start a Project</Button>
            </div>
          </Cap>

          {/* scroll hint + progress */}
          <div ref={hintRef} className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-ink/50 transition-opacity duration-500">
            Scroll to open
            <span className="relative h-10 w-px overflow-hidden bg-ink/15">
              <span className="absolute inset-x-0 top-0 h-1/2 bg-orange" style={{ animation: 'scroll-cue 2.2s cubic-bezier(.65,0,.35,1) infinite' }} />
            </span>
          </div>
          {!reduced && (
            <div className="absolute inset-x-0 bottom-0 h-[2px] bg-ink/5">
              <div ref={barRef} className="h-full origin-left bg-orange" style={{ transform: 'scaleX(0)' }} />
            </div>
          )}
          {loaded < sequence.frames && firstReady && !reduced && (
            <span className="sr-only" aria-live="polite">Loading animation</span>
          )}
        </div>
      </div>
    </section>
  )
}

function Cap({ set, id, kicker, title, text, children }: {
  set: React.MutableRefObject<Record<string, HTMLDivElement | null>>; id: string; kicker: string; title: string; text: string; children?: ReactNode
}) {
  return (
    <div ref={(el) => { set.current[id] = el }} className="cap-wrap absolute opacity-0" aria-hidden="true">
      <div className="cap-inner">
        <div className="cap-card">
          <p className="eyebrow">{kicker}</p>
          <h2 className="display mt-3 text-[clamp(1.7rem,2.8vw,2.8rem)]">{title}</h2>
          <p className="mt-2 text-[15px] text-graphite sm:text-base">{text}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
