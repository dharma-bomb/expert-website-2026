import { useEffect, useRef } from 'react'
import { gsap, useFinePointer } from '../../lib/motion'

/**
 * Glowing orange cursor (mouse / trackpad only — never on touch screens).
 * A small dot follows exactly; a soft glow trails behind and grows over links and buttons.
 * Text fields keep the normal text cursor.
 */
export function Cursor() {
  const fine = useFinePointer()
  const dot = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!fine || !dot.current || !glow.current) return
    document.documentElement.classList.add('has-glow-cursor')
    const d = dot.current, gl = glow.current
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const gx = gsap.quickTo(gl, 'x', { duration: reduced ? 0 : 0.35, ease: 'power3' })
    const gy = gsap.quickTo(gl, 'y', { duration: reduced ? 0 : 0.35, ease: 'power3' })
    let shown = false
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      gsap.set(d, { x: e.clientX, y: e.clientY })
      gx(e.clientX); gy(e.clientY)
      const t = e.target as HTMLElement
      const typing = !!t.closest('input, textarea, select, [contenteditable="true"]')
      const hot = !typing && !!t.closest('a, button, [role="tab"], [data-cursor], label')
      gsap.to(gl, { scale: hot ? 2.2 : 1, opacity: typing ? 0 : 1, duration: 0.3 })
      gsap.to(d, { scale: hot ? 0.6 : 1, opacity: typing ? 0 : 1, duration: 0.2 })
      if (!shown) { shown = true; gsap.to([d, gl], { autoAlpha: 1, duration: 0.3 }) }
    }
    const leave = () => { shown = false; gsap.to([d, gl], { autoAlpha: 0, duration: 0.3 }) }
    const down = () => gsap.to(gl, { scale: 0.8, duration: 0.15 })
    const up = () => gsap.to(gl, { scale: 1, duration: 0.3 })
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.documentElement.addEventListener('mouseleave', leave)
    return () => {
      document.documentElement.classList.remove('has-glow-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('mouseleave', leave)
    }
  }, [fine])
  if (!fine) return null
  return (
    <>
      <div ref={glow} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[200] -ml-5 -mt-5 size-10 rounded-full opacity-0 mix-blend-multiply"
        style={{ background: 'radial-gradient(circle, rgba(232,82,34,0.38) 0%, rgba(255,150,100,0.18) 45%, rgba(255,180,140,0) 70%)', visibility: 'hidden' }} />
      <div ref={dot} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[201] -ml-[5px] -mt-[5px] size-[10px] rounded-full bg-orange opacity-0"
        style={{ boxShadow: '0 0 10px 3px rgba(232,82,34,0.65), 0 0 22px 8px rgba(255,140,90,0.35)', visibility: 'hidden' }} />
    </>
  )
}
