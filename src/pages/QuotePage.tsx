import { Trash2 } from 'lucide-react'
import { Shell } from '../components/layout/Shell'
import { Button } from '../components/ui'
import { Contact } from '../sections/Contact'
import { quoteList, useQuoteList } from '../catalog/quoteList'
import { findProduct, productPath } from '../catalog/catalog'
import { site } from '../config/site'

export function QuotePage() {
  const items = useQuoteList()
  return (
    <Shell>
      <section className="shell pt-32 pb-12">
        <p className="eyebrow">Quote request</p>
        <h1 className="display h-md mt-4">Your quote list</h1>
        {items.length === 0 ? (
          <p className="mt-6 text-graphite">Your quote list is empty. <a href="/products/" className="font-semibold text-orange underline">Browse the catalogue</a> and press “Add to quote”, or just describe what you need in the form below.</p>
        ) : (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {items.map((it, i) => {
              const p = findProduct(it.sku)
              return (
                <li key={`${it.sku}-${i}`} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="min-w-0 flex-1 basis-60">
                    {p ? <a href={productPath(p)} className="font-display font-bold hover:text-orange">{it.name}</a> : <span className="font-display font-bold">{it.name}</span>}
                    <p className="text-sm text-graphite">{[it.sku, it.colour, it.branding].filter(Boolean).join(' · ')}</p>
                  </div>
                  <label className="flex items-center gap-2 text-sm">Qty
                    <input type="number" min={1} value={it.qty} onChange={(e) => quoteList.setQty(i, Number(e.target.value))} className="field w-28 !py-2" aria-label={`Quantity of ${it.name}`} />
                  </label>
                  <button type="button" onClick={() => quoteList.remove(i)} aria-label={`Remove ${it.name}`}
                    className="grid size-11 place-items-center rounded-full border border-line text-graphite hover:border-ink hover:text-ink">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-4 text-sm text-graphite">This is a request, not an order. We reply with options, prices (INR, excluding GST) and lead times.</p>
      </section>
      <Contact />
    </Shell>
  )
}

export function ThanksPage() {
  return (
    <Shell>
      <section className="shell grid min-h-[70vh] place-items-center pt-32 pb-24 text-center">
        <div className="max-w-xl">
          <p className="eyebrow justify-center">Request received</p>
          <h1 className="display h-md mt-4">Thank you.</h1>
          <p className="mt-5 text-graphite">We have your request. Our team will reply with options, prices and lead times.{site.contact.email && <> For anything urgent, email <a href={`mailto:${site.contact.email}`} className="text-orange underline">{site.contact.email}</a>.</>}</p>
          <div className="mt-8 flex justify-center gap-3"><Button href="/products/">Back to the catalogue</Button></div>
        </div>
      </section>
    </Shell>
  )
}

export function PrivacyPage() {
  const email = site.contact.email
  return (
    <Shell>
      <section className="shell max-w-3xl pt-32 pb-24 leading-relaxed text-graphite [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink">
        <p className="eyebrow">Legal</p>
        <h1 className="display h-md mt-4">Privacy Policy</h1>
        <p className="mt-6">{site.name} (“we”) collects personal data only when you send us an enquiry or quote request, through this website or through an AI assistant connected to our catalogue.</p>
        <h2>What we collect</h2>
        <p className="mt-2">Your name, company, email, phone or WhatsApp number, and the details of your requirement: occasion, quantity, budget, date, city, products and notes.</p>
        <h2>Why we collect it</h2>
        <p className="mt-2">Only to respond to your request: to send you options, prices and lead times, and to follow up on that request. We do not sell your data or use it for unrelated marketing.</p>
        <h2>Where it is stored</h2>
        <p className="mt-2">In our customer relationship management system (Zoho CRM, India data centre) and in a backup record on our web server. Access is limited to our sales and customer teams.</p>
        <h2>How long we keep it</h2>
        <p className="mt-2">As long as needed to handle your request and any order that follows, and as required by Indian tax and accounting law.</p>
        <h2>Your rights</h2>
        <p className="mt-2">Under the Digital Personal Data Protection Act, 2023, you can ask us to access, correct or erase your personal data, or withdraw your consent.{email && <> Email <a href={`mailto:${email}`} className="text-orange underline">{email}</a> and we will respond promptly.</>}</p>
        <p className="mt-10 text-sm">Last updated: December 2026.</p>
      </section>
    </Shell>
  )
}
