import App from './App'
import { CatalogPage } from './pages/CatalogPage'
import { NotFoundPage, ProductPage } from './pages/ProductPage'
import { PrivacyPage, QuotePage, ThanksPage } from './pages/QuotePage'
import { BybPage } from './pages/BybPage'
import { bybCopy } from './content/byb'
import { AiPage } from './pages/AiPage'
import { ChennaiPage, SolutionPage } from './pages/SeoPages'
import { chennaiCopy, solutionCopy } from './content/seoPages'
import { findProduct, moqLabel, priceLabel } from './catalog/catalog'
import { routeFor } from './lib/route'
import { site } from './config/site'

export function Page({ path }: { path: string }) {
  const r = routeFor(path)
  if (r.page === 'home') return <App />
  if (r.page === 'catalog') return <CatalogPage />
  if (r.page === 'quote') return <QuotePage />
  if (r.page === 'byb') return <BybPage />
  if (r.page === 'thanks') return <ThanksPage />
  if (r.page === 'privacy') return <PrivacyPage />
  if (r.page === 'ai') return <AiPage />
  if (r.page === 'chennai') return <ChennaiPage />
  if (r.page === 'solution') return solutionCopy[r.id] ? <SolutionPage id={r.id} /> : <NotFoundPage />
  if (r.page === 'product') {
    const p = findProduct(r.slug)
    return p ? <ProductPage p={p} /> : <NotFoundPage />
  }
  return <NotFoundPage />
}

/** Title, description and canonical URL for each page (used when pre-rendering). */
export function headFor(path: string): { title: string; description: string; url: string } | null {
  const r = routeFor(path)
  if (r.page === 'catalog') return {
    title: `Corporate gifts catalogue | ${site.name}`,
    description: 'Browse branded apparel, drinkware, bags and welcome kits. Minimum order quantities, price tiers and lead times on every product.',
    url: `${site.url}/products/`,
  }
  if (r.page === 'product') {
    const p = findProduct(r.slug)
    if (!p) return null
    const kind = p.subcategory || p.category || 'Corporate gifts'
    const feats = (p.key_features || []).slice(0, 2).join(', ')
    const desc = [p.summary, feats && `${feats}.`, p.customization ? 'Custom branding available.' : '', `${moqLabel(p)}.`, `${priceLabel(p)}.`].filter(Boolean).join(' ')
    return {
      title: `${p.name}${p.brand ? ` by ${p.brand}` : ''} | ${kind} for corporate gifting | ${site.name}`.slice(0, 120),
      description: desc.slice(0, 300),
      url: `${site.url}/products/${p.slug}/`,
    }
  }
  if (r.page === 'chennai') return { title: chennaiCopy.metaTitle, description: chennaiCopy.metaDescription, url: `${site.url}/corporate-gifts-chennai/` }
  if (r.page === 'solution') {
    const c = solutionCopy[r.id]
    return c ? { title: c.metaTitle, description: c.metaDescription, url: `${site.url}/solutions/${r.id}/` } : null
  }
  if (r.page === 'quote') return { title: `Request a quote | ${site.name}`, description: 'Send us your requirement for corporate gifts, branded merchandise or welcome kits and get options, prices and lead times.', url: `${site.url}/quote/` }
  if (r.page === 'byb') return { title: bybCopy.metaTitle, description: bybCopy.metaDescription, url: `${site.url}/byb/` }
  if (r.page === 'thanks') return { title: `Thank you | ${site.name}`, description: 'Your quote request has been received.', url: `${site.url}/thank-you/` }
  if (r.page === 'privacy') return { title: `Privacy Policy | ${site.name}`, description: `How ${site.name} uses the personal data you share in an enquiry or quote request.`, url: `${site.url}/privacy/` }
  if (r.page === 'ai') return { title: `AI assistants and MCP | ${site.name}`, description: `Connect Claude, ChatGPT, Copilot or Gemini to the ${site.name} catalogue through our MCP server and send quote requests.`, url: `${site.url}/ai/` }
  if (r.page === 'notfound') return { title: `Page not found | ${site.name}`, description: 'Page not found.', url: `${site.url}/404` }
  return null // home keeps the title in index.html
}
