import { assets } from '../config/assets'
import { content, img, itemId } from './content'

/*
 * Everything below is built from the editable content in /content (admin panel + Google Sheet).
 * Change wording and images there — not here.
 */
const nn = (i: number) => String(i + 1).padStart(2, '0')

export interface Product { key: string; name: string; description: string; solution: string; image: string }
export const products: Product[] = content.products.items.map((p) => ({
  key: itemId(p), name: p.name, description: p.description, solution: p.solution, image: img(p.image),
}))

export interface Solution { id: string; no: string; title: string; summary: string; detail: string; includes: string[]; image: string }
export const solutions: Solution[] = content.solutions.items.map((s, i) => ({
  id: itemId(s), no: nn(i), title: s.title, summary: s.summary, detail: s.detail, includes: s.includes || [], image: img(s.image),
}))

export interface Method { key: string; name: string; bestFor: string; description: string; blank: string; branded: string }
export const methods: Method[] = content.branding.items.map((m) => ({
  key: itemId(m), name: m.name, bestFor: m.bestFor, description: m.description, blank: img(m.blank), branded: img(m.branded),
}))

export interface Industry { key: string; name: string; line: string; image: string }
export const industries: Industry[] = content.industries.items.map((x) => ({ key: itemId(x), name: x.name, line: x.line, image: img(x.image) }))

type IconKey = keyof typeof assets.icons
export const values = content.why.items.map((v, i) => ({
  no: nn(i), icon: (v.icon in assets.icons ? v.icon : 'curation') as IconKey, title: v.title, text: v.text,
}))

export const clients = content.clients.logos.map((c) => ({ name: c.name, src: img(c.logo) })).filter((c) => c.src)

export const budgets = ['₹200 – ₹500', '₹500 – ₹1,000', '₹1,000 – ₹1,500', 'Above ₹1,500']
export const quantities = ['Minimum 100', '100 – 500', '500 – 1,000', 'Above 1,000']

/** "How we work" roadmap */
const stepIcons = ['phone', 'clipboard', 'grid', 'stamp', 'box', 'truck'] as const
export type StepIcon = (typeof stepIcons)[number]
export const steps = content.process.steps.map((s, i) => ({
  no: nn(i), title: s.title, text: s.text,
  icon: ((stepIcons as readonly string[]).includes(s.icon) ? s.icon : stepIcons[i % stepIcons.length]) as StepIcon,
}))
