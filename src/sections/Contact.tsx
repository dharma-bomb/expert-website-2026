import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Globe, Loader2, Mail, MapPin, Phone, Send } from 'lucide-react'
import { budgets, quantities, solutions } from '../content/data'
import { site } from '../config/site'
import { content as C, words } from '../content/content'
import { Headline } from '../components/ui'
import { useDetail } from '../components/layout/Detail'
import { quoteList, useQuoteList } from '../catalog/quoteList'
import { findProduct, occasions } from '../catalog/catalog'
import { registerFormFiller } from '../lib/webmcp'

type Values = { name: string; company: string; email: string; phone: string; budget: string; quantity: string; interest: string; occasion: string; needBy: string; city: string; message: string; website: string }
type Errors = Partial<Record<keyof Values, string>>
type Status = 'idle' | 'sending' | 'success' | 'error' | 'pending'

const empty: Values = { name: '', company: '', email: '', phone: '', budget: '', quantity: '', interest: '', occasion: '', needBy: '', city: '', message: '', website: '' }

function validate(v: Values): Errors {
  const e: Errors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your name.'
  if (v.company.trim().length < 2) e.company = 'Please enter your company name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Please enter a valid email address.'
  const digits = v.phone.replace(/[^\d]/g, '')
  if (!/^(91)?[6-9]\d{9}$/.test(digits) && !(digits.length >= 8 && digits.length <= 15 && v.phone.trim().startsWith('+')))
    e.phone = 'Please enter a valid phone number (10-digit Indian mobile, or international with +country code).'
  if (v.message.length > 1500) e.message = 'Please keep your message under 1,500 characters.'
  return e
}

/** SECTION 10 — enquiry form → Google Apps Script → Google Sheets */
export function Contact() {
  const [v, setV] = useState<Values>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<Status>('idle')
  const [msg, setMsg] = useState('')
  const started = useRef(Date.now())
  const formRef = useRef<HTMLFormElement>(null)
  const { interest, setInterest } = useDetail()
  const items = useQuoteList()

  useEffect(() => { if (interest) setV((x) => ({ ...x, interest })) }, [interest])
  // "Ask for a sample" on a product page opens /quote/?sample=SKU: start the message for them.
  useEffect(() => {
    const sku = new URLSearchParams(location.search).get('sample')
    const p = sku ? findProduct(sku) : null
    if (p) setV((x) => (x.message ? x : { ...x, message: `I'd like a sample of ${p.name} (${p.sku}) before placing a bulk order.` }))
  }, [])
  // WebMCP: a browser AI agent may fill (never send) this form.
  useEffect(() => { registerFormFiller((f) => setV((x) => ({ ...x, ...f }))); return () => registerFormFiller(null) }, [])

  const set = (k: keyof Values) => (e: { target: { value: string } }) => {
    setV((x) => ({ ...x, [k]: e.target.value }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const er = validate(v)
    setErrors(er)
    if (Object.keys(er).length) {
      setStatus('error')
      setMsg('Please correct the highlighted fields.')
      const first = Object.keys(er)[0]
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    // spam protection: honeypot + minimum fill time + simple client throttle
    if (v.website || Date.now() - started.current < 3000) {
      setStatus('error'); setMsg('Something went wrong. Please try again in a moment.'); return
    }
    const last = Number(sessionStorageSafe('get', 'ecs-last-enquiry') || 0)
    if (Date.now() - last < 30_000) { setStatus('error'); setMsg('Thanks — we just received an enquiry from you. Please wait a few seconds before sending another.'); return }

    if (!site.enquiryEndpoint) {
      setStatus('pending')
      setMsg('Online submission is not connected yet (integration pending). Your enquiry has NOT been sent.')
      return
    }

    setStatus('sending')
    setMsg('')
    try {
      const payload = {
        name: v.name.trim(), company: v.company.trim(), email: v.email.trim(), phone: v.phone.trim(),
        budget: v.budget, quantity: v.quantity, interest: v.interest, message: v.message.trim(),
        occasion: v.occasion, needBy: v.needBy, city: v.city.trim(), items: quoteList.summary(items),
        website: v.website, elapsedMs: Date.now() - started.current, page: location.href, submittedAt: new Date().toISOString(),
      }
      // Everything also goes into the message, so no detail is lost if the sheet has no column for it.
      const fullMessage = [
        payload.message,
        payload.occasion && `Occasion: ${payload.occasion}`,
        payload.needBy && `Needed by: ${payload.needBy}`,
        payload.city && `Delivery city: ${payload.city}`,
        payload.items && `Quote list:\n${payload.items}`,
      ].filter(Boolean).join('\n')
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 20000)
      // Sent as a normal form (no CORS pre-flight). Field names match the sheet's column headings,
      // so it works with both the old and the new Apps Script.
      const body = new URLSearchParams({
        'Name': payload.name, 'Company Name': payload.company, 'Email': payload.email, 'Phone Number': payload.phone,
        'Gifting Needs': payload.interest, 'Budget': payload.budget, 'Quantity': payload.quantity,
        'Requirement / Message': fullMessage,
        'Occasion': payload.occasion, 'Needed By': payload.needBy, 'City': payload.city, 'Items': payload.items,
        // the same two values under other common names, in case an older script reads those
        'GIFTING NEEDS': payload.interest, giftingNeeds: payload.interest, gifting: payload.interest, interest: payload.interest,
        Requirement: fullMessage, Message: fullMessage, message: fullMessage, requirement: fullMessage,
        website: payload.website, elapsedMs: String(payload.elapsedMs), page: payload.page,
      })
      const res = await fetch(site.enquiryEndpoint, {
        method: 'POST',
        body,
        signal: ctrl.signal,
        redirect: 'follow',
      })
      clearTimeout(timer)
      const data = await res.json().catch(() => null)
      // the old script may answer without JSON; only an explicit error or a failed request counts as failure
      if (!res.ok || (data && data.result === 'error')) throw new Error(data?.error || `HTTP ${res.status}`)
      sessionStorageSafe('set', 'ecs-last-enquiry', String(Date.now()))
      quoteList.clear()
      window.location.href = '/thank-you/'
      setStatus('success')
      setMsg(`Thank you, ${v.name.trim().split(' ')[0]}. Your enquiry has been received — our team will get back to you shortly.`)
      setV(empty)
      setInterest('')
      started.current = Date.now()
    } catch {
      setStatus('error')
      setMsg('We could not send your enquiry right now. Please check your connection and try again.')
    }
  }

  return (
    <section id="contact" className="section relative bg-smoke" aria-labelledby="contact-title">
      <div className="shell relative grid gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <p className="eyebrow mb-6">{C.contact.eyebrow}</p>
          <Headline id="contact-title" text={C.contact.title} highlight={words(C.contact.highlight)} className="h-md" />
          <p className="lead mt-8">{C.contact.intro}</p>
          <ul data-reveal className="mt-12 space-y-4">
            {site.contact.phone && <Info icon={<Phone className="size-4" />} label="Phone"><a href={`tel:${site.contact.phone.replace(/\s/g, '')}`} className="hover:text-orange">{site.contact.phone}</a></Info>}
            {site.contact.email && <Info icon={<Mail className="size-4" />} label="Email"><a href={`mailto:${site.contact.email}`} className="hover:text-orange">{site.contact.email}</a></Info>}
            <Info icon={<Globe className="size-4" />} label="Website"><a href={site.url} className="hover:text-orange" rel="noopener">{site.contact.website}</a></Info>
            <Info icon={<MapPin className="size-4" />} label="Location">{site.location}</Info>
          </ul>
        </div>

        <form data-reveal ref={formRef} onSubmit={submit} noValidate className="rounded-[28px] border border-line bg-white p-6 shadow-[0_30px_80px_-50px_rgba(17,17,18,0.35)] sm:p-10" aria-describedby="form-note">
          <p id="form-note" className="mb-6 text-xs text-mist"><span className="text-orange">*</span> Required fields</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="name" label="Name" error={errors.name}>
              <input id="name" name="name" autoComplete="name" className="field" value={v.name} onChange={set('name')} required aria-required="true" aria-invalid={!!errors.name} aria-describedby={errors.name ? 'name-err' : undefined} />
            </Field>
            <Field id="company" label="Company Name" error={errors.company}>
              <input id="company" name="company" autoComplete="organization" className="field" value={v.company} onChange={set('company')} required aria-required="true" aria-invalid={!!errors.company} aria-describedby={errors.company ? 'company-err' : undefined} />
            </Field>
            <Field id="email" label="Email Address" error={errors.email}>
              <input id="email" name="email" type="email" inputMode="email" autoComplete="email" className="field" value={v.email} onChange={set('email')} required aria-required="true" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'email-err' : undefined} />
            </Field>
            <Field id="phone" label="Phone Number" error={errors.phone}>
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+91" className="field" value={v.phone} onChange={set('phone')} required aria-required="true" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'phone-err' : undefined} />
            </Field>
            <Field id="budget" label="Budget (per unit)" optional error={errors.budget}>
              <select id="budget" name="budget" className="field appearance-none" value={v.budget} onChange={set('budget')} aria-invalid={!!errors.budget} aria-describedby={errors.budget ? 'budget-err' : undefined}>
                <option value="" disabled>Select budget</option>
                {budgets.map((b) => <option key={b} value={b} >{b}</option>)}
              </select>
            </Field>
            <Field id="quantity" label="Quantity" optional error={errors.quantity}>
              <select id="quantity" name="quantity" className="field appearance-none" value={v.quantity} onChange={set('quantity')} aria-invalid={!!errors.quantity} aria-describedby={errors.quantity ? 'quantity-err' : undefined}>
                <option value="" disabled>Select quantity</option>
                {quantities.map((q) => <option key={q} value={q} >{q}</option>)}
              </select>
            </Field>
            <Field id="occasion" label="Occasion" optional>
              <select id="occasion" name="occasion" className="field appearance-none" value={v.occasion} onChange={set('occasion')}>
                <option value="">Choose…</option>
                {occasions.map((o) => <option key={o.slug} value={o.name}>{o.name}</option>)}
                <option value="Other">Other</option>
              </select>
            </Field>
            <Field id="needBy" label="Needed by" optional>
              <input id="needBy" name="needBy" type="date" className="field" value={v.needBy} onChange={set('needBy')} />
            </Field>
            <Field id="city" label="Delivery city" optional>
              <input id="city" name="city" autoComplete="address-level2" maxLength={100} className="field" value={v.city} onChange={set('city')} />
            </Field>
            <Field id="interest" label="Interested in" optional>
              <select id="interest" name="interest" className="field appearance-none" value={v.interest} onChange={set('interest')}>
                <option value="" >Not sure yet</option>
                {solutions.map((s) => <option key={s.id} value={s.title} >{s.title}</option>)}
              </select>
            </Field>
            <Field id="message" label="Tell us more" optional error={errors.message} className="sm:col-span-2">
              <textarea id="message" name="message" rows={3} className="field resize-y" value={v.message} onChange={set('message')} placeholder="Occasion, timeline, delivery city…" aria-invalid={!!errors.message} />
            </Field>
            {items.length > 0 && (
              <p className="rounded-2xl bg-peach px-4 py-3 text-sm text-ink sm:col-span-2">
                {items.length} product{items.length === 1 ? '' : 's'} from your <a href="/quote/" className="font-semibold underline">quote list</a> will be included.
              </p>
            )}
            {/* honeypot — hidden from people, tempting for bots */}
            <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="website">Leave this field empty</label>
              <input id="website" name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={set('website')} />
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="submit"
              disabled={status === 'sending'}
              className="inline-flex min-h-13 shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-orange-dark px-8 py-4 font-display text-[13px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#a83815] disabled:opacity-60"
            >
              {status === 'sending' ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              {status === 'sending' ? 'Sending…' : 'Send enquiry'}
            </button>
            <p className="text-xs text-graphite">We use these details only to respond to your request. See our <a href="/privacy/" className="underline hover:text-orange">Privacy Policy</a>.</p>
          </div>

          <div aria-live="polite" role="status">
            <AnimatePresence>
              {msg && status !== 'sending' && (
                <motion.div
                  key={status + msg}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className={`mt-6 flex items-start gap-3 rounded-2xl border px-5 py-4 text-sm ${
                    status === 'success' ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800'
                    : status === 'pending' ? 'border-amber-500/40 bg-amber-50 text-amber-900'
                    : 'border-red-500/30 bg-red-50 text-red-800'}`}
                >
                  {status === 'success' ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
                  <span>{msg}{status === 'pending' && site.contact.email && <> Please email <a className="underline" href={`mailto:${site.contact.email}`}>{site.contact.email}</a> instead.</>}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>
    </section>
  )
}

function Field({ id, label, error, optional, className = '', children }: { id: string; label: string; error?: string; optional?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.12em] text-graphite">
        {label}{optional ? <span className="ml-1 normal-case tracking-normal text-mist">(optional)</span> : <span className="ml-1 text-orange" aria-hidden>*</span>}
      </label>
      {children}
      {error && <p id={`${id}-err`} className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  )
}

function Info({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-white text-orange">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[11px] uppercase tracking-[0.2em] text-graphite">{label}</span>
        <span className="text-ink [overflow-wrap:anywhere]">{children}</span>
      </span>
    </li>
  )
}

function sessionStorageSafe(op: 'get' | 'set', k: string, val?: string) {
  try { return op === 'get' ? sessionStorage.getItem(k) : (sessionStorage.setItem(k, val!), null) } catch { return null }
}
