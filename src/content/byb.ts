export type BybItem = {
  id: string; type: 'Box' | 'Card' | 'Product'; name: string; description: string; image: string
  price: number | null; moq: number | null; lead_time: number | null
  size: string; material: string; fits: string; colour: string
  text_color: string; text_pos: string; text_style: string; sort: number | null
}
const d = (type: 'Box' | 'Card', id: string, name: string, description: string, fits: string, extra: Partial<BybItem> = {}): BybItem => ({
  id, type, name, description, image: '', price: null, moq: null, lead_time: null, size: '', material: '', fits, colour: '',
  text_color: '#2a2a2a', text_pos: 'Middle', text_style: 'Serif', sort: null, ...extra,
})
/** Shown until boxes and cards are added in the admin panel (BYB page). */
export const defaultBoxes: BybItem[] = [
  d('Box', 'rigid', 'Classic Rigid Box', 'Sturdy lid-and-base box with a clean premium finish. The all-rounder for festive and onboarding hampers.', '4 to 8 items'),
  d('Box', 'magnetic', 'Magnetic Flip Box', 'Book-style box that closes with a magnet. Looks great for leadership and VIP gifting.', '3 to 6 items'),
  d('Box', 'kraft', 'Eco Kraft Box', 'Recyclable kraft box with paper filler. Sustainable choice for CSR and green campaigns.', '3 to 7 items'),
  d('Box', 'basket', 'Cane Hamper Basket', 'Handwoven basket with a wrapped finish. Ideal for Diwali and festival hampers.', '5 to 10 items'),
]
export const defaultCards: BybItem[] = [
  d('Card', 'plain', 'Plain white card', 'Your message in a clean print on white card.', 'Matte white'),
  d('Card', 'festive', 'Festive greeting card', 'Warm festive card for Diwali, Pongal, New Year and more.', 'Gloss, gold accents', { text_color: '#7a3b00' }),
  d('Card', 'branded', 'Company branded card', 'Your logo and signature printed with your message.', 'Matte, logo on front'),
]

const ENDPOINT = ((import.meta.env.VITE_CONTENT_ENDPOINT as string | undefined) || (import.meta.env.VITE_ENQUIRY_ENDPOINT as string | undefined) || '').trim()
/** Boxes and cards from the admin panel (BYB page). Returns null if not reachable or empty. */
export async function loadByb(): Promise<BybItem[] | null> {
  if (!ENDPOINT) return null
  try {
    const r = await fetch(`${ENDPOINT}${ENDPOINT.includes('?') ? '&' : '?'}action=byb`, { redirect: 'follow' })
    const j = await r.json()
    if (j?.result !== 'success' || !Array.isArray(j.items) || !j.items.length) return null
    return (j.items as BybItem[]).sort((a, b) => (a.sort ?? 999) - (b.sort ?? 999))
  } catch { return null }
}
export const bybBranding = ['Logo on the box', 'Logo on products (where possible)', 'Branded ribbon / sticker seal', 'Custom printed sleeve', 'No branding']
export const bybSteps = ['Choose box', 'Add products', 'Select a card', 'Personalise']
export const bybCopy = {
  metaTitle: 'Build Your Box (BYB) | Custom corporate gift hampers | Expert Corporate Solutions',
  metaDescription: 'Build your own corporate gift box online: pick a box, choose products, add a message card, brand it with your logo and request a bulk quote from Expert Corporate Solutions, Chennai.',
  intro: 'Design a gift box your way in four quick steps. Pick the box, fill it with products from our catalogue, add a card and your branding, then send it to us as a quote request. We reply with a mock-up, price and lead time.',
  why: [
    { t: 'Made for bulk', d: 'Plan one box, order it for 25 or 2,500 people. We pack, brand and deliver across India.' },
    { t: 'Your brand on it', d: 'Logo on the box, ribbon, sleeve or card. We share a mock-up before production.' },
    { t: 'Real catalogue', d: 'Every product in your box comes from the Expert catalogue, with real MOQs and lead times.' },
  ],
}
