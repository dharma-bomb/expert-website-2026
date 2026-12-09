import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ArrowDown, Check, ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react'
import { Shell } from '../components/layout/Shell'
import { SmartImage } from '../components/ui'
import { collections, formatINR, lowestPrice, products, slugify, type Product } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { img } from '../content/content'
import { bybBranding, bybCopy, defaultBoxes, defaultCards, loadByb, type BybItem } from '../content/byb'

/* ---------- one gift card (white, rounded, photo on top, three facts, price and a round button) ---------- */
type Fact = [string, string]
function GCard({ image, title, sub, text, facts, price, selected, action }: { image?: string | null; title: string; sub?: string; text: string; facts: Fact[]; price: string; selected?: boolean; action: ReactNode }) {
  return (
    <div className={`relative flex h-full flex-col rounded-[28px] bg-white p-3 shadow-[0_18px_40px_-14px_rgba(17,17,18,.28),0_2px_6px_rgba(17,17,18,.06)] ring-1 transition-shadow ${selected ? 'ring-2 ring-orange' : 'ring-black/5'}`}>
      {selected && <span className="absolute right-5 top-5 z-10 grid size-7 place-items-center rounded-full bg-orange text-white shadow"><Check className="size-4" aria-hidden /></span>}
      {image
        ? <SmartImage src={img(image)} alt="" ratio="4/3" className="rounded-[22px]" />
        : <div className="grid aspect-[4/3] place-items-center rounded-[22px] bg-smoke text-xs text-graphite">Photo coming soon</div>}
      <div className="flex flex-1 flex-col px-2 pb-1 pt-3">
        <h3 className="line-clamp-1 font-display text-lg font-bold tracking-tight">{title}</h3>
        {sub && <p className="mt-0.5 line-clamp-1 text-xs text-graphite">{sub}</p>}
        <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-ink">Description</p>
        <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-graphite">{text}</p>
        <div className="mt-3 grid grid-cols-3 gap-1 text-center">
          {facts.map(([k, v]) => (
            <div key={k}><p className="text-[11px] text-graphite">{k}</p><p className="line-clamp-1 text-[13px] font-semibold text-orange-dark">{v}</p></div>
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between pt-3">
          <div><p className="text-[11px] text-graphite">Price (excl. GST)</p><p className="font-display text-xl font-bold">{price}</p></div>
          {action}
        </div>
      </div>
    </div>
  )
}
const RoundBtn = ({ on, label, onClick, icon }: { on?: boolean; label: string; onClick: () => void; icon?: ReactNode }) => (
  <button type="button" aria-label={label} aria-pressed={on} onClick={(e) => { e.stopPropagation(); onClick() }}
    className={`grid size-12 place-items-center rounded-full text-white transition-transform hover:scale-110 ${on ? 'bg-orange-dark' : 'bg-ink'}`}>{icon ?? (on ? <Check className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />)}</button>
)

/* ---------- the sliding stage: "flow" = side cards shrink and blur, "fan" = cards fan out like a hand ---------- */
function Stage<T>({ items, keyOf, index, setIndex, mode, label, render }: { items: T[]; keyOf: (it: T) => string; index: number; setIndex: (n: number) => void; mode: 'flow' | 'fan'; label: string; render: (it: T, centre: boolean) => ReactNode }) {
  const [w, setW] = useState(300)
  useEffect(() => { const f = () => setW(window.innerWidth < 640 ? 250 : 300); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  const drag = useRef<number | null>(null)
  const go = useCallback((n: number) => setIndex(Math.max(0, Math.min(items.length - 1, n))), [items.length, setIndex])
  const H = Math.round(w * 1.62)
  return (
    <div className="relative" role="group" aria-roledescription="carousel" aria-label={label}>
      <div className="relative mx-auto select-none overflow-x-clip outline-none" style={{ height: H + 60, perspective: 1100 }} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(index - 1); if (e.key === 'ArrowRight') go(index + 1) }}
        onPointerDown={(e) => { drag.current = e.clientX }}
        onPointerUp={(e) => { if (drag.current != null) { const dx = e.clientX - drag.current; if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1)) } drag.current = null }}
        onPointerLeave={() => { drag.current = null }}>
        {items.map((it, i) => {
          const o = i - index, a = Math.abs(o)
          const flow = { x: o * w * 0.8, y: 0, scale: o === 0 ? 1 : 0.84 - Math.min(a - 1, 2) * 0.04, rotateY: -o * 10, rotate: 0, filter: `blur(${o === 0 ? 0 : Math.min(a * 1.4, 3.5)}px)` }
          const fan = { x: o * w * 0.42, y: a * a * 12, scale: o === 0 ? 1.04 : 0.94, rotateY: 0, rotate: o * 8, filter: 'blur(0px)' }
          return (
            <motion.div key={keyOf(it)} className="absolute left-1/2 top-4 cursor-pointer" style={{ width: w, height: H, marginLeft: -w / 2, zIndex: 20 - a, transformOrigin: mode === 'fan' ? '50% 130%' : '50% 50%' }}
              animate={{ ...(mode === 'fan' ? fan : flow), opacity: a > 3 ? 0 : o === 0 ? 1 : Math.max(0.35, 1 - a * 0.22) }}
              transition={{ type: 'spring', stiffness: mode === 'fan' ? 140 : 190, damping: mode === 'fan' ? 14 : 26, mass: mode === 'fan' ? 0.9 : 1 }}
              whileHover={o === 0 ? { y: mode === 'fan' ? -14 : -8 } : undefined}
              onClick={() => o !== 0 && go(i)} aria-hidden={a > 3 ? true : undefined} {...(a > 3 ? { inert: true } : {})}>
              {render(it, o === 0)}
            </motion.div>
          )
        })}
      </div>
      {items.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-4">
          <button type="button" aria-label="Previous" onClick={() => go(index - 1)} disabled={index === 0} className="grid size-11 place-items-center rounded-full border border-line bg-white hover:border-ink disabled:opacity-30"><ChevronLeft className="size-5" /></button>
          <span className="min-w-14 text-center text-sm text-graphite">{index + 1} / {items.length}</span>
          <button type="button" aria-label="Next" onClick={() => go(index + 1)} disabled={index === items.length - 1} className="grid size-11 place-items-center rounded-full border border-line bg-white hover:border-ink disabled:opacity-30"><ChevronRight className="size-5" /></button>
        </div>
      )}
    </div>
  )
}

/* ---------- floating down arrow: bobs with a blurred trail, flies down, then the page glides to the next part ---------- */
function DownArrow({ to, ready, label }: { to: string; ready: boolean; label: string }) {
  const [fly, setFly] = useState(false)
  const press = () => {
    if (fly) return
    setFly(true)
    setTimeout(() => {
      const el = document.getElementById(to)
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' })
      setFly(false)
    }, 420)
  }
  return (
    <div className="mt-6 flex flex-col items-center gap-2">
      <button type="button" onClick={press} disabled={!ready} aria-label={label}
        className={`${ready ? 'byb-arrow bg-orange-dark' : 'bg-line'} ${fly ? 'fly' : ''} grid size-14 place-items-center rounded-full text-white shadow-lg disabled:cursor-not-allowed`}><ArrowDown className="size-6" aria-hidden /></button>
      <span className="text-xs text-graphite">{ready ? label : 'Make your pick to continue'}</span>
    </div>
  )
}

const priceText = (it: BybItem) => (it.price == null ? 'On request' : formatINR(it.price)!)
const leadText = (n: number | null) => (n == null ? 'On request' : `${n} days`)

/* ---------- filters: budget, product type, category, occasion, colour, branding, MOQ, lead time, sort ---------- */
type Filters = { q: string; budget: [number, number | null]; category: string; sub: string; type: string; occasion: string; collection: string; colours: string[]; branding: string; eco: boolean; sample: boolean; custom: boolean; best: boolean; fresh: boolean; maxLead: number | null; sort: string }
const NO_FILTERS: Filters = { q: '', budget: [0, null], category: '', sub: '', type: '', occasion: '', collection: '', colours: [], branding: '', eco: false, sample: false, custom: false, best: false, fresh: false, maxLead: null, sort: 'recommended' }
const BUDGETS: [string, number, number | null][] = [['Under ₹250', 0, 250], ['₹250 – 500', 250, 500], ['₹500 – 1,000', 500, 1000], ['₹1,000 – 2,500', 1000, 2500], ['Above ₹2,500', 2500, null]]
const LEADS: [string, number][] = [['Within 7 days', 7], ['Within 15 days', 15], ['Within 30 days', 30]]
const uniq = (a: (string | null | undefined)[]) => [...new Set(a.filter((x): x is string => !!x && !!x.trim()))].sort((x, y) => x.localeCompare(y))
const leadDays = (p: Product) => { const t = p.price_tiers.map((x) => x.lead_time_days).filter((x): x is number => x != null); return t.length ? Math.min(...t) : (p.production_lt_days ?? null) }
function optionsOf(pool: Product[]) {
  return {
    categories: uniq(pool.map((p) => p.category)), subs: (cat: string) => uniq(pool.filter((p) => !cat || p.category === cat).map((p) => p.subcategory)),
    types: uniq(pool.map((p) => p.product_type)), occasions: uniq(pool.flatMap((p) => p.occasions)),
    collections: collections.filter((c) => pool.some((p) => (p.collections || []).includes(c.slug))),
    colours: uniq(pool.flatMap((p) => p.colours)).slice(0, 14), branding: uniq(pool.flatMap((p) => p.branding_methods)),
  }
}
function applyFilters(pool: Product[], f: Filters, boxes: number) {
  const q = f.q.trim().toLowerCase()
  const out = pool.filter((p) => {
    const pr = lowestPrice(p)
    if (q && !`${p.name} ${p.sku} ${p.category || ''} ${p.subcategory || ''} ${(p.tags || []).join(' ')}`.toLowerCase().includes(q)) return false
    if (f.category && p.category !== f.category) return false
    if (f.sub && p.subcategory !== f.sub) return false
    if (f.type && p.product_type !== f.type) return false
    if (f.occasion && !p.occasions.some((o) => slugify(o) === slugify(f.occasion))) return false
    if (f.collection && !(p.collections || []).includes(f.collection)) return false
    if (f.colours.length && !f.colours.some((c) => p.colours.includes(c))) return false
    if (f.branding && !p.branding_methods.includes(f.branding)) return false
    if (f.eco && !p.eco) return false
    if (f.sample && !p.sample_available) return false
    if (f.custom && p.customization === false) return false
    if (f.best && !p.best_seller) return false
    if (f.fresh && !p.new_arrival) return false
    if (f.budget[0] > 0 || f.budget[1] != null) { if (pr == null || pr < f.budget[0] || (f.budget[1] != null && pr > f.budget[1])) return false }
    if (p.moq != null && p.moq > boxes) return false
    if (f.maxLead != null) { const l = leadDays(p); if (l == null || l > f.maxLead) return false }
    return true
  })
  const price = (p: Product) => lowestPrice(p) ?? Infinity
  if (f.sort === 'low') out.sort((a, b) => price(a) - price(b))
  else if (f.sort === 'high') out.sort((a, b) => (lowestPrice(b) ?? -1) - (lowestPrice(a) ?? -1))
  else if (f.sort === 'name') out.sort((a, b) => a.name.localeCompare(b.name))
  else if (f.sort === 'popular') out.sort((a, b) => Number(!!b.best_seller) - Number(!!a.best_seller))
  return out.slice(0, 80)
}
const Sel = ({ label, value, onChange, children }: { label: string; value: string; onChange: (v: string) => void; children: ReactNode }) => (
  <label className="block text-xs font-semibold text-graphite">{label}
    <select className="field mt-1 !py-2 text-sm font-normal text-ink" value={value} onChange={(e) => onChange(e.target.value)}>{children}</select>
  </label>
)
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`min-h-9 rounded-full border px-3.5 text-sm font-medium transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{children}</button>
)
function FilterPanel({ f, set, opts, boxes, setBoxes, open, setOpen, count, total, clear }: { f: Filters; set: (p: Partial<Filters>) => void; opts: ReturnType<typeof optionsOf>; boxes: number; setBoxes: (n: number) => void; open: boolean; setOpen: (b: boolean) => void; count: number; total: number; clear: () => void }) {
  const active = [f.q, f.category, f.sub, f.type, f.occasion, f.collection, f.branding].filter(Boolean).length + f.colours.length + [f.eco, f.sample, f.custom, f.best, f.fresh].filter(Boolean).length + (f.budget[0] > 0 || f.budget[1] != null ? 1 : 0) + (f.maxLead != null ? 1 : 0)
  const budgetKey = `${f.budget[0]}-${f.budget[1]}`
  return (
    <div className="shell mt-6">
      <div className="rounded-[28px] border border-line bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <input className="field !py-2 min-w-0 flex-1 sm:max-w-sm" placeholder="Search products, e.g. bottle, diary, hamper" value={f.q} onChange={(e) => set({ q: e.target.value })} aria-label="Search products" />
          <Sel label="" value={f.sort} onChange={(v) => set({ sort: v })}>
            <option value="recommended">Sort: Recommended</option><option value="popular">Best sellers first</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name A–Z</option>
          </Sel>
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-10 rounded-full border border-ink px-5 text-sm font-semibold">{open ? 'Hide filters' : 'Show filters'}{active ? ` (${active})` : ''}</button>
        </div>
        {open && (
          <div className="mt-5 space-y-5">
            <div>
              <p className="text-xs font-semibold text-graphite">Budget per product (excl. GST)</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Chip on={budgetKey === '0-null'} onClick={() => set({ budget: [0, null] })}>Any</Chip>
                {BUDGETS.map(([l, a, b]) => <Chip key={l} on={budgetKey === `${a}-${b}`} onClick={() => set({ budget: [a, b] })}>{l}</Chip>)}
                <span className="ml-2 inline-flex items-center gap-1 text-sm text-graphite">₹<input type="number" min={0} aria-label="Minimum budget" className="field !w-24 !py-1.5 text-sm" placeholder="Min" value={f.budget[0] || ''} onChange={(e) => set({ budget: [Math.max(0, Number(e.target.value) || 0), f.budget[1]] })} />to<input type="number" min={0} aria-label="Maximum budget" className="field !w-24 !py-1.5 text-sm" placeholder="Max" value={f.budget[1] ?? ''} onChange={(e) => set({ budget: [f.budget[0], e.target.value ? Number(e.target.value) : null] })} /></span>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Sel label="Category" value={f.category} onChange={(v) => set({ category: v, sub: '' })}><option value="">All categories</option>{opts.categories.map((c) => <option key={c}>{c}</option>)}</Sel>
              <Sel label="Sub-category" value={f.sub} onChange={(v) => set({ sub: v })}><option value="">All sub-categories</option>{opts.subs(f.category).map((c) => <option key={c}>{c}</option>)}</Sel>
              <Sel label="Product type" value={f.type} onChange={(v) => set({ type: v })}><option value="">All types</option>{opts.types.map((c) => <option key={c}>{c}</option>)}</Sel>
              <Sel label="Occasion" value={f.occasion} onChange={(v) => set({ occasion: v })}><option value="">Any occasion</option>{opts.occasions.map((c) => <option key={c}>{c}</option>)}</Sel>
              <Sel label="Collection" value={f.collection} onChange={(v) => set({ collection: v })}><option value="">All collections</option>{opts.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Sel>
              <Sel label="Branding method" value={f.branding} onChange={(v) => set({ branding: v })}><option value="">Any method</option>{opts.branding.map((c) => <option key={c}>{c}</option>)}</Sel>
              <Sel label="Delivery time" value={f.maxLead == null ? '' : String(f.maxLead)} onChange={(v) => set({ maxLead: v ? Number(v) : null })}><option value="">Any</option>{LEADS.map(([l, n]) => <option key={n} value={n}>{l}</option>)}</Sel>
              <label className="block text-xs font-semibold text-graphite">Number of boxes you need
                <input type="number" min={1} className="field mt-1 !py-2 text-sm font-normal text-ink" value={boxes} onChange={(e) => setBoxes(Math.max(1, Number(e.target.value) || 1))} />
                <span className="mt-1 block text-[11px] font-normal">Hides products whose MOQ is higher.</span>
              </label>
            </div>
            {opts.colours.length > 0 && (
              <div><p className="text-xs font-semibold text-graphite">Colour</p>
                <div className="mt-2 flex flex-wrap gap-2">{opts.colours.map((c) => <Chip key={c} on={f.colours.includes(c)} onClick={() => set({ colours: f.colours.includes(c) ? f.colours.filter((x) => x !== c) : [...f.colours, c] })}>{c}</Chip>)}</div></div>
            )}
            <div className="flex flex-wrap gap-2">
              <Chip on={f.eco} onClick={() => set({ eco: !f.eco })}>Eco-friendly</Chip>
              <Chip on={f.custom} onClick={() => set({ custom: !f.custom })}>Can be customised</Chip>
              <Chip on={f.sample} onClick={() => set({ sample: !f.sample })}>Sample available</Chip>
              <Chip on={f.best} onClick={() => set({ best: !f.best })}>Best sellers</Chip>
              <Chip on={f.fresh} onClick={() => set({ fresh: !f.fresh })}>New arrivals</Chip>
            </div>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
          <span className="text-graphite" aria-live="polite"><b className="text-ink">{count}</b> of {total} products</span>
          {active > 0 && <button type="button" onClick={clear} className="font-semibold text-orange-dark underline">Clear all filters</button>}
        </div>
      </div>
    </div>
  )
}

function Head({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="mx-auto grid size-9 place-items-center rounded-full bg-ink text-sm font-bold text-white">{n}</span>
      <h2 className="display h-sm mt-3">{title}</h2>
      <p className="mt-2 text-graphite">{text}</p>
    </div>
  )
}

export function BybPage() {
  const [boxList, setBoxList] = useState<BybItem[]>(defaultBoxes)
  const [cardList, setCardList] = useState<BybItem[]>(defaultCards)
  const [allowed, setAllowed] = useState<string[] | null>(null)
  const [boxAt, setBoxAt] = useState(0)
  const [box, setBox] = useState<string | null>(null)
  const [prodAt, setProdAt] = useState(0)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [f, setF] = useState<Filters>(NO_FILTERS)
  const [showF, setShowF] = useState(true)
  const set = (patch: Partial<Filters>) => setF((s) => ({ ...s, ...patch }))
  const [cardAt, setCardAt] = useState(0)
  const [card, setCard] = useState<string | null>(null)   // null = not decided, 'none' = no card
  const [message, setMessage] = useState('')
  const [brand, setBrand] = useState<string[]>(['Logo on the box'])
  const [boxes, setBoxes] = useState(50)
  const [budgetBox, setBudgetBox] = useState<number | null>(null)
  const [notes, setNotes] = useState('')
  const loaded = useRef(false)

  useEffect(() => {
    if (loaded.current) return
    loaded.current = true
    loadByb().then((all) => {
      if (!all) return
      const b = all.filter((x) => x.type === 'Box'), c = all.filter((x) => x.type === 'Card'), pr = all.filter((x) => x.type === 'Product').map((x) => x.id.toUpperCase())
      if (pr.length) setAllowed(pr)
      if (b.length) { setBoxList(b); setBoxAt(0) }
      if (c.length) { setCardList(c); setCardAt(0) }
    })
  }, [])

  const pool = useMemo(() => products.filter((p) => !allowed || allowed.includes(p.sku.toUpperCase())), [allowed])
  const opts = useMemo(() => optionsOf(pool), [pool])
  const list = useMemo(() => applyFilters(pool, f, boxes), [pool, f, boxes])
  useEffect(() => { setProdAt(0) }, [f])
  const chosen = products.filter((p) => picked[p.sku])
  const perBox = chosen.reduce((s, p) => s + picked[p.sku] * (lowestPrice(p) ?? 0), 0)
  const unpriced = chosen.some((p) => lowestPrice(p) == null)
  const boxItem = boxList.find((b) => b.id === box) || null
  const cardItem = cardList.find((c) => c.id === card) || null
  const cardName = cardItem ? cardItem.name : 'No card'
  const perBoxAll = perBox + (boxItem?.price ?? 0) + (cardItem?.price ?? 0)
  const allPriced = !unpriced && boxItem?.price != null && (!cardItem || cardItem.price != null)
  const setQty = (sku: string, n: number) => setPicked((s) => { const c = { ...s }; if (n <= 0) delete c[sku]; else c[sku] = n; return c })
  const canSend = !!boxItem && chosen.length > 0

  const send = () => {
    if (!boxItem) return
    const note = [cardItem ? `Card: ${cardName}${message ? ` – "${message}"` : ''}` : '', brand.join(', '), notes].filter(Boolean).join(' | ')
    quoteList.add({ sku: 'BYB-BOX', name: `BYB custom box: ${boxItem.name} × ${boxes} boxes`, qty: boxes, branding: note })
    chosen.forEach((p) => quoteList.add({ sku: p.sku, name: `${p.name} (BYB box item)`, qty: picked[p.sku] * boxes }))
    window.location.href = '/quote/'
  }
  const jump = (id: string) => { const el = document.getElementById(id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' }) }
  const steps: [string, string, boolean][] = [['byb-box', 'Choose box', !!boxItem], ['byb-products', 'Add products', chosen.length > 0], ['byb-card', 'Select a card', card != null], ['byb-final', 'Personalise', false]]

  return (
    <Shell>
      <section className="bg-white pt-32 pb-24">
        <div className="shell text-center">
          <p className="eyebrow justify-center">BYB</p>
          <h1 className="display h-md mt-4">Build Your Box</h1>
          <p className="mx-auto mt-4 max-w-2xl text-graphite">{bybCopy.intro}</p>
          <ol className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Steps">
            {steps.map(([id, t, done], i) => (
              <li key={id}><button type="button" onClick={() => jump(id)} className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium hover:border-ink ${done ? 'border-orange text-orange-dark' : 'border-line text-graphite'}`}>
                <span className="grid size-5 place-items-center rounded-full bg-smoke text-xs">{done ? <Check className="size-3" aria-hidden /> : i + 1}</span>{t}</button></li>
            ))}
          </ol>
        </div>

        {/* filters: set what you need first */}
        <div className="mt-12">
          <p className="shell mb-1 text-center text-sm font-semibold uppercase tracking-[0.16em] text-orange">Start here</p>
          <h2 className="display h-sm text-center">Tell us what you need</h2>
          <p className="shell mx-auto mt-2 max-w-2xl text-center text-graphite">Set your budget and preferences. They narrow the products you see in step 2.</p>
          <FilterPanel f={f} set={set} opts={opts} boxes={boxes} setBoxes={setBoxes} open={showF} setOpen={setShowF} count={list.length} total={pool.length} clear={() => setF(NO_FILTERS)} />
        </div>

        {/* 1 · box */}
        <div id="byb-box" className="mt-20 scroll-mt-24">
          <Head n={1} title="Choose your box" text="Slide through the boxes and tap the round button on the one you want." />
          <div className="mt-8"><Stage items={boxList} keyOf={(b) => b.id} index={boxAt} setIndex={setBoxAt} mode="flow" label="Boxes" render={(b, c) => (
            <GCard image={b.image} title={b.name} sub={b.colour || undefined} text={b.description} selected={box === b.id}
              facts={[['Size', b.size || '—'], ['Fits', b.fits || '—'], ['Lead time', leadText(b.lead_time)]]} price={priceText(b)}
              action={<RoundBtn on={box === b.id} label={`Choose ${b.name}`} onClick={() => { if (c) setBox(b.id) }} />} />
          )} /></div>
          <DownArrow to="byb-products" ready={!!boxItem} label="Now add products" />
        </div>

        {/* 2 · products */}
        <div id="byb-products" className="mt-20 scroll-mt-24">
          <Head n={2} title="Fill it with products" text="Slide through our catalogue and add what goes in the box. Use + and − for how many of each." />
          <div className="mt-6">
            {list.length === 0 ? <p className="text-center text-graphite">No products match these filters. Try widening your budget or clearing a filter.</p> : (
              <Stage items={list} keyOf={(p) => p.sku} index={Math.min(prodAt, list.length - 1)} setIndex={setProdAt} mode="flow" label="Products" render={(p: Product, c) => {
                const n = picked[p.sku] || 0
                const lead = p.lead_time || (p.price_tiers.find((t) => t.lead_time_days != null)?.lead_time_days != null ? `${p.price_tiers.find((t) => t.lead_time_days != null)!.lead_time_days} days` : 'On request')
                return (
                  <GCard image={p.image} title={p.name} sub={p.subcategory || p.category || undefined} text={p.summary} selected={n > 0}
                    facts={[['MOQ', p.moq == null ? 'On request' : String(p.moq)], ['Lead time', lead], ['Colours', p.colours.length ? String(p.colours.length) : '—']]}
                    price={lowestPrice(p) == null ? 'On request' : formatINR(lowestPrice(p))!}
                    action={n === 0 ? <RoundBtn label={`Add ${p.name}`} onClick={() => c && setQty(p.sku, 1)} /> : (
                      <div className="flex items-center rounded-full bg-ink text-white">
                        <button type="button" aria-label={`Less ${p.name}`} onClick={(e) => { e.stopPropagation(); c && setQty(p.sku, n - 1) }} className="grid size-10 place-items-center"><Minus className="size-4" /></button>
                        <span className="min-w-5 text-center text-sm font-semibold">{n}</span>
                        <button type="button" aria-label={`More ${p.name}`} onClick={(e) => { e.stopPropagation(); c && setQty(p.sku, n + 1) }} className="grid size-10 place-items-center"><Plus className="size-4" /></button>
                      </div>)} />
                )
              }} />
            )}
          </div>
          {chosen.length > 0 && <p className="shell mt-4 text-center text-sm text-graphite">In your box: {chosen.map((p) => `${picked[p.sku]} × ${p.name}`).join(', ')}</p>}
          <DownArrow to="byb-card" ready={chosen.length > 0} label="Now pick a card" />
        </div>

        {/* 3 · card */}
        <div id="byb-card" className="mt-20 scroll-mt-24">
          <Head n={3} title="Select a card" text="Fan through the cards, choose one and write your message." />
          <div className="mt-8"><Stage items={cardList} keyOf={(b) => b.id} index={cardAt} setIndex={setCardAt} mode="fan" label="Cards" render={(c, centre) => (
            <GCard image={c.image} title={c.name} sub={c.colour || undefined} text={c.description} selected={card === c.id}
              facts={[['Size', c.size || '—'], ['Finish', c.fits || '—'], ['Lead time', leadText(c.lead_time)]]} price={priceText(c)}
              action={<RoundBtn on={card === c.id} label={`Choose ${c.name}`} onClick={() => { if (centre) setCard(c.id) }} />} />
          )} /></div>
          <div className="shell mt-4 flex flex-col items-center gap-3">
            <button type="button" onClick={() => setCard('none')} aria-pressed={card === 'none'} className={`min-h-10 rounded-full border px-5 text-sm font-medium ${card === 'none' ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`}>No card, thanks</button>
            {cardItem && (
              <label className="block w-full max-w-md text-sm font-medium">Your message
                <textarea className="field mt-2" rows={3} maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Happy Diwali from all of us at…" />
              </label>
            )}
          </div>
          <DownArrow to="byb-final" ready={card != null} label="Last step: personalise" />
        </div>

        {/* 4 · personalise + summary */}
        <div id="byb-final" className="shell mt-20 scroll-mt-24">
          <Head n={4} title="Personalise and send" text="Add your branding and how many boxes you need. We reply with a mock-up, price and lead time." />
          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
              <fieldset>
                <legend className="text-sm font-medium">Branding</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {bybBranding.map((b) => {
                    const on = brand.includes(b)
                    return <button key={b} type="button" aria-pressed={on} onClick={() => setBrand(on ? brand.filter((x) => x !== b) : [...brand, b])}
                      className={`min-h-10 rounded-full border px-4 text-sm font-medium ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}>{b}</button>
                  })}
                </div>
              </fieldset>
              <label className="block text-sm font-medium">How many boxes?
                <input type="number" min={1} className="field mt-2 w-40" value={boxes} onChange={(e) => setBoxes(Math.max(1, Number(e.target.value) || 1))} />
              </label>
              <label className="block text-sm font-medium">Anything else? (delivery date, locations, logo file by email)
                <textarea className="field mt-2" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
              <button type="button" disabled={!canSend} onClick={send} className="min-h-12 rounded-full bg-orange-dark px-8 text-sm font-semibold text-white disabled:opacity-40">
                {canSend ? 'Request quote for my box' : !boxItem ? 'Choose a box first' : 'Add at least one product'}</button>
            </div>
            <aside className="h-fit rounded-[28px] border border-line bg-smoke p-5 lg:sticky lg:top-28" aria-label="Your box">
              <h3 className="font-display text-lg font-bold">Your box</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div><dt className="text-graphite">Box</dt><dd className="font-semibold">{boxItem ? boxItem.name : <span className="font-normal text-graphite">Not chosen yet</span>}</dd></div>
                <div><dt className="text-graphite">Products</dt>
                  <dd>{chosen.length === 0 ? <span className="text-graphite">None yet</span> : <ul>{chosen.map((p) => <li key={p.sku}>{picked[p.sku]} × {p.name}</li>)}</ul>}</dd></div>
                <div><dt className="text-graphite">Card</dt><dd className="font-semibold">{card == null ? <span className="font-normal text-graphite">Not chosen yet</span> : cardName}</dd></div>
                {chosen.length > 0 && boxItem && <div><dt className="text-graphite">Estimated per box</dt><dd className="font-semibold">{allPriced ? `${formatINR(perBoxAll)} + GST` : `${formatINR(perBoxAll)} + GST, plus items on request`}</dd></div>}
              </dl>
              <label className="mt-4 block text-xs font-semibold text-graphite">Your budget per box (₹, optional)
                <input type="number" min={0} className="field mt-1 !py-2 text-sm font-normal text-ink" value={budgetBox ?? ''} onChange={(e) => setBudgetBox(e.target.value ? Number(e.target.value) : null)} />
              </label>
              {budgetBox != null && chosen.length > 0 && boxItem && (
                <p className={`mt-2 text-sm font-semibold ${perBoxAll <= budgetBox ? 'text-[#166534]' : 'text-[#b42318]'}`}>{perBoxAll <= budgetBox ? `${formatINR(budgetBox - perBoxAll)} left in budget` : `${formatINR(perBoxAll - budgetBox)} over budget`}</p>
              )}
              <p className="mt-4 text-xs text-graphite">Branding and packing are quoted by our team. Prices exclude GST. This is a request, not an order.</p>
            </aside>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {bybCopy.why.map((w) => (
              <div key={w.t}><h2 className="font-display font-bold">{w.t}</h2><p className="mt-2 text-sm text-graphite">{w.d}</p></div>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  )
}
