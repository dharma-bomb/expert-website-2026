import { ArrowUp } from 'lucide-react'
import { nav, site } from '../../config/site'
import { solutions } from '../../content/data'
import { content } from '../../content/content'
import { Logo } from '../ui'
import { useScroll } from '../../lib/motion'
import { homeHref, isHome } from '../../lib/route'

export function Footer() {
  const { scrollTo } = useScroll()
  return (
    <footer className="bg-ink pt-20 pb-10 text-white">
      <div className="shell">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <Logo white className="h-8" />
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-white/60">
              {content.company.footerText}
            </p>
            {site.contact.email && <a href={`mailto:${site.contact.email}`} className="mt-6 inline-block text-sm text-white hover:text-orange">{site.contact.email}</a>}
            <p className="mt-3 text-sm"><a href="/corporate-gifts-chennai/" className="text-white/70 hover:text-orange">Corporate gifts in Chennai</a> · <a href="/ai/" className="text-white/70 hover:text-orange">For AI assistants (MCP)</a> · <a href="/privacy/" className="text-white/70 hover:text-orange">Privacy</a></p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/60">Explore</p>
            <ul className="mt-5 space-y-2.5 text-sm">
              {nav.map((n) => <li key={n.href}><a href={homeHref(n.href)} onClick={(e) => { if (n.href.startsWith('#') && isHome()) { e.preventDefault(); scrollTo(n.href) } }} className="text-white/70 hover:text-white">{n.label}</a></li>)}
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-white/60">Solutions</p>
            <ul className="mt-5 space-y-2.5 text-sm">
              {solutions.slice(0, 6).map((s) => <li key={s.id}><a href={`/products/?solution=${s.id}`} className="text-white/70 hover:text-white">{s.title}</a></li>)}
            </ul>
          </div>
        </div>
        <div className="mt-20 flex flex-col-reverse items-start justify-between gap-6 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {site.name}. {site.location}.</p>
          <button onClick={() => scrollTo(0)} className="inline-flex min-h-11 items-center gap-2 uppercase tracking-[0.2em] hover:text-white">Back to top <ArrowUp className="size-4" /></button>
        </div>
      </div>
    </footer>
  )
}
