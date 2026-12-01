import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, X } from 'lucide-react'
import { solutions, products } from '../../content/data'
import { SmartImage, Button } from '../ui'
import { useScroll } from '../../lib/motion'

interface DetailApi { open: (solutionId: string) => void; interest: string; setInterest: (s: string) => void }
const Ctx = createContext<DetailApi>({ open: () => {}, interest: '', setInterest: () => {} })
export const useDetail = () => useContext(Ctx)

/** Solution detail panel. Reachable by URL too: #solution-<id> */
export function DetailProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null)
  const [interest, setInterest] = useState('')
  const { stop, start } = useScroll()
  const closeBtn = useRef<HTMLButtonElement>(null)
  const lastFocus = useRef<HTMLElement | null>(null)

  const open = useCallback((sid: string) => {
    lastFocus.current = document.activeElement as HTMLElement
    setId(sid)
    try { history.replaceState(null, '', `#solution-${sid}`) } catch { /* sandboxed */ }
  }, [])
  const close = useCallback(() => {
    setId(null)
    try { history.replaceState(null, '', '#solutions') } catch { /* sandboxed */ }
    lastFocus.current?.focus?.()
  }, [])

  useEffect(() => {
    const fromHash = () => {
      const m = location.hash.match(/^#solution-(.+)$/)
      if (m && solutions.some((s) => s.id === m[1])) setId(m[1])
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  useEffect(() => {
    if (!id) return
    stop()
    document.body.style.overflow = 'hidden'
    setTimeout(() => closeBtn.current?.focus(), 50)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', key)
    return () => {
      start()
      document.body.style.overflow = ''
      window.removeEventListener('keydown', key)
    }
  }, [id, close, stop, start])

  const s = solutions.find((x) => x.id === id)
  const related = products.filter((p) => p.solution === id)

  return (
    <Ctx.Provider value={{ open, interest, setInterest }}>
      {children}
      <AnimatePresence>
        {s && (
          <motion.div className="fixed inset-0 z-[80] flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close details" className="absolute inset-0 cursor-default bg-ink/40 backdrop-blur-sm" onClick={close} tabIndex={-1} />
            <motion.aside
              role="dialog" aria-modal="true" aria-labelledby="detail-title"
              className="relative flex h-full w-full max-w-[620px] flex-col overflow-y-auto border-l border-line bg-white"
              data-lenis-prevent
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'tween', ease: [0.22, 1, 0.36, 1], duration: 0.7 }}
            >
              <div className="relative">
                <SmartImage src={s.image} alt={s.title} ratio="16/11" eager />
                <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent" />
                <button ref={closeBtn} onClick={close} aria-label="Close" className="absolute right-5 top-5 grid size-12 place-items-center rounded-full border border-line bg-white/90 backdrop-blur hover:border-ink">
                  <X className="size-5" />
                </button>
              </div>
              <div className="-mt-16 relative px-7 pb-12 sm:px-10">
                <p className="font-display text-sm font-bold text-orange">{s.no}</p>
                <h2 id="detail-title" className="display mt-2 text-4xl sm:text-5xl">{s.title}</h2>
                <p className="mt-6 text-lg leading-relaxed text-graphite">{s.detail}</p>
                <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                  {s.includes.map((i) => (
                    <li key={i} className="flex items-start gap-3 rounded-xl border border-line px-4 py-3 text-sm">
                      <Check className="mt-0.5 size-4 shrink-0 text-orange" /> {i}
                    </li>
                  ))}
                </ul>
                {related.length > 0 && (
                  <>
                    <p className="eyebrow mt-10">Popular products</p>
                    <div className="mt-4 grid grid-cols-3 gap-3">
                      {related.map((p) => (
                        <figure key={p.key}>
                          <SmartImage src={p.image} alt={p.name} ratio="4/5" className="rounded-xl" />
                          <figcaption className="mt-2 text-xs text-graphite">{p.name}</figcaption>
                        </figure>
                      ))}
                    </div>
                  </>
                )}
                <div className="mt-10">
                  <Button href="#contact" onClick={() => { setInterest(s.title); setId(null) }}>Enquire about {s.title}</Button>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}
