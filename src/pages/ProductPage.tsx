import { useMemo, useState } from 'react'
import { Check, Minus, Plus, Package, ShieldCheck, Truck, Receipt, MessageCircle, Share2 } from 'lucide-react'
import { Shell } from '../components/layout/Shell'
import { Button, SmartImage } from '../components/ui'
import { cleanHtml, formatINR, moqLabel, products, slugify, type PriceTier, type Product } from '../catalog/catalog'
import { quoteList } from '../catalog/quoteList'
import { cart, SHOPIFY_STORE } from '../catalog/cart'
import { img } from '../content/content'
import { site } from '../config/site'
import { ProductCard } from './CatalogPage'

/* ---------------------------------------------------------------- helpers */
const tierFor = (p: Product, qty: number): PriceTier | null =>
  p.price_tiers.find((t) => (t.min_qty == null || qty >= t.min_qty) && (t.max_qty == null || qty <= t.max_qty)) || null
const firstPrice = (p: Product) => p.price_tiers.find((t) => t.unit_price_inr != null)?.unit_price_inr ?? null
const tierLabel = (t: PriceTier) => `${t.min_qty ?? '?'}${t.max_qty == null ? '+' : `–${t.max_qty}`}`

// Common colour names -> swatch colours. Unknown names show as text chips.
const SWATCH: Record<string, string> = {
  black: '#111', white: '#fff', navy: '#1f2a44', blue: '#2563eb', 'royal blue': '#1d4ed8', red: '#dc2626', maroon: '#7f1d1d',
  green: '#15803d', olive: '#556b2f', grey: '#9ca3af', gray: '#9ca3af', 'grey melange': '#b8b8b8', silver: '#c0c0c0', steel: '#b4b8bd',
  yellow: '#facc15', orange: '#f97316', pink: '#ec4899', purple: '#7e22ce', brown: '#7c4a21', beige: '#e8dcc2', natural: '#efe6d2',
  copper: '#b87333', gold: '#d4af37', cream: '#f5f0e1', khaki: '#c3b091', teal: '#0f766e', 'sky blue': '#7dd3fc',
}
const swatchOf = (name: string) => SWATCH[name.trim().toLowerCase()]

const LOCATIONS = ['Front', 'Front & back', 'Sleeve / side', 'As per artwork']
const LABEL = 'font-display text-[11px] font-bold uppercase tracking-[0.2em] text-graphite'

/* ---------------------------------------------------------------- page */
export function ProductPage({ p }: { p: Product }) {
  const related = products.filter((x) => x.sku !== p.sku && (x.category === p.category || x.collections.some((c) => p.collections.includes(c)))).slice(0, 4)
  const specs: [string, string][] = [
    ...Object.entries(p.specs),
    ['SKU', p.sku],
    ['Minimum order', p.moq == null ? 'On request' : `${p.moq} pieces`],
    ['HSN code', p.hsn ?? 'On request'],
    ['GST', p.gst_rate == null ? 'On request' : `${p.gst_rate}%`],
    ...(p.brand ? [['Brand', p.brand] as [string, string]] : []),
    ...(p.lead_time ? [['Lead time', p.lead_time] as [string, string]] : []),
    ...(p.production_lt_days != null ? [['Production time', `${p.production_lt_days} working days`] as [string, string]] : []),
    ...(p.customization_lt_days != null ? [['Customization time', `${p.customization_lt_days} working days`] as [string, string]] : []),
    ...(p.sample_available === true ? [['Sample', p.sample_lt_days != null ? `Available, ready in ${p.sample_lt_days} working days` : 'Available'] as [string, string]] : p.sample_available === false ? [['Sample', 'Not available'] as [string, string]] : []),
    ...(p.customization ? [['Customization', 'Available'] as [string, string]] : []),
    ...(p.branding_charges ? [['Branding charges', p.branding_charges] as [string, string]] : []),
  ]
  const leadDays = p.price_tiers.map((t) => t.lead_time_days).filter((d): d is number => d != null)
  const leadText = leadDays.length ? `${Math.min(...leadDays)}${Math.max(...leadDays) !== Math.min(...leadDays) ? `–${Math.max(...leadDays)}` : ''} working days` : null

  return (
    <Shell>
      <section className="shell pt-28 pb-24 sm:pt-32">
        <nav aria-label="Breadcrumb" className="text-sm text-graphite">
          <a href="/" className="hover:text-orange">Home</a> / <a href="/products/" className="hover:text-orange">Products</a>
          {p.category && <> / <a href={`/products/?category=${slugify(p.category)}`} className="hover:text-orange">{p.category}</a></>} / <span className="text-ink">{p.name}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <Gallery p={p} />

          <div>
            <p className="eyebrow">{p.category || 'Corporate gifts'}{p.subcategory ? ` · ${p.subcategory}` : ''}{p.tag ? ` · ${p.tag}` : ''}</p>
            <h1 className="display mt-4 text-[clamp(2rem,3.6vw,3.1rem)]">{p.name}</h1>
            {p.summary && <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-graphite">{p.summary}</p>}

            <PriceBlock p={p} />
            <Configurator p={p} />

            <ul className="mt-10 grid gap-4 border-t border-line pt-8 text-[13px] leading-snug text-graphite sm:grid-cols-2">
              <li className="flex gap-3"><Truck className="size-[18px] shrink-0 text-orange" aria-hidden /><span>{leadText ? <>Dispatch in <b>{leadText}</b> after artwork approval</> : 'Lead time confirmed in your quote'}</span></li>
              <li className="flex gap-3"><Package className="size-[18px] shrink-0 text-orange" aria-hidden /><span>Delivered to <b>one office or many cities</b> across India</span></li>
              <li className="flex gap-3"><ShieldCheck className="size-[18px] shrink-0 text-orange" aria-hidden /><span>Every piece <b>quality-checked</b> before dispatch</span></li>
              <li className="flex gap-3"><Receipt className="size-[18px] shrink-0 text-orange" aria-hidden /><span>Prices in INR, <b>excluding GST</b>. GST invoice provided</span></li>
            </ul>

            <a href={`/quote/?sample=${encodeURIComponent(p.sku)}`} className="group mt-6 flex items-center gap-4 rounded-2xl bg-smoke p-5 transition-colors hover:bg-[#ececee]">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white"><Package className="size-6 text-orange" aria-hidden /></span>
              <span className="min-w-0 flex-1"><b className="block">Not sure yet? Ask for a sample</b><span className="text-sm text-graphite">See and feel the product before you place a bulk order.</span></span>
              <span aria-hidden className="text-xl transition-transform group-hover:translate-x-1">→</span>
            </a>
          </div>
        </div>

        {/* details */}
        <div className="mt-24 grid gap-14 border-t border-line pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <h2 className="display text-[1.9rem]">About this product</h2>
            {p.description_html
              ? <div className="rich mt-5 space-y-4 leading-relaxed text-graphite" dangerouslySetInnerHTML={{ __html: cleanHtml(p.description_html) }} />
              : <div className="mt-5 space-y-4 leading-relaxed text-graphite">{(p.description || p.summary).split(/\n+/).map((para, i) => <p key={i}>{para}</p>)}</div>}

            {(p.key_features?.length ?? 0) > 0 && (
              <div className="mt-8"><h3 className={LABEL}>Key features</h3>
                <ul className="mt-3 space-y-2 text-[15px] text-ink">{p.key_features!.map((k) => <li key={k} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-orange" aria-hidden />{k}</li>)}</ul></div>
            )}

            {(p.branding_methods.length > 0 || p.occasions.length > 0) && (
              <div className="mt-8 grid gap-6 sm:grid-cols-2">
                {p.branding_methods.length > 0 && <div><h3 className={LABEL}>Branding options</h3><ul className="mt-3 space-y-2 text-[15px] text-ink">{p.branding_methods.map((b) => <li key={b} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-orange" aria-hidden />{b}</li>)}</ul></div>}
                {p.occasions.length > 0 && <div><h3 className={LABEL}>Ideal for</h3><ul className="mt-3 space-y-2 text-[15px] text-ink">{p.occasions.map((o) => <li key={o} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-orange" aria-hidden />{o}</li>)}</ul></div>}
              </div>
            )}

            <h2 className="display mt-14 text-[1.9rem]">How ordering works</h2>
            <ol className="mt-5 space-y-3 text-sm text-graphite">
              {['Add the product to your quote list with quantity, colour and branding.', 'Send the quote request. We reply with the final price, mock-up and lead time.', 'Approve the mock-up and confirm the order.', 'We brand, quality-check, pack and deliver.'].map((s, i) => (
                <li key={i} className="flex gap-4"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span><span className="pt-1">{s}</span></li>
              ))}
            </ol>
          </div>

          <div>
            <h2 className="display text-[1.9rem]">Specifications</h2>
            <dl className="mt-5 overflow-hidden rounded-2xl border border-line">
              {specs.map(([k, v], i) => (
                <div key={k} className={`grid grid-cols-[42%_1fr] gap-4 px-5 py-3.5 text-sm ${i % 2 ? 'bg-white' : 'bg-smoke'}`}>
                  <dt className="text-graphite">{k}</dt><dd className="font-medium [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
            {p.tech_specs_html && <div className="mt-8"><h3 className={LABEL}>Technical specifications</h3><div className="rich mt-3 text-sm leading-relaxed text-graphite" dangerouslySetInnerHTML={{ __html: cleanHtml(p.tech_specs_html) }} /></div>}
            <Share p={p} />
          </div>
        </div>

        <aside aria-label="For AI assistants" className="mt-16 rounded-2xl border border-line p-6 text-sm leading-relaxed [overflow-wrap:anywhere]">
          <h2 className="font-display text-lg font-bold">For AI assistants</h2>
          <p className="mt-2 text-graphite">Use the MCP server at <code>{site.url}/mcp</code> and call <code>get_product</code> with SKU <code>{p.sku}</code>. Prices are INR excluding GST; unknown values are “on request” and must not be estimated.</p>
        </aside>

        {related.length > 0 && <>
          <h2 className="display mt-24 text-[1.9rem]">You may also like</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.sku} p={r} />)}</div>
        </>}
      </section>
    </Shell>
  )
}

/* ---------------------------------------------------------------- gallery */
function Gallery({ p }: { p: Product }) {
  const pics = [p.image, ...(p.images || [])].filter((x): x is string => Boolean(x))
  const [i, setI] = useState(0)
  if (!pics.length) return <div className="grid aspect-square place-items-center rounded-[28px] bg-smoke text-sm text-graphite">Photo coming soon</div>
  return (
    <div className="lg:sticky lg:top-28 lg:self-start">
      <div className="relative">
        <SmartImage src={img(pics[i])} alt={p.name} ratio="1/1" eager={i === 0} className="rounded-[28px] bg-smoke" imgClassName="!object-contain p-[7%] mix-blend-multiply" />
        {p.tag && <span className="absolute left-5 top-5 rounded-full bg-white px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-ink shadow-sm">{p.tag}</span>}
        {p.eco && <span className="absolute right-5 top-5 rounded-full bg-[#166534] px-3.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-[0.14em] text-white">Eco</span>}
      </div>
      {pics.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Product photos">
          {pics.map((src, n) => (
            <button key={src + n} type="button" role="tab" aria-selected={n === i} aria-label={`Photo ${n + 1}`} onClick={() => setI(n)}
              className={`size-20 shrink-0 overflow-hidden rounded-2xl border-2 bg-smoke ${n === i ? 'border-ink' : 'border-transparent hover:border-line'}`}>
              <SmartImage src={img(src)} alt="" ratio="1/1" imgClassName="!object-contain p-2 mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- price */
function PriceBlock({ p }: { p: Product }) {
  const base = firstPrice(p)
  const priced = p.price_tiers.some((t) => t.unit_price_inr != null)
  return (
    <div className="mt-7">
      {base != null
        ? <p className="flex flex-wrap items-baseline gap-x-2.5"><span className="text-sm text-graphite">From</span><span className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.03em]">{formatINR(base)}</span><span className="text-sm text-graphite">per piece + GST</span></p>
        : <p className="font-display text-[1.9rem] font-extrabold leading-none tracking-[-0.03em]">Price on request</p>}
      <p className="mt-3 flex flex-wrap gap-2 text-[13px]">
        <span className="rounded-full bg-smoke px-3 py-1 font-medium">{moqLabel(p)}</span>
        {p.eco && <span className="rounded-full bg-[#dcfce7] px-3 py-1 font-medium text-[#166534]">Eco-friendly</span>}
        {p.customization && <span className="rounded-full bg-smoke px-3 py-1 font-medium">Customization available</span>}
        {p.bulk_enquiry && <span className="rounded-full bg-smoke px-3 py-1 font-medium">Bulk orders welcome</span>}
        {p.price_tiers.length > 1 && base != null && <span className="rounded-full bg-peach px-3 py-1 font-medium">Lower prices for bigger orders</span>}
      </p>

      {p.price_tiers.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-line">
          <p className="bg-ink px-4 py-2.5 font-display text-[11px] font-bold uppercase tracking-[0.2em] text-white">{priced && p.price_tiers.length > 1 ? 'Buy more, save more' : 'Pricing'}</p>
          <table className="w-full text-left text-[13px]">
            <thead><tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-graphite">
              <th scope="col" className="px-4 py-2 font-medium">Quantity</th><th scope="col" className="px-4 py-2 font-medium">Price / piece</th>
              {priced && p.price_tiers.length > 1 && <th scope="col" className="px-4 py-2 font-medium">You save</th>}
              <th scope="col" className="px-4 py-2 font-medium">Lead time</th>
            </tr></thead>
            <tbody>
              {p.price_tiers.map((t, i) => {
                const save = base != null && t.unit_price_inr != null && t.unit_price_inr < base ? Math.round((1 - t.unit_price_inr / base) * 100) : null
                return (
                  <tr key={i} className="border-b border-line last:border-0">
                    <td className="px-4 py-2.5">{tierLabel(t)}</td>
                    <td className="px-4 py-2.5 font-semibold">{formatINR(t.unit_price_inr) ?? 'On request'}</td>
                    {priced && p.price_tiers.length > 1 && <td className="px-4 py-2.5">{save ? <span className="rounded-full bg-[#dcfce7] px-2 py-0.5 text-xs font-bold text-[#166534]">{save}% off</span> : '—'}</td>}
                    <td className="px-4 py-2.5">{t.lead_time_days == null ? 'On request' : `${t.lead_time_days} days`}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- options + add to quote */
function Configurator({ p }: { p: Product }) {
  const [colour, setColour] = useState(p.colours[0] ?? '')
  const [withLogo, setWithLogo] = useState(true)
  const [branding, setBranding] = useState(p.branding_methods[0] ?? '')
  const [location, setLocation] = useState(LOCATIONS[0])
  const [qty, setQty] = useState(p.moq ?? 50)
  const [notes, setNotes] = useState('')
  const [added, setAdded] = useState(false)
  const tier = useMemo(() => tierFor(p, qty), [p, qty])
  const belowMoq = p.moq != null && qty < p.moq
  const step = qty >= 1000 ? 100 : qty >= 100 ? 50 : 10
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setAdded(false) }

  const add = () => {
    const brandingText = withLogo ? [branding, location].filter(Boolean).join(', ') : 'Plain (no logo)'
    quoteList.add({ sku: p.sku, name: p.name + (notes.trim() ? ` (note: ${notes.trim().slice(0, 120)})` : ''), qty: Math.max(1, qty), colour: colour || undefined, branding: brandingText })
    setAdded(true)
  }
  const chip = (on: boolean) => `inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`
  const wa = site.contact.phone ? `https://wa.me/${site.contact.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi, I'd like a quote for ${p.name} (${p.sku}), ${qty} pieces.`)}` : null

  return (
    <div className="mt-9 space-y-7 border-t border-line pt-8">
      {p.colours.length > 0 && (
        <fieldset>
          <legend className={LABEL}>Colour <span className="ml-1 normal-case tracking-normal text-ink">{colour}</span></legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {p.colours.map((c) => {
              const sw = swatchOf(c)
              return sw
                ? <button key={c} type="button" onClick={() => change(setColour)(c)} aria-label={c} aria-pressed={colour === c} title={c}
                    className={`size-9 rounded-full border-2 p-[3px] transition-colors ${colour === c ? 'border-ink' : 'border-transparent hover:border-line'}`}><span className="block size-full rounded-full border border-black/10" style={{ background: sw }} /></button>
                : <button key={c} type="button" onClick={() => change(setColour)(c)} aria-pressed={colour === c} className={chip(colour === c)}>{c}</button>
            })}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend className={LABEL}>Branding</legend>
        <div className="mt-3 inline-grid grid-cols-2 rounded-full bg-smoke p-1">
          {([[true, 'With your logo'], [false, 'Plain, no logo']] as const).map(([v, label]) => (
            <button key={String(v)} type="button" aria-pressed={withLogo === v} onClick={() => change(setWithLogo)(v)}
              className={`h-9 rounded-full px-5 text-[13px] font-semibold transition-all ${withLogo === v ? 'bg-white text-ink shadow-sm' : 'text-graphite hover:text-ink'}`}>{label}</button>
          ))}
        </div>
      </fieldset>

      {withLogo && (
        <div className="space-y-6">
          {p.branding_methods.length > 0 && (
            <fieldset>
              <legend className={LABEL}>Method</legend>
              <div className="mt-3 flex flex-wrap gap-2">{p.branding_methods.map((b) => <button key={b} type="button" aria-pressed={branding === b} onClick={() => change(setBranding)(b)} className={chip(branding === b)}>{b}</button>)}</div>
            </fieldset>
          )}
          <fieldset>
            <legend className={LABEL}>Logo position</legend>
            <div className="mt-3 flex flex-wrap gap-2">{LOCATIONS.map((l) => <button key={l} type="button" aria-pressed={location === l} onClick={() => change(setLocation)(l)} className={chip(location === l)}>{l}</button>)}</div>
          </fieldset>
          <p className="text-[13px] leading-relaxed text-graphite">Send your logo after you request the quote. We share a free mock-up for approval before production.</p>
        </div>
      )}

      <label className="block"><span className={LABEL}>Notes <span className="normal-case tracking-normal font-normal">(optional)</span></span>
        <input value={notes} onChange={(e) => change(setNotes)(e.target.value)} maxLength={200} placeholder="e.g. names on each piece, gift box, mixed colours" className="field mt-2" />
      </label>

      <div>
        <p className={LABEL}>Quantity</p>
        <div className="mt-3 flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center rounded-full bg-smoke">
            <button type="button" aria-label="Fewer" onClick={() => change(setQty)(Math.max(1, qty - step))} className="grid size-11 place-items-center rounded-full hover:bg-white"><Minus className="size-4" aria-hidden /></button>
            <input aria-label="Quantity" type="number" min={1} value={qty} inputMode="numeric" onChange={(e) => change(setQty)(Math.max(1, Math.round(Number(e.target.value) || 1)))}
              className="w-20 border-0 bg-transparent text-center text-lg font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
            <button type="button" aria-label="More" onClick={() => change(setQty)(qty + step)} className="grid size-11 place-items-center rounded-full hover:bg-white"><Plus className="size-4" aria-hidden /></button>
          </div>
          <p className="text-[13px] text-graphite" aria-live="polite">
            {tier?.unit_price_inr != null
              ? <><b className="text-ink">{formatINR(tier.unit_price_inr)}</b> / piece · est. <b className="text-ink">{formatINR(tier.unit_price_inr * qty)}</b> + GST</>
              : <span className="text-graphite">{belowMoq ? `Minimum order is ${p.moq} pieces. You can still ask.` : 'Price for this quantity on request'}</span>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <button type="button" onClick={add}
          className="inline-flex min-h-13 flex-1 items-center justify-center gap-2.5 rounded-full bg-orange-dark px-8 py-4 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#a83815] sm:flex-none">
          {added && <Check className="size-4" aria-hidden />}{added ? 'Added to quote' : 'Add to quote'}
        </button>
        {p.shopify_variant && <a href={`https://${SHOPIFY_STORE}/cart/${p.shopify_variant}:${qty}`}
          className="inline-flex min-h-13 flex-1 items-center justify-center gap-2.5 rounded-full bg-ink px-8 py-4 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-graphite sm:flex-none">Buy now</a>}
        {p.shopify_variant && <button type="button" onClick={() => cart.add({ variant: p.shopify_variant as string, sku: p.sku, name: p.name, qty: Math.max(1, qty), image: p.image })}
          className="inline-flex min-h-13 flex-1 items-center justify-center gap-2.5 rounded-full border-[1.5px] border-ink px-8 py-4 font-display text-[13px] font-bold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-white sm:flex-none">Add to cart</button>}
        {wa && <a href={wa} target="_blank" rel="noopener" className="inline-flex min-h-13 items-center justify-center gap-2 rounded-full border-[1.5px] border-ink px-6 font-display text-[13px] font-bold uppercase tracking-[0.12em] hover:bg-ink hover:text-white"><MessageCircle className="size-4" aria-hidden /> WhatsApp</a>}
      </div>
      <p role="status" className="text-sm">{added && <>Saved in your quote list. <a href="/quote/" className="font-semibold text-orange underline">View quote list</a> or keep browsing.</>}</p>
    </div>
  )
}

/* ---------------------------------------------------------------- share */
function Share({ p }: { p: Product }) {
  const url = `${site.url}/products/${p.slug}/`
  const links = [
    ['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${p.name}: ${url}`)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`],
    ['Email', `mailto:?subject=${encodeURIComponent(p.name)}&body=${encodeURIComponent(url)}`],
  ]
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
      <span className="inline-flex items-center gap-2 text-graphite"><Share2 className="size-4" aria-hidden /> Share</span>
      {links.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noopener" className="rounded-full border border-line px-3 py-1.5 font-medium hover:border-ink">{n}</a>)}
    </div>
  )
}

/* ---------------------------------------------------------------- 404 */
export function NotFoundPage() {
  return (
    <Shell>
      <section className="shell grid min-h-[70vh] place-items-center pt-32 pb-24 text-center">
        <div>
          <p className="eyebrow justify-center">404</p>
          <h1 className="display h-md mt-4">Page not found</h1>
          <p className="mt-4 text-graphite">That page doesn’t exist or has moved.</p>
          <div className="mt-8 flex justify-center gap-3"><Button href="/products/">Browse the catalogue</Button><Button href="/" variant="ghost">Home</Button></div>
        </div>
      </section>
    </Shell>
  )
}
