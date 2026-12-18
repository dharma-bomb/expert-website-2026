import { useEffect, useState, type MouseEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, ClipboardList, Menu, ShoppingBag, X } from 'lucide-react'
import { nav, site, type NavItem } from '../../config/site'
import { Button, Logo } from '../ui'
import { useScroll } from '../../lib/motion'
import { currentPath, homeHref, isHome } from '../../lib/route'
import { useQuoteList } from '../../catalog/quoteList'
import { cart, useCart } from '../../catalog/cart'
import { CartDrawer } from './CartDrawer'

export function Navbar() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(isHome() ? '#home' : currentPath().startsWith('/products') ? '/products/' : currentPath().startsWith('/byb') ? '/byb/' : '')
  const { scrollTo, stop, start } = useScroll()
  const quoteCount = useQuoteList().length
  const cartCount = useCart().reduce((n, i) => n + i.qty, 0)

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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-orange-dark focus:px-5 focus:py-3 focus:text-white">Skip to content</a>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
        {/* floating glass pill: rounded ends, frosted "mirror" body, bright top edge and soft inner shadow for depth */}
        <nav aria-label="Primary" className={`relative isolate mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 rounded-full border px-4 backdrop-blur-xl backdrop-saturate-200 backdrop-brightness-110 transition-all duration-500 before:pointer-events-none before:-z-10 before:absolute before:inset-x-10 before:top-px before:h-[45%] before:rounded-full before:bg-gradient-to-b before:from-white/70 before:to-transparent sm:gap-6 sm:px-6 ${solid || open
          ? 'border-white/90 bg-gradient-to-b from-white/75 via-white/40 to-[#c9ccd4]/35 shadow-[0_1px_0_rgba(255,255,255,.9),0_16px_32px_-12px_rgba(17,17,18,.38),0_3px_6px_rgba(17,17,18,.1),inset_0_2px_1px_rgba(255,255,255,1),inset_0_-4px_8px_rgba(17,17,18,.14),inset_0_0_0_1px_rgba(17,17,18,.07)]'
          : 'border-white/80 bg-gradient-to-b from-white/60 via-white/30 to-[#c9ccd4]/30 shadow-[0_1px_0_rgba(255,255,255,.9),0_16px_32px_-12px_rgba(17,17,18,.38),0_3px_6px_rgba(17,17,18,.1),inset_0_2px_1px_rgba(255,255,255,1),inset_0_-4px_8px_rgba(17,17,18,.14),inset_0_0_0_1px_rgba(17,17,18,.07)]'}`}>
          <a href={homeHref('#home')} onClick={(e) => { e.preventDefault(); go('#home') }} aria-label={`${site.name} — home`} className="shrink-0">
            <Logo className="h-7 sm:h-8" />
          </a>
          <ul className="hidden items-center gap-1 lg:flex">
            {nav.map((n) => n.children ? <Dropdown key={n.href} item={n} active={active === n.href} /> : (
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
            {cartCount > 0 && (
              <button type="button" onClick={() => cart.open()} aria-label={`Cart, ${cartCount} piece${cartCount === 1 ? '' : 's'}`}
                className="relative grid size-12 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink">
                <ShoppingBag className="size-5" aria-hidden />
                <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-orange-dark px-1 text-[11px] font-bold text-white">{cartCount}</span>
              </button>
            )}
            <a href="/quote/" aria-label={`Quote list, ${quoteCount} item${quoteCount === 1 ? '' : 's'}`}
              className="relative grid size-12 place-items-center rounded-full border border-line text-ink transition-colors hover:border-ink">
              <ClipboardList className="size-5" aria-hidden />
              {quoteCount > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-orange-dark px-1 text-[11px] font-bold text-white">{quoteCount}</span>}
            </a>
            <Button href="#contact" className="!hidden !min-h-11 !px-5 !py-2.5 sm:!inline-flex">Start a Project</Button>
            <button className="grid size-12 place-items-center rounded-full border border-line lg:hidden" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((o) => !o)}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </nav>
      </header>
      <CartDrawer />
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
                  {n.children && (
                    <ul className="flex flex-wrap gap-2 pb-4 pt-1">
                      {n.children.slice(1).map((c) => (
                        <li key={c.href}><a href={homeHref(c.href)} onClick={(e) => { if (c.href.startsWith('#')) { e.preventDefault(); go(c.href) } }} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm font-medium">{c.label}</a></li>
                      ))}
                    </ul>
                  )}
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

/** Desktop dropdown: opens on hover, click or keyboard; closes on Escape or leaving. */
function Dropdown({ item, active }: { item: NavItem; active: boolean }) {
  const [open, setOpen] = useState(false)
  const { scrollTo } = useScroll()
  // Solution and category links open the matching products; '#…' links scroll on the home page, or go home first.
  const click = (e: MouseEvent, c: NonNullable<NavItem['children']>[number]) => {
    setOpen(false)
    if (c.href.startsWith('#') && isHome()) { e.preventDefault(); scrollTo(c.href) }
  }
  const id = `menu-${item.label.toLowerCase().replace(/\W+/g, '-')}`
  return (
    <li className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false) }}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}
        className={`relative inline-flex items-center gap-1 rounded-full px-4 py-2 text-[14px] font-medium transition-colors ${active ? 'text-ink' : 'text-graphite hover:text-ink'}`}>
        {item.label}<ChevronDown className={`size-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
        {active && <span className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded bg-orange" />}
      </button>
      <div id={id} className={`absolute left-1/2 top-full -translate-x-1/2 pt-3 transition-all duration-200 ${open ? 'visible opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
        <ul className="min-w-72 rounded-2xl border border-line bg-white p-2 shadow-[0_24px_60px_-30px_rgba(17,17,18,0.35)]">
          {item.children!.map((c, i) => (
            <li key={c.href}>
              <a href={homeHref(c.href)} onClick={(e) => click(e, c)} className={`group/item block rounded-xl px-4 py-2.5 transition-colors hover:bg-smoke ${i === 0 ? 'mb-1 border-b border-line pb-3 font-semibold text-ink' : ''}`}>
                <span className="block text-[14px] font-semibold text-ink group-hover/item:text-orange">{c.label}</span>
                {c.blurb && <span className="block text-xs text-graphite">{c.blurb}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </li>
  )
}
