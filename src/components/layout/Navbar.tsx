import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ClipboardList, Menu, X } from 'lucide-react'
import { nav, site } from '../../config/site'
import { Button, Logo } from '../ui'
import { useScroll } from '../../lib/motion'
import { currentPath, homeHref, isHome } from '../../lib/route'
import { useQuoteList } from '../../catalog/quoteList'

export function Navbar() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(isHome() ? '#home' : currentPath().startsWith('/products') ? '/products/' : '')
  const { scrollTo, stop, start } = useScroll()
  const quoteCount = useQuoteList().length

  useEffect(() => {
    const ids = nav.filter((n) => n.href.startsWith('#')).map((n) => n.href.slice(1))
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setSolid(window.scrollY > 20)
        if (!isHome()) return
        const line = window.innerHeight * 0.45
        let current = ids[0]
        for (const id of ids) {
          const el = document.getElementById(id)
          if (el && el.getBoundingClientRect().top <= line) current = id
        }
        setActive('#' + current)
      })
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])

  useEffect(() => {
    if (open) { stop(); document.body.style.overflow = 'hidden' } else { start(); document.body.style.overflow = '' }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, stop, start])

  const go = (href: string) => {
    if (!href.startsWith('#') || !isHome()) { window.location.href = homeHref(href); return }
    const wasOpen = open
    setOpen(false)
    setTimeout(() => scrollTo(href), wasOpen ? 300 : 0)
    try { history.replaceState(null, '', href) } catch { /* sandboxed */ }
  }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-orange focus:px-5 focus:py-3 focus:text-white">Skip to content</a>
      <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid || open ? 'border-b border-line bg-white/90 backdrop-blur-xl' : 'border-b border-transparent bg-white/0'}`}>
        <nav aria-label="Primary" className="shell flex h-18 items-center justify-between gap-6">
          <a href={homeHref('#home')} onClick={(e) => { e.preventDefault(); go('#home') }} aria-label={`${site.name} — home`} className="shrink-0">
            <Logo className="h-7 sm:h-8" />
          </a>
          <ul className="hidden items-center gap-1 lg:flex">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={homeHref(n.href)} onClick={(e) => { e.preventDefault(); go(n.href) }} aria-current={active === n.href ? 'true' : undefined}
                  className={`relative rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${active === n.href ? 'text-ink' : 'text-graphite hover:text-ink'}`}>
                  {n.label}
                  {active === n.href && <span className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded bg-orange" />}
                </a>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2">
            <a href="/quote/" aria-label={`Quote list, ${quoteCount} item${quoteCount === 1 ? '' : 's'}`}
              className="relative grid size-12 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink">
              <ClipboardList className="size-5" aria-hidden />
              {quoteCount > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-orange px-1 text-[11px] font-bold text-white">{quoteCount}</span>}
            </a>
            <Button href="#contact" className="!hidden !min-h-11 !px-5 !py-2.5 sm:!inline-flex">Start a Project</Button>
            <button className="grid size-12 place-items-center rounded-full border border-line lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>
      </header>
      <AnimatePresence>
        {open && (
          <motion.div id="mobile-menu" className="fixed inset-0 z-40 flex flex-col bg-white px-6 pb-10 pt-28 lg:hidden"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
            <ul className="flex flex-1 flex-col justify-center gap-1">
              {nav.map((n, i) => (
                <li key={n.href}>
                  <a href={homeHref(n.href)} onClick={(e) => { e.preventDefault(); go(n.href) }} className="flex items-baseline gap-4 border-b border-line py-4 font-display text-3xl font-extrabold tracking-tight">
                    <span className="text-xs font-semibold text-orange">0{i + 1}</span>{n.label}
                  </a>
                </li>
              ))}
            </ul>
            <Button href="#contact" onClick={() => setOpen(false)} className="w-full">Start a Project</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
