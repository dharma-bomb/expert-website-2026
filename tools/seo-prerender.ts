/**
 * SEO / AI pre-render.
 *
 * Search engines and AI assistants (ChatGPT, Perplexity, Claude, Gemini) often read a page
 * WITHOUT running JavaScript. Before this, they saw only "Please enable JavaScript".
 *
 * At build time this plugin reads /content/*.json and writes the same text as plain HTML
 * inside <div id="root">, plus structured data (JSON-LD). When the React app loads it
 * replaces this HTML, so visitors see the normal animated site.
 *
 * Edit the words in /content (or the admin panel) — not here.
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const SITE = 'https://www.expertcorporatesolutions.com'
const esc = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const oneLine = (s: unknown) => String(s ?? '').replace(/\s*\n\s*/g, ' ').trim()

type Item = Record<string, any>

export function seoPrerender(root: string): Plugin {
  const read = (name: string) => JSON.parse(fs.readFileSync(path.join(root, 'content', `${name}.json`), 'utf8'))

  return {
    name: 'expert-seo-prerender',
    transformIndexHtml(html) {
      const company = read('company')
      const about = read('about')
      const solutions = read('solutions')
      const products = read('products')
      const branding = read('branding')
      const industries = read('industries')
      const processSteps = read('process')
      const clients = read('clients')
      const why = read('why')
      const contact = read('contact')

      const sol: Item[] = solutions.items
      const prod: Item[] = products.items
      const tech: Item[] = branding.items
      const ind: Item[] = industries.items
      const steps: Item[] = processSteps.steps
      const logos: Item[] = clients.logos
      const whyItems: Item[] = why.items
      const list = (xs: string[]) => xs.join(', ').replace(/, ([^,]*)$/, ' and $1')

      const faqs: [string, string][] = [
        [
          'Who is a good corporate gifting company in Chennai?',
          `Expert Corporate Solutions is a Chennai-based corporate gifting and branded merchandise company. We plan, source, brand, pack and deliver ${list(sol.map((s) => s.title.toLowerCase()))} for businesses.`,
        ],
        [
          'Do you deliver corporate gifts outside Chennai?',
          'Yes. We are based in Chennai and deliver corporate gifts and branded merchandise across India — to your office or directly to each recipient.',
        ],
        [
          'What corporate gifts and merchandise do you offer?',
          `${list(prod.map((p) => p.name))} — plus uniforms, apparel, event merchandise and awards, all finished with your logo.`,
        ],
        [
          'How can you brand our logo on products?',
          `We offer ${tech.length} branding techniques under one roof: ${list(tech.map((t) => t.name))}. We match the technique to each product for a clean, lasting finish.`,
        ],
        [
          'Which industries do you work with?',
          `${list(ind.map((i) => i.name))}. Clients include ${list(logos.slice(0, 6).map((l) => l.name))}.`,
        ],
        [
          'How do I get a quote for corporate gifts?',
          `Share your occasion, quantity, budget and timeline${company.email ? ` at ${company.email}` : ''} or through the enquiry form on this page. We come back with ideas, samples and a clear quote.`,
        ],
      ]

      const body = `
<style>.seo-static h1{font-size:2rem;line-height:1.2;margin:.4em 0}.seo-static h2{font-size:1.4rem;margin:1.6em 0 .4em;color:#e8541e}.seo-static h3{font-size:1.05rem;margin:1em 0 .2em}.seo-static ul,.seo-static ol{padding-left:1.2em;list-style:revert}.seo-static p{margin:.4em 0}.seo-static a{color:#e8541e}</style>
<div class="seo-static" style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#111;line-height:1.55">
  <header>
    <p><strong>Expert Corporate Solutions</strong> · ${esc(company.location)}</p>
    <h1>Corporate Gifts &amp; Branded Merchandise in Chennai — Delivered Across India</h1>
    <p>${esc(oneLine(about.left))} ${esc(oneLine(about.body))}</p>
    <p>${esc(oneLine(company.footerText))}</p>
  </header>
  <main>
    <section id="solutions"><h2>Corporate gifting solutions</h2>
      ${sol
        .map(
          (s) =>
            `<article><h3>${esc(s.title)}</h3><p>${esc(s.summary)} ${esc(s.detail)}</p>${
              s.includes?.length ? `<ul>${s.includes.map((x: string) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''
            }</article>`,
        )
        .join('\n      ')}
    </section>
    <section id="products"><h2>Popular corporate gift products</h2>
      <ul>${prod.map((p) => `<li><strong>${esc(p.name)}</strong> — ${esc(p.description)}</li>`).join('')}</ul>
    </section>
    <section id="branding"><h2>Logo branding &amp; customisation</h2>
      <ul>${tech.map((t) => `<li><strong>${esc(t.name)}</strong> (best for ${esc(t.bestFor)}) — ${esc(t.description)}</li>`).join('')}</ul>
    </section>
    <section id="industries"><h2>Industries we serve</h2>
      <ul>${ind.map((i) => `<li><strong>${esc(i.name)}</strong> — ${esc(i.line)}</li>`).join('')}</ul>
    </section>
    <section id="how-we-work"><h2>How we work</h2>
      <ol>${steps.map((s) => `<li><strong>${esc(s.title)}</strong> — ${esc(s.text)}</li>`).join('')}</ol>
    </section>
    <section id="clients"><h2>Trusted by</h2>
      <p>${esc(list(logos.map((l) => l.name)))}.</p>
    </section>
    <section id="why-expert"><h2>Why choose Expert</h2>
      <ul>${whyItems.map((w) => `<li><strong>${esc(w.title)}</strong> — ${esc(w.text)}</li>`).join('')}</ul>
    </section>
    <section id="faq"><h2>Frequently asked questions</h2>
      ${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n      ')}
    </section>
    <section id="contact"><h2>Get a corporate gifting quote</h2>
      <p>${esc(oneLine(contact.intro))}</p>
      <p>${company.email ? `Email: <a href="mailto:${esc(company.email)}">${esc(company.email)}</a><br>` : ''}${
        company.phone ? `Phone: <a href="tel:${esc(company.phone.replace(/\s/g, ''))}">${esc(company.phone)}</a><br>` : ''
      }Address: ${company.streetAddress ? `${esc(company.streetAddress)}, ${esc(company.addressLocality)}, Tamil Nadu ${esc(company.postalCode)}` : esc(company.location)}${company.mapUrl ? ` (<a href="${esc(company.mapUrl)}">map</a>)` : ''} · Delivery across India</p>
    </section>
  </main>
</div>`

      const business = {
        '@context': 'https://schema.org',
        '@type': ['Organization', 'LocalBusiness'],
        '@id': `${SITE}/#business`,
        name: 'Expert Corporate Solutions',
        alternateName: 'Expert',
        url: `${SITE}/`,
        logo: `${SITE}/apple-touch-icon.png`,
        image: `${SITE}/assets/backgrounds/og-image.jpg`,
        description: oneLine(company.footerText),
        ...(company.email ? { email: company.email } : {}),
        ...(company.phone ? { telephone: company.phone } : {}),
        address: {
          '@type': 'PostalAddress',
          ...(company.streetAddress ? { streetAddress: company.streetAddress } : {}),
          addressLocality: company.addressLocality || 'Chennai',
          addressRegion: 'Tamil Nadu',
          ...(company.postalCode ? { postalCode: company.postalCode } : {}),
          addressCountry: 'IN',
        },
        ...(company.mapUrl ? { hasMap: company.mapUrl } : {}),
        areaServed: [{ '@type': 'City', name: 'Chennai' }, { '@type': 'Country', name: 'India' }],
        knowsAbout: ['Corporate gifting', 'Branded merchandise', 'Employee welcome kits', 'Corporate uniforms', 'Promotional products', 'Logo printing and embroidery'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Corporate gifting services',
          itemListElement: sol.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s.title, description: s.summary, areaServed: 'IN' },
          })),
        },
      }
      const faqLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      }
      const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`

      return html
        .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `${ld(business)}\n    ${ld(faqLd)}`)
        .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
    },
  }
}
