import { ImagePlus } from 'lucide-react'
import { clients } from '../content/data'
import { content as C, words } from '../content/content'
import { FadeUp, Headline } from '../components/ui'

/**
 * "In good company" — two rows of client logos gliding right → left.
 * Logos sit in grey; hovering a logo shows its original colours (and pauses the row).
 * Uses ONLY real logos listed in config/assets.ts; numbered placeholder slots until then.
 */
export function Clients() {
  const logos = clients
  const items = logos.length > 0
    ? logos.map((l) => ({ key: l.name, node: <img src={l.src} alt={l.name} loading="lazy" className="logo-img h-14 w-auto max-w-[190px] object-contain" /> }))
    : Array.from({ length: 12 }, (_, i) => ({
        key: `slot-${i}`,
        node: (
          <span className="logo-img flex flex-col items-center gap-1.5">
            <ImagePlus className="size-5" aria-hidden />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">Client logo {String(i + 1).padStart(2, '0')}</span>
          </span>
        ),
      }))
  const half = Math.ceil(items.length / 2)
  const rows = [items.slice(0, half), items.slice(half)]

  return (
    <section id="clients" className="section overflow-hidden bg-white" aria-labelledby="clients-title">
      <div className="shell">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <Headline id="clients-title" text={C.clients.title} highlight={words(C.clients.highlight)} className="h-lg" />
          <FadeUp className="md:max-w-sm"><p className="text-base leading-relaxed text-graphite">{C.clients.intro}</p></FadeUp>
        </div>
      </div>
      <FadeUp>
        <div className="mt-12 space-y-4 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-label="Client logos">
          {rows.map((row, r) => (
            <div key={r} className="marquee-row group flex w-max" style={{ animationDuration: `${r === 0 ? 38 : 46}s` }}>
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex shrink-0 items-center gap-4 pr-4" aria-hidden={copy === 1}>
                  {row.map((it) => (
                    <li key={`${copy}-${it.key}`}
                      className={`logo-tile grid h-24 w-52 shrink-0 place-items-center rounded-2xl border bg-white px-6 sm:h-28 sm:w-60 ${logos.length ? 'border-line' : 'border-dashed border-line'}`}>
                      {it.node}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          ))}
        </div>
      </FadeUp>
      {logos.length === 0 && (
        <p className="shell mt-5 text-xs text-mist">Placeholder slots — they become your real client logos once the files are added.</p>
      )}
    </section>
  )
}
