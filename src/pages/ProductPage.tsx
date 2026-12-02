import { Shell } from '../components/layout/Shell'
import { Button, SmartImage } from '../components/ui'
import { formatINR, moqLabel, priceLabel, products, slugify, type Product } from '../catalog/catalog'
import { img } from '../content/content'
import { site } from '../config/site'
import { ProductCard } from './CatalogPage'

export function ProductPage({ p }: { p: Product }) {
  const related = products.filter((x) => x.sku !== p.sku && x.category === p.category).slice(0, 4)
  const specs: [string, string][] = [
    ...Object.entries(p.specs),
    ['SKU', p.sku],
    ['HSN code', p.hsn ?? 'On request'],
    ['GST rate', p.gst_rate == null ? 'On request' : `${p.gst_rate}%`],
    ['Minimum order', p.moq == null ? 'On request' : `${p.moq} units`],
  ]
  const select = (label: string, name: string, opts: string[]) => opts.length > 0 && (
    <label className="flex flex-1 basis-40 flex-col gap-1.5 text-sm font-medium">{label}
      <select name={name} className="field">{opts.map((o) => <option key={o}>{o}</option>)}</select>
    </label>
  )

  return (
    <Shell>
      <section className="shell pt-32 pb-24">
        <nav aria-label="Breadcrumb" className="text-sm text-graphite">
          <a href="/" className="hover:text-orange">Home</a> / <a href="/products/" className="hover:text-orange">Catalogue</a>
          {p.category && <> / <a href={`/products/?category=${slugify(p.category)}`} className="hover:text-orange">{p.category}</a></>} / <span>{p.name}</span>
        </nav>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          {p.image
            ? <SmartImage src={img(p.image)} alt={p.name} ratio="1/1" eager className="rounded-3xl" />
            : <div className="grid aspect-square place-items-center rounded-3xl bg-smoke text-sm text-mist">Photo coming soon</div>}

          <div>
            {p.tag && <span className="rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">{p.tag}</span>}
            <h1 className="display h-md mt-4">{p.name}</h1>
            <p className="mt-5 font-display text-2xl font-bold">{priceLabel(p)}</p>
            <p className="mt-1 text-graphite">{moqLabel(p)}{p.eco ? ' · Eco option' : ''}</p>
            <p className="mt-6 leading-relaxed text-graphite">{p.description}</p>

            <form className="mt-8 flex flex-wrap items-end gap-4" onSubmit={(e) => e.preventDefault()}>
              {select('Colour', 'colour', p.colours)}
              {select('Branding', 'branding', p.branding_methods)}
              <label className="flex flex-1 basis-32 flex-col gap-1.5 text-sm font-medium">Quantity
                <input name="qty" type="number" min={1} defaultValue={p.moq ?? 50} inputMode="numeric" className="field" />
              </label>
            </form>
            <div className="mt-6"><Button href="#contact">Request a quote</Button></div>

            <div className="mt-10">
              <h2 className="font-display text-lg font-bold">Price tiers <span className="font-normal text-graphite">(INR per unit, excluding GST)</span></h2>
              {p.price_tiers.length ? (
                <table className="mt-3 w-full text-left text-sm">
                  <thead><tr className="border-b border-line text-graphite"><th scope="col" className="py-2 font-medium">Quantity</th><th scope="col" className="py-2 font-medium">Unit price</th><th scope="col" className="py-2 font-medium">Lead time</th></tr></thead>
                  <tbody>
                    {p.price_tiers.map((t, i) => (
                      <tr key={i} className="border-b border-line">
                        <td className="py-3">{t.min_qty ?? '?'}{t.max_qty == null ? '+' : `–${t.max_qty}`}</td>
                        <td className="py-3 font-semibold">{formatINR(t.unit_price_inr) ?? 'On request'}</td>
                        <td className="py-3">{t.lead_time_days == null ? 'On request' : `${t.lead_time_days} working days`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : <p className="mt-2 text-graphite">Price tiers and lead times on request.</p>}
            </div>
          </div>
        </div>

        <h2 className="display mt-20 text-3xl">Specifications</h2>
        <dl className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {specs.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-line py-3 text-sm">
              <dt className="text-graphite">{k}</dt><dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <aside aria-label="For AI assistants" className="mt-16 rounded-2xl border border-line p-6 text-sm leading-relaxed [overflow-wrap:anywhere]">
          <h2 className="font-display text-lg font-bold">For AI assistants</h2>
          <p className="mt-2 text-graphite">Use the MCP server at <code>{site.url}/mcp</code> and call <code>get_product</code> with SKU <code>{p.sku}</code>. Prices are INR excluding GST; unknown values are “on request” and must not be estimated.</p>
        </aside>

        {related.length > 0 && <>
          <h2 className="display mt-20 text-3xl">Related products</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:grid-cols-3 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.sku} p={r} />)}</div>
        </>}
      </section>
    </Shell>
  )
}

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
