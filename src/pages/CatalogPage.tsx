import { useState } from 'react'
import { Shell } from '../components/layout/Shell'
import { SmartImage } from '../components/ui'
import { categories, collections, filterProducts, moqLabel, occasions, priceLabel, productPath, products, type Product } from '../catalog/catalog'
import { img } from '../content/content'
import { solutions } from '../content/data'

function readFilter() {
  if (typeof window === 'undefined') return { category: null, occasion: null, collection: null, solution: null }
  const q = new URLSearchParams(window.location.search)
  return { category: q.get('category'), occasion: q.get('occasion'), collection: q.get('collection'), solution: q.get('solution') }
}

export function ProductCard({ p, eager = false }: { p: Product; eager?: boolean }) {
  return (
    <article className="group relative">
      <a href={productPath(p)} className="block">
        {p.image
          ? <SmartImage src={img(p.image)} alt="" ratio="1/1" eager={eager} className="rounded-2xl" imgClassName="transition-transform duration-700 ease-premium group-hover:scale-[1.04]" />
          : <div className="grid aspect-square place-items-center rounded-2xl bg-smoke text-xs text-graphite">Photo coming soon</div>}
        {p.tag && <span className="absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-[11px] font-semibold text-white">{p.tag}</span>}
        <h2 className="mt-4 font-display text-lg font-bold tracking-tight group-hover:text-orange">{p.name}</h2>
      </a>
      <p className="mt-1 text-sm text-graphite">{p.summary}</p>
      <p className="mt-2 text-sm font-semibold">{priceLabel(p)}</p>
      <p className="text-xs text-graphite">{moqLabel(p)}</p>
    </article>
  )
}

function Chip({ href, active, children }: { href: string; active: boolean; children: string }) {
  return (
    <a href={href} aria-current={active ? 'true' : undefined}
      className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${active ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'}`}>
      {children}
    </a>
  )
}

export function CatalogPage() {
  const [filter] = useState(readFilter)
  const list = filterProducts(products, filter)
  const cat = categories.find((c) => c.slug === filter.category)
  const occ = occasions.find((o) => o.slug === filter.occasion)
  const col = collections.find((c) => c.slug === filter.collection)
  const sol = solutions.find((s) => s.id === filter.solution)
  const heading = sol ? sol.title : col ? col.name : cat ? cat.name : occ ? `Gifts for ${occ.name.toLowerCase()}` : 'All products'

  return (
    <Shell>
      <section className="shell pt-32 pb-24">
        <nav aria-label="Breadcrumb" className="text-sm text-graphite"><a href="/" className="hover:text-orange">Home</a> / <span>Products</span></nav>
        <p className="eyebrow mt-8">Products</p>
        <h1 className="display h-md mt-4">{heading}</h1>
        <p className="mt-4 text-graphite">{list.length} product{list.length === 1 ? '' : 's'}. Prices in INR, excluding GST. Every order is confirmed by quote.</p>

        {sol && (
          <div className="mt-6 max-w-3xl">
            <p className="text-lg text-graphite">{sol.summary} <a href={`/solutions/${sol.id}/`} className="font-semibold text-orange underline">Read more about {sol.title}</a></p>
            {sol.includes.length > 0 && <ul className="mt-4 flex flex-wrap gap-2">{sol.includes.map((x) => <li key={x} className="rounded-full bg-smoke px-3 py-1 text-xs font-medium">{x}</li>)}</ul>}
          </div>
        )}

        <nav aria-label="Solution" className="mt-8 flex flex-wrap gap-2">
          {solutions.map((s) => <Chip key={s.id} href={`/products/?solution=${s.id}`} active={sol?.id === s.id}>{s.title}</Chip>)}
        </nav>
        <nav aria-label="Collection" className="mt-3 flex flex-wrap gap-2">
          <Chip href="/products/" active={!cat && !occ && !col && !sol}>All</Chip>
          {collections.map((c) => <Chip key={c.slug} href={`/products/?collection=${c.slug}`} active={col?.slug === c.slug}>{c.name}</Chip>)}
        </nav>
        <nav aria-label="Category" className="mt-3 flex flex-wrap gap-2">
          {categories.map((c) => <Chip key={c.slug} href={`/products/?category=${c.slug}`} active={cat?.slug === c.slug}>{c.name}</Chip>)}
        </nav>
        <nav aria-label="Occasion" className="mt-3 flex flex-wrap gap-2">
          {occasions.map((o) => <Chip key={o.slug} href={`/products/?occasion=${o.slug}`} active={occ?.slug === o.slug}>{o.name}</Chip>)}
        </nav>

        {list.length
          ? <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4">{list.map((p, i) => <ProductCard key={p.sku} p={p} eager={i < 2} />)}</div>
          : <p className="mt-12">No products match. <a href="/products/" className="text-orange underline">See all products</a> or <a href="/#contact" className="text-orange underline">tell us what you need</a>.</p>}
      </section>
    </Shell>
  )
}
