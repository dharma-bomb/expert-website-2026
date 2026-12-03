import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type MouseEvent, type ImgHTMLAttributes } from 'react'
import { ArrowUpRight, ImageOff } from 'lucide-react'
import logoUrl from '../../assets/expert-logo.svg'
import { assets } from '../../config/assets'
import { site } from '../../config/site'
import { gsap, useReducedMotion, useScroll } from '../../lib/motion'
import { homeHref, isHome } from '../../lib/route'

/* --------------------------------- Logo --------------------------------- */
/** The official Expert logo (uploaded SVG), shown at its original proportions and colours. */
export function Logo({ className = 'h-8', white = false }: { className?: string; white?: boolean }) {
  const src = (white && assets.logoOnDark) || assets.logo || logoUrl
  return <img src={src} alt={site.name} className={`w-auto ${className}`} width={2134} height={516} style={white && !assets.logoOnDark ? { filter: 'brightness(0) invert(1)' } : undefined} />
}

/* --------------------------------- Buttons ---------------------------------- */
type BtnProps = { href: string; children: ReactNode; variant?: 'primary' | 'ghost' | 'dark'; className?: string; onClick?: () => void }

export function Button({ href, children, variant = 'primary', className = '', onClick }: BtnProps) {
  const { scrollTo } = useScroll()
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.()
    if (href.startsWith('#') && isHome()) {
      e.preventDefault()
      if (onClick) setTimeout(() => scrollTo(href), 80)
      else scrollTo(href)
      try { history.replaceState(null, '', href) } catch { /* sandboxed */ }
    }
  }
  const base = 'group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-7 py-3.5 font-display text-[13px] font-bold uppercase tracking-[0.12em] transition-colors duration-300'
  const styles = {
    primary: 'bg-orange-dark text-white hover:bg-[#a83815]',
    ghost: 'border border-ink/15 bg-white text-ink hover:border-ink',
    dark: 'bg-ink text-white hover:bg-black',
  }[variant]
  return (
    <a href={homeHref(href)} onClick={handle} className={`${base} ${styles} ${className}`}>
      {children}
      <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
    </a>
  )
}

/* -------------------------------- Smart image -------------------------------- */
export function SmartImage({ src, alt, className = '', imgClassName = '', ratio, eager, ...rest }:
  { src: string; alt: string; className?: string; imgClassName?: string; ratio?: string; eager?: boolean } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'>) {
  // Pre-rendered HTML shows images straight away (no JavaScript needed); the fade-in is a browser-only extra.
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(!src ? 'error' : typeof window === 'undefined' || eager ? 'ok' : 'loading')
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setState('ok') }, [])
  return (
    <div className={`relative overflow-hidden bg-smoke ${className}`} style={ratio ? { aspectRatio: ratio } : undefined}>
      {state !== 'error' && (
        <img ref={ref} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined}
          onLoad={() => setState('ok')} onError={() => setState('error')}
          className={`h-full w-full object-cover transition-opacity duration-700 ${state === 'ok' ? 'opacity-100' : 'opacity-0'} ${imgClassName}`} {...rest} />
      )}
      {state === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-mist">
          <ImageOff className="size-6" aria-hidden />
          <span className="px-4 text-center text-xs">Image pending · {alt}</span>
        </div>
      )}
    </div>
  )
}

/* ------------------------------ Headline + fades ------------------------------ */
/** Headline; words in `highlight` are orange. Lines split by "\n". Words rise out of a mask, one after another. */
export function Headline({ text, highlight = [], className = '', as: Tag = 'h2', id }:
  { text: string; highlight?: string[]; className?: string; as?: 'h1' | 'h2' | 'h3'; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    const words = ref.current.querySelectorAll('[data-w]')
    const t = gsap.fromTo(words, { yPercent: 115, rotate: 4 }, {
      yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07,
      scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true },
    })
    return () => { t.scrollTrigger?.kill(); t.kill() }
  }, [reduced])
  const lines = text.split('\n')
  return (
    <Tag ref={ref} id={id} className={`display ${className}`} aria-label={text.replace(/\n/g, ' ')}>
      {lines.map((line, li) => (
        <span key={li} className="block" aria-hidden>
          {line.split(' ').map((w, wi, arr) => {
            const hl = highlight.some((h) => w.replace(/[.,—]/g, '').toLowerCase() === h.toLowerCase())
            return (
              <span key={wi} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top">
                <span data-w className={`inline-block origin-bottom-left will-change-transform ${hl ? 'text-orange' : ''}`}>{w}</span>
                {wi < arr.length - 1 && <span className="inline-block">&nbsp;</span>}
              </span>
            )
          })}
        </span>
      ))}
    </Tag>
  )
}

/**
 * Product / card tiles that arrive "from nowhere": each starts scattered off its place
 * (offset, tilted, small, blurred, invisible) and settles into the grid with a soft overshoot.
 */
export function FlyIn({ children, index = 0, className = '', distance = 1 }: { children: ReactNode; index?: number; className?: string; distance?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    // deterministic scatter so every tile comes from a different direction
    const dirs = [[-1.1, 0.9], [0.4, 1.3], [1.2, 0.7], [-0.6, -1.1], [1.0, -0.9], [-1.3, 0.2], [0.2, -1.3], [1.1, 1.2]]
    const [dx, dy] = dirs[index % dirs.length]
    const t = gsap.fromTo(ref.current,
      { x: dx * 220 * distance, y: dy * 180 * distance + 60, rotate: dx * 12, scale: 0.5, autoAlpha: 0, filter: 'blur(12px)' },
      { x: 0, y: 0, rotate: 0, scale: 1, autoAlpha: 1, filter: 'blur(0px)', duration: 1.9, ease: 'back.out(1.2)',
        delay: (index % 4) * 0.16 + Math.floor(index / 4) * 0.08,
        clearProps: 'filter',
        scrollTrigger: { trigger: ref.current.parentElement, start: 'top 85%', once: true } })
    return () => { t.scrollTrigger?.kill(); t.kill() }
  }, [reduced, index, distance])
  return <div ref={ref} className={`will-change-transform ${className}`}>{children}</div>
}

export function FadeUp({ children, className = '', delay = 0, as: Tag = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'li' }) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  useLayoutEffect(() => {
    if (reduced || !ref.current) return
    const t = gsap.fromTo(ref.current, { y: 28, opacity: 0 }, {
      y: 0, opacity: 1, duration: 1, delay, ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true },
    })
    return () => { t.scrollTrigger?.kill(); t.kill() }
  }, [reduced, delay])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <Tag ref={ref as any} className={className}>{children}</Tag>
}

export function SectionHead({ eyebrow, title, highlight, aside, id }: { eyebrow: string; title: string; highlight?: string[]; aside?: ReactNode; id: string }) {
  return (
    <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
      <div>
        <p className="eyebrow mb-6">{eyebrow}</p>
        <Headline id={id} text={title} highlight={highlight} className="h-lg" />
      </div>
      {aside && <FadeUp className="md:max-w-sm"><div className="text-base leading-relaxed text-graphite">{aside}</div></FadeUp>}
    </div>
  )
}
