import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { Shell } from '../components/layout/Shell'
import { Button, SmartImage } from '../components/ui'
import { categories, formatINR, lowestPrice, products } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { img } from '../content/content'
import { bybBranding, bybCopy, bybSteps, defaultBoxes, defaultCards, loadByb, type BybItem } from '../content/byb'


const FONT: Record<string, string> = { Serif: 'Georgia, "Times New Roman", serif', Sans: 'Inter, system-ui, sans-serif', Script: '"Brush Script MT", "Segoe Script", cursive' }
const POS: Record<string, string> = { Top: 'items-start pt-[14%]', Middle: 'items-center', Bottom: 'items-end pb-[14%]' }

function Specs({ it }: { it: BybItem }) {
  const rows = [['Size', it.size], ['Material', it.material], ['Colour', it.colour], [it.type === 'Box' ? 'Fits' : 'Finish', it.fits],
    ['MOQ', it.moq == null ? 'On request' : `${it.moq} units`], ['Lead time', it.lead_time == null ? 'On request' : `${it.lead_time} working days`]].filter(([, v]) => v)
  return <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-graphite">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
}
const priceText = (it: BybItem) => (it.price == null ? 'Price on request' : `${formatINR(it.price)} / unit + GST`)

function Thumb({ it }: { it: BybItem }) {
  return it.image
    ? <SmartImage src={img(it.image)} alt={it.name} ratio="4/3" className="rounded-xl" />
    : <div className="grid aspect-[4/3] place-items-center rounded-xl bg-white text-xs text-graphite">Photo coming soon</div>
}

/** The card with the visitor's message written on it. */
function CardMockup({ card, message }: { card: BybItem; message: string }) {
  return (
    <div className="relative mx-auto aspect-[5/7] w-full max-w-[300px] overflow-hidden rounded-xl shadow-xl ring-1 ring-black/10" style={{ background: card.image ? '#fff' : 'linear-gradient(135deg,#fffdf7,#f1eadb)' }} data-testid="card-mockup">
      {card.image && <img src={img(card.image)} alt="" className="absolute inset-0 size-full object-cover" />}
      <div className={`absolute inset-0 flex justify-center px-[12%] ${POS[card.text_pos] || POS.Middle}`}>
        <p className="whitespace-pre-line break-words text-center text-[clamp(14px,2.2vw,20px)] leading-snug" style={{ color: card.text_color || '#2a2a2a', fontFamily: FONT[card.text_style] || FONT.Serif }}>
          {message || 'Your message will appear here'}
        </p>
      </div>
    </div>
  )
}

/** Draws the card with the message on a canvas and downloads it as a PNG. */
async function downloadMockup(card: BybItem, message: string) {
  const W = 1000, H = 1400, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, '#fffdf7'); grad.addColorStop(1, '#f1eadb'); g.fillStyle = grad; g.fillRect(0, 0, W, H)
  if (card.image) {
    try {
      const im = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = img(card.image) })
      const k = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k)
    } catch { /* keep the paper background */ }
  }
  g.fillStyle = card.text_color || '#2a2a2a'; g.textAlign = 'center'; g.textBaseline = 'middle'
  const size = 64; g.font = `${size}px ${FONT[card.text_style] || FONT.Serif}`
  const lines: string[] = []
  for (const para of (message || '').split('\n')) {
    let cur = ''
    for (const w of para.split(' ')) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > W * 0.76 && cur) { lines.push(cur); cur = w } else cur = t }
    lines.push(cur)
  }
  const lh = size * 1.35, total = lines.length * lh
  const y0 = card.text_pos === 'Top' ? H * 0.16 : card.text_pos === 'Bottom' ? H * 0.84 - total : (H - total) / 2
  lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh + lh / 2))
  const a = document.createElement('a'); a.download = 'my-card-mockup.png'
  try { a.href = c.toDataURL('image/png') } catch { return false }
  a.click(); return true
}

export function BybPage() {
  const [step, setStep] = useState(0)
  const [boxList, setBoxList] = useState<BybItem[]>(defaultBoxes)
  const [cardList, setCardList] = useState<BybItem[]>(defaultCards)
  const [box, setBox] = useState(defaultBoxes[0].id)
  const [dlFail, setDlFail] = useState(false)
  const loaded = useRef(false)
  useEffect(() => {
    if (loaded.current) return
    loaded.current = true
    loadByb().then((all) => {
      if (!all) return
      const b = all.filter((x) => x.type === 'Box'), c = all.filter((x) => x.type === 'Card')
      if (b.length) { setBoxList(b); setBox(b[0].id) }
      if (c.length) { setCardList(c) }
    })
  }, [])
  const [picked, setPicked] = useState<Record<string, number>>({})
  const [cat, setCat] = useState('')
  const [q, setQ] = useState('')
  const [card, setCard] = useState('none')
  const [message, setMessage] = useState('')
  const [brand, setBrand] = useState<string[]>(['Logo on the box'])
  const [boxes, setBoxes] = useState(50)
  const [notes, setNotes] = useState('')

  const list = useMemo(() => products.filter((p) => (!cat || p.category === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase()))).slice(0, 60), [cat, q])
  const chosen = products.filter((p) => picked[p.sku])
  const perBox = chosen.reduce((s, p) => s + picked[p.sku] * (lowestPrice(p) ?? 0), 0)
  const unpriced = chosen.some((p) => lowestPrice(p) == null)
  const boxItem = boxList.find((b) => b.id === box) || boxList[0]
  const cardItem = cardList.find((c) => c.id === card) || null
  const boxName = boxItem.name
  const cardName = cardItem ? cardItem.name : 'No card'
  const perBoxAll = perBox + (boxItem.price ?? 0) + (cardItem?.price ?? 0)
  const allPriced = !unpriced && boxItem.price != null && (!cardItem || cardItem.price != null)
  const setQty = (sku: string, n: number) => setPicked((s) => { const c = { ...s }; if (n <= 0) delete c[sku]; else c[sku] = n; return c })
  const canNext = step === 1 ? chosen.length > 0 : true

  const send = () => {
    const note = [cardItem ? `Card: ${cardName}${message ? ` – "${message}"` : ''}` : '', brand.join(', '), notes].filter(Boolean).join(' | ')
    quoteList.add({ sku: 'BYB-BOX', name: `BYB custom box: ${boxName} × ${boxes} boxes`, qty: boxes, branding: note })
    chosen.forEach((p) => quoteList.add({ sku: p.sku, name: `${p.name} (BYB box item)`, qty: picked[p.sku] * boxes }))
    window.location.href = '/quote/'
  }

  return (
    <Shell>
      <section className="shell pt-32 pb-16">
        <p className="eyebrow">BYB</p>
        <h1 className="display h-md mt-4">Build Your Box</h1>
        <p className="mt-4 max-w-2xl text-graphite">{bybCopy.intro}</p>

        <ol className="mt-8 flex flex-wrap gap-2" aria-label="Steps">
          {bybSteps.map((s, i) => (
            <li key={s}>
              <button type="button" onClick={() => i <= step && setStep(i)} aria-current={i === step ? 'step' : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium ${i === step ? 'border-ink bg-ink text-white' : i < step ? 'border-orange text-orange-dark' : 'border-line text-graphite'}`}>
                <span className="grid size-5 place-items-center rounded-full bg-white/20 text-xs">{i < step ? <Check className="size-3" aria-hidden /> : i + 1}</span>{s}
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div>
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {boxList.map((b) => (
                  <button key={b.id} type="button" onClick={() => setBox(b.id)} aria-pressed={boxItem.id === b.id}
                    className={`rounded-2xl border p-4 text-left transition-colors ${boxItem.id === b.id ? 'border-ink bg-smoke' : 'border-line bg-white hover:border-ink'}`}>
                    <Thumb it={b} />
                    <h2 className="mt-3 font-display text-lg font-bold">{b.name}</h2>
                    <p className="mt-1 text-sm text-graphite">{b.description}</p>
                    <p className="mt-2 text-sm font-semibold">{priceText(b)}</p>
                    <Specs it={b} />
                  </button>
                ))}
              </div>
            )}

            {step === 1 && (
              <div>
                <div className="flex flex-wrap gap-3">
                  <input className="field !py-2 sm:w-64" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
                  <select className="field !py-2 sm:w-56" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
                    <option value="">All categories</option>
                    {categories.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                  {list.map((p) => {
                    const n = picked[p.sku] || 0
                    return (
                      <li key={p.sku} className={`rounded-2xl border p-3 ${n ? 'border-ink' : 'border-line'}`}>
                        {p.image ? <SmartImage src={img(p.image)} alt="" ratio="1/1" className="rounded-xl" /> : <div className="grid aspect-square place-items-center rounded-xl bg-smoke text-xs text-graphite">Photo coming soon</div>}
                        <h3 className="mt-3 line-clamp-2 text-sm font-bold">{p.name}</h3>
                        <p className="text-xs text-graphite">{lowestPrice(p) == null ? 'Price on request' : `From ${formatINR(lowestPrice(p))} + GST`}</p>
                        {n === 0 ? (
                          <button type="button" onClick={() => setQty(p.sku, 1)} className="mt-3 w-full rounded-full border border-ink py-2 text-sm font-semibold hover:bg-ink hover:text-white">Add to box</button>
                        ) : (
                          <div className="mt-3 flex items-center justify-between rounded-full border border-ink px-1">
                            <button type="button" aria-label={`Less ${p.name}`} onClick={() => setQty(p.sku, n - 1)} className="grid size-9 place-items-center"><Minus className="size-4" /></button>
                            <span className="text-sm font-semibold">{n}</span>
                            <button type="button" aria-label={`More ${p.name}`} onClick={() => setQty(p.sku, n + 1)} className="grid size-9 place-items-center"><Plus className="size-4" /></button>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
                {list.length === 0 && <p className="mt-6 text-graphite">No products match. Try another search.</p>}
              </div>
            )}

            {step === 2 && (
              <div className="grid gap-8 md:grid-cols-[1fr_300px]">
                <div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <button type="button" onClick={() => setCard('none')} aria-pressed={card === 'none'}
                      className={`grid min-h-32 place-items-center rounded-2xl border p-5 text-center ${card === 'none' ? 'border-ink bg-smoke' : 'border-line bg-white hover:border-ink'}`}>
                      <span className="font-display font-bold">No card</span>
                    </button>
                    {cardList.map((c) => (
                      <button key={c.id} type="button" onClick={() => setCard(c.id)} aria-pressed={card === c.id}
                        className={`rounded-2xl border p-4 text-left ${card === c.id ? 'border-ink bg-smoke' : 'border-line bg-white hover:border-ink'}`}>
                        {c.image ? <SmartImage src={img(c.image)} alt={c.name} ratio="5/4" className="rounded-xl" /> : <div className="grid aspect-[5/4] place-items-center rounded-xl bg-white text-xs text-graphite">Photo coming soon</div>}
                        <h2 className="mt-3 font-display font-bold">{c.name}</h2>
                        <p className="mt-1 text-sm text-graphite">{c.description}</p>
                        <p className="mt-2 text-sm font-semibold">{priceText(c)}</p>
                        <Specs it={c} />
                      </button>
                    ))}
                  </div>
                  {cardItem && (
                    <label className="mt-6 block text-sm font-medium">Your message
                      <textarea className="field mt-2" rows={4} maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Happy Diwali from all of us at…" />
                    </label>
                  )}
                </div>
                {cardItem && (
                  <div>
                    <p className="mb-3 text-sm font-medium">Card mock-up</p>
                    <CardMockup card={cardItem} message={message} />
                    <button type="button" onClick={async () => setDlFail(!(await downloadMockup(cardItem, message)))} className="mt-4 w-full rounded-full border border-ink py-2 text-sm font-semibold hover:bg-ink hover:text-white">Download mock-up image</button>
                    {dlFail && <p className="mt-2 text-xs text-graphite">Could not create the image here. Take a screenshot instead; our team also sends a proof.</p>}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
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
              </div>
            )}

            <div className="mt-8 flex gap-3">
              {step > 0 && <button type="button" onClick={() => setStep(step - 1)} className="min-h-11 rounded-full border border-line px-6 text-sm font-semibold hover:border-ink">Back</button>}
              {step < 3
                ? <button type="button" disabled={!canNext} onClick={() => setStep(step + 1)} className="min-h-11 rounded-full bg-ink px-8 text-sm font-semibold text-white disabled:opacity-40">{step === 1 && !canNext ? 'Add at least one product' : 'Next'}</button>
                : <button type="button" onClick={send} className="min-h-11 rounded-full bg-orange-dark px-8 text-sm font-semibold text-white">Request quote for my box</button>}
            </div>
          </div>

          <aside className="h-fit rounded-2xl border border-line bg-smoke p-5 lg:sticky lg:top-28" aria-label="Your box">
            <h2 className="font-display text-lg font-bold">Your box</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-graphite">Box</dt><dd className="font-semibold">{boxName}</dd></div>
              <div><dt className="text-graphite">Products</dt>
                <dd>{chosen.length === 0 ? <span className="text-graphite">None yet</span> : <ul>{chosen.map((p) => <li key={p.sku}>{picked[p.sku]} × {p.name}</li>)}</ul>}</dd></div>
              <div><dt className="text-graphite">Card</dt><dd className="font-semibold">{cardName}</dd></div>
              {boxItem.image && <div><SmartImage src={img(boxItem.image)} alt="" ratio="4/3" className="rounded-lg" /></div>}
              {chosen.length > 0 && <div><dt className="text-graphite">Estimated per box</dt><dd className="font-semibold">{allPriced ? `${formatINR(perBoxAll)} + GST` : `${formatINR(perBoxAll)} + GST, plus items on request`}</dd></div>}
            </dl>
            <p className="mt-4 text-xs text-graphite">Branding and packing are quoted by our team. Prices exclude GST. This is a request, not an order.</p>
          </aside>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {bybCopy.why.map((w) => (
            <div key={w.t}><h2 className="font-display font-bold">{w.t}</h2><p className="mt-2 text-sm text-graphite">{w.d}</p></div>
          ))}
        </div>
        <p className="mt-10 text-sm text-graphite">Prefer to talk it through? <Button href="/#contact" variant="ghost">Contact us</Button></p>
      </section>
    </Shell>
  )
}
