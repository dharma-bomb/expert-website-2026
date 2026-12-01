import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}

/** true on phones / small tablets — used to simplify 3D */
export const useIsCompact = () => useMediaQuery('(max-width: 767px)')
export const useFinePointer = () => useMediaQuery('(hover: hover) and (pointer: fine)')

interface ScrollApi { scrollTo: (target: string | number | HTMLElement, opts?: { immediate?: boolean }) => void; stop: () => void; start: () => void }
const ScrollCtx = createContext<ScrollApi>({ scrollTo: () => {}, stop: () => {}, start: () => {} })
export const useScroll = () => useContext(ScrollCtx)

/** Lenis smooth scrolling driven by GSAP's ticker so ScrollTrigger stays perfectly in sync. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true })
    lenisRef.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [reduced])

  const api: ScrollApi = {
    scrollTo: (target, opts) => {
      const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
      if (target !== 0 && !el) return
      if (lenisRef.current) {
        lenisRef.current.scrollTo(el ?? 0, { offset: 0, immediate: opts?.immediate, duration: 1.4, force: true })
      } else if (typeof el === 'object' && el) {
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
      } else {
        window.scrollTo({ top: 0 })
      }
    },
    stop: () => lenisRef.current?.stop(),
    start: () => lenisRef.current?.start(),
  }
  return <ScrollCtx.Provider value={api}>{children}</ScrollCtx.Provider>
}

export { gsap, ScrollTrigger }
