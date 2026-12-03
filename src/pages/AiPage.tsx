import { Shell } from '../components/layout/Shell'
import { site } from '../config/site'

const tools: [string, string][] = [
  ['search_products', 'Find products by keyword, category or collection, occasion, budget per unit, quantity or eco options.'],
  ['get_product', 'Full details of one product: specs, colours, branding methods, MOQ, price tiers and lead times.'],
  ['list_categories', 'Categories, gift collections, occasions, industries and our contact details.'],
  ['check_lead_time', 'Production lead time and earliest dispatch date for a quantity and a needed-by date.'],
  ['request_quote', 'Send us a quote request. It is a request, not an order, and is sent only with the person’s confirmed details and consent.'],
]

export function AiPage() {
  const endpoint = `${site.url}/mcp`
  const config = JSON.stringify({ mcpServers: { expert: { type: 'http', url: endpoint } } }, null, 2)
  const pre = 'mt-3 overflow-x-auto rounded-2xl bg-ink p-5 text-sm leading-relaxed text-white'
  return (
    <Shell>
      <section className="shell max-w-3xl pt-32 pb-24">
        <p className="eyebrow">For AI assistants</p>
        <h1 className="display h-md mt-4">Ask your AI assistant</h1>
        <p className="mt-6 text-lg leading-relaxed text-graphite">Our catalogue is open to AI assistants such as Claude, ChatGPT, Copilot and Gemini through the Model Context Protocol (MCP). They can find products, check minimum quantities and lead times, and send us a quote request. No sign-in is needed to read the catalogue.</p>

        <h2 className="display mt-14 text-2xl">MCP endpoint</h2>
        <pre className={pre}><code>{endpoint}</code></pre>
        <p className="mt-2 text-sm text-graphite">Streamable HTTP. Prices are INR excluding GST; unknown values are “on request” and must not be estimated.</p>

        <h2 className="display mt-14 text-2xl">Tools</h2>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          {tools.map(([n, d]) => (
            <div key={n} className="grid gap-1 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
              <dt><code className="font-semibold">{n}</code></dt><dd className="text-graphite">{d}</dd>
            </div>
          ))}
        </dl>

        <h2 className="display mt-14 text-2xl">How to connect</h2>
        <p className="mt-4 font-medium">Claude Code</p>
        <pre className={pre}><code>{`claude mcp add --transport http expert ${endpoint}`}</code></pre>
        <p className="mt-6 font-medium">Any MCP client (JSON config)</p>
        <pre className={pre}><code>{config}</code></pre>

        <h2 className="display mt-14 text-2xl">Other files</h2>
        <ul className="mt-4 space-y-2 text-graphite">
          <li><a href="/llms.txt" className="font-semibold text-orange underline">/llms.txt</a>: a plain-English summary for AI tools</li>
          <li><a href="/catalog.json" className="font-semibold text-orange underline">/catalog.json</a>: the full product feed</li>
        </ul>
      </section>
    </Shell>
  )
}
