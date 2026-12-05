import { ArrowRight, Check } from 'lucide-react'
import { Shell } from '../components/layout/Shell'
import { filterProducts, products } from '../catalog/catalog'
import { solutions } from '../content/data'
import { chennaiCopy, solutionCopy, type Faq } from '../content/seoPages'
import { ProductCard } from './CatalogPage'

const STEPS = [
  ['Tell us what you need', 'Add products to your quote list or send a short brief: quantity, budget, date and city.'],
  ['Review the quote and mock-up', 'We reply with a quote and a mock-up with your logo for approval.'],
  ['We produce and pack', 'Production starts after your approval, with quality checks before dispatch.'],
  ['Delivery', 'Delivered to your office, venue or individual addresses across India.'],
]

function Faqs({ faqs }: { faqs: Faq[] }) {
  return (
    <section className="mt-16" aria-labelledby="faq-title">
      <h2 id="faq-title" className="display text-[clamp(1.6rem,2.6vw,2.2rem)]">Questions we are often asked</h2>
      <div className="mt-6 divide-y divide-line border-y border-line">
        {faqs.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold">{f.q}<span className="text-2xl font-normal text-graphite group-open:hidden">+</span><span className="hidden text-2xl font-normal text-graphite group-open:inline">–</span></summary>
            <p className="mt-3 max-w-3xl text-graphite">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

function Steps() {
  return (
    <section className="mt-16" aria-labelledby="steps-title">
      <h2 id="steps-title" className="display text-[clamp(1.6rem,2.6vw,2.2rem)]">How ordering works</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-4">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="mirror rounded-3xl p-6"><span className="font-display text-sm font-bold text-orange">0{i + 1}</span><h3 className="mt-2 font-display text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-graphite">{d}</p></li>
        ))}
      </ol>
    </section>
  )
}

function Cta() {
  return (
    <div className="mt-16 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-ink p-8 text-white">
      <p className="max-w-xl font-display text-2xl font-bold">Tell us your quantity, date and city, and we will send a quote.</p>
      <a href="/quote/" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-orange px-6 font-semibold text-white hover:bg-white hover:text-ink">Request a quote <ArrowRight className="size-4" /></a>
    </div>
  )
}

export function SolutionPage({ id }: { id: string }) {
  const s = solutions.find((x) => x.id === id)
  const c = solutionCopy[id]
  if (!s || !c) return null
  const list = filterProducts(products, { category: null, occasion: null, collection: null, solution: id })
  const others = solutions.filter((x) => x.id !== id)
  return (
    <Shell>
      <section className="shell pt-28 pb-24 sm:pt-32">
        <nav aria-label="Breadcrumb" className="text-sm text-graphite"><a href="/" className="hover:text-orange">Home</a> / <a href="/#solutions" className="hover:text-orange">Solutions</a> / <span className="text-ink">{s.title}</span></nav>
        <p className="eyebrow mt-8">{s.title}</p>
        <h1 className="display h-md mt-4 max-w-4xl">{c.h1}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-graphite">{c.intro}</p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="mirror rounded-3xl p-7"><h2 className="font-display text-xl font-bold">What is included</h2>
            <ul className="mt-4 space-y-2">{s.includes.map((x) => <li key={x} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-orange" aria-hidden />{x}</li>)}</ul></div>
          <div className="mirror rounded-3xl p-7"><h2 className="font-display text-xl font-bold">Who it is for</h2>
            <ul className="mt-4 space-y-2">{c.who.map((x) => <li key={x} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-orange" aria-hidden />{x}</li>)}</ul></div>
        </div>
        <p className="mt-8 max-w-3xl text-graphite">{c.why}</p>

        <section className="mt-16" aria-labelledby="prods-title">
          <div className="flex flex-wrap items-end justify-between gap-3"><h2 id="prods-title" className="display text-[clamp(1.6rem,2.6vw,2.2rem)]">{s.title} products</h2>
            <a href={`/products/?solution=${id}`} className="text-sm font-semibold text-orange underline">Open in the catalogue</a></div>
          {list.length
            ? <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.sku} p={p} eager={i < 2} />)}</div>
            : <p className="mt-6 text-graphite">Tell us what you need and we will suggest options. <a href="/quote/" className="text-orange underline">Request a quote</a>.</p>}
        </section>

        <Steps />
        <Faqs faqs={c.faqs} />
        <Cta />
        <nav aria-label="More solutions" className="mt-12"><h2 className="font-display text-lg font-bold">More solutions</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{others.map((o) => <li key={o.id}><a href={`/solutions/${o.id}/`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm font-medium hover:border-ink">{o.title}</a></li>)}</ul></nav>
      </section>
    </Shell>
  )
}

export function ChennaiPage() {
  const c = chennaiCopy
  return (
    <Shell>
      <section className="shell pt-28 pb-24 sm:pt-32">
        <nav aria-label="Breadcrumb" className="text-sm text-graphite"><a href="/" className="hover:text-orange">Home</a> / <span className="text-ink">Corporate gifts in Chennai</span></nav>
        <p className="eyebrow mt-8">Chennai · Tamil Nadu · India</p>
        <h1 className="display h-md mt-4 max-w-4xl">{c.h1}</h1>
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-graphite">{c.intro}</p>
        <p className="mt-4 max-w-3xl text-graphite">{c.areas}</p>

        <div className="mt-12 grid gap-4 md:grid-cols-2">
          {c.points.map(([t, d]) => <div key={t} className="mirror rounded-3xl p-7"><h2 className="font-display text-xl font-bold">{t}</h2><p className="mt-2 text-graphite">{d}</p></div>)}
        </div>

        <section className="mt-16" aria-labelledby="sol-title"><h2 id="sol-title" className="display text-[clamp(1.6rem,2.6vw,2.2rem)]">What we do for companies</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {solutions.map((s) => <a key={s.id} href={`/solutions/${s.id}/`} className="mirror group rounded-3xl p-6"><h3 className="font-display text-lg font-bold group-hover:text-orange">{s.title}</h3><p className="mt-2 text-sm text-graphite">{s.summary}</p></a>)}
          </div></section>

        <Steps />
        <Faqs faqs={c.faqs} />
        <Cta />
      </section>
    </Shell>
  )
}
