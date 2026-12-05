/**
 * Copy for the search landing pages: one page per solution plus a Chennai page.
 * Edit the text here; the pages, sitemap and structured data update on the next build.
 * Keep it factual: no claims about years, clients or certifications that are not on the website.
 */
export interface Faq { q: string; a: string }
export interface SolutionCopy { h1: string; intro: string; who: string[]; why: string; faqs: Faq[]; metaTitle: string; metaDescription: string }

const SHARED_FAQ: Faq[] = [
  { q: 'How do I place an order?', a: 'Add products to your quote list or send us your requirement. We reply with a quote, a mock-up for approval and a delivery plan. Every order is confirmed by quote; there is no online checkout.' },
  { q: 'Are the prices shown with GST?', a: 'No. Prices on the website are in INR and exclude GST. The GST rate and HSN code for each product are shown on its page.' },
]

export const solutionCopy: Record<string, SolutionCopy> = {
  'corporate-gifting': {
    metaTitle: 'Corporate gifting in Chennai | Festive, client and employee gifts',
    metaDescription: 'Corporate gifts for clients, partners and teams, branded and delivered from Chennai across India. Festive hampers, premium gifts and custom packaging. Request a quote.',
    h1: 'Corporate gifting in Chennai and across India',
    intro: 'Good corporate gifts say the right thing to the right person. We help HR, marketing and procurement teams choose gifts that suit the occasion and the relationship, brand them with your logo, pack them well and deliver them to offices or homes across India.',
    who: ['HR and admin teams planning festive or milestone gifting', 'Sales and marketing teams thanking clients and partners', 'Founders and leadership gifting key accounts', 'Procurement teams that need one reliable vendor for bulk gifts'],
    why: 'You get curated options rather than a long catalogue to sift through, clear minimum order quantities and price tiers on every product, and a mock-up for your approval before production.',
    faqs: [
      { q: 'Can you gift to clients in different cities?', a: 'Yes. We deliver across India. Tell us the cities and quantities in your quote request and we plan the dispatch.' },
      { q: 'Can the gifts carry our logo and a personal note?', a: 'Yes. Most products can be branded with your logo, and kits can include a personalised note or card.' },
      ...SHARED_FAQ,
    ],
  },
  'branded-merchandise': {
    metaTitle: 'Branded merchandise in Chennai | Bags, drinkware, stationery',
    metaDescription: 'Custom branded bags, bottles, tech accessories and stationery for companies. Minimum orders, price tiers and lead times shown on every product. Chennai, delivery across India.',
    h1: 'Branded merchandise for companies in Chennai and India',
    intro: 'Merchandise works when people keep using it. We source bags, drinkware, desk and tech accessories and stationery that are useful in daily life, then add your branding so your name stays in view.',
    who: ['Companies building a merchandise range for staff or customers', 'Marketing teams running campaigns and loyalty programmes', 'Offices that want a consistent look for bags, bottles and stationery'],
    why: 'We match the branding method to the material, so logos stay sharp, and every product page shows its MOQ, price tiers and lead time up front.',
    faqs: [
      { q: 'What is the minimum order for branded merchandise?', a: 'It depends on the product. The minimum order quantity is shown on every product page.' },
      { q: 'Which branding methods do you offer?', a: 'Screen printing, embroidery, DTF, UV printing, laser engraving and sublimation. We recommend the one that suits each product.' },
      ...SHARED_FAQ,
    ],
  },
  'uniforms-apparel': {
    metaTitle: 'Corporate uniforms and branded T-shirts in Chennai',
    metaDescription: 'Corporate T-shirts, polo shirts, jackets and staff uniforms with printing or embroidery in your brand colours. Size-run planning and bulk orders from Chennai.',
    h1: 'Corporate uniforms and branded apparel in Chennai',
    intro: 'Team wear should look consistent and feel good to wear all day. We supply T-shirts, polos, jackets and uniforms in suitable fabrics and fits, with printing or embroidery matched to your brand colours.',
    who: ['Companies outfitting teams, sales staff or support staff', 'Event and activation teams that need matching tees', 'HR teams planning welcome kits or annual-day wear'],
    why: 'We help plan the size run so a whole team is covered, and confirm a sample or mock-up before bulk production.',
    faqs: [
      { q: 'Can you help us plan sizes for a large team?', a: 'Yes. Share headcount and, if you have them, size splits. We help plan a size run and advise on spares.' },
      { q: 'Printing or embroidery for polo shirts?', a: 'Embroidery gives a premium finish on polos and jackets. Printing suits T-shirts and large artwork. We recommend per product.' },
      ...SHARED_FAQ,
    ],
  },
  'promotional-products': {
    metaTitle: 'Promotional products and giveaways in Chennai',
    metaDescription: 'Cost-effective branded giveaways for campaigns, trade shows and activations. Pens, bottles, bags and more with bulk customisation. Request a quote from Chennai.',
    h1: 'Promotional products and giveaways in Chennai',
    intro: 'Giveaways should give you impact per rupee. We help you pick practical products for campaigns, trade shows and activations, and brand them in bulk so they last beyond the event.',
    who: ['Marketing teams planning campaigns and launches', 'Teams exhibiting at trade shows and expos', 'Brands running activations and customer events'],
    why: 'Price tiers on each product show how the unit price falls as quantity rises, so you can plan a budget before you ask for a quote.',
    faqs: [
      { q: 'How do I keep a giveaway budget under control?', a: 'Check the price tiers on each product, then tell us your budget per unit in the quote request. We suggest options that fit.' },
      { q: 'Can you deliver before an event date?', a: 'Tell us the date when you request a quote. We confirm whether the lead time fits and plan production around it.' },
      ...SHARED_FAQ,
    ],
  },
  'welcome-kits': {
    metaTitle: 'Employee welcome kits in Chennai | Onboarding kits for new joiners',
    metaDescription: 'Custom employee welcome and joining kits: curated, branded, packed and delivered to offices or homes across India. Request a quote from Chennai.',
    h1: 'Employee welcome kits for new joiners',
    intro: 'A new joiner remembers the first week. We design onboarding kits that welcome people to your culture, with products chosen for daily use, custom packaging and a personalised note if you like, delivered to the office or to their home.',
    who: ['HR teams onboarding new employees every month', 'Companies hiring in batches, including campus joiners', 'Startups building a first-day experience'],
    why: 'We handle curation, branding, assembly and delivery as one job, so HR does not have to coordinate several vendors.',
    faqs: [
      { q: 'Can kits be sent to new joiners at home?', a: 'Yes. We can deliver to offices or to individual addresses. Share the list and timing with your quote request.' },
      { q: 'Can we choose the items in the kit?', a: 'Yes. We suggest combinations for different budgets and you approve the final kit before production.' },
      ...SHARED_FAQ,
    ],
  },
  'event-merchandise': {
    metaTitle: 'Event merchandise in Chennai | Conference kits and team-day merch',
    metaDescription: 'Event T-shirts, lanyards, bags and keepsakes for conferences, offsites and launches, delivered on schedule from Chennai across India.',
    h1: 'Event merchandise for conferences, offsites and launches',
    intro: 'Events run to a date, so merchandise has to arrive on time. We supply event tees, lanyards, bags and keepsakes, branded to your event theme and delivered on schedule.',
    who: ['Teams organising conferences and customer events', 'HR teams planning offsites and team days', 'Marketing teams preparing launch giveaways'],
    why: 'We plan backwards from your event date and tell you early if a product or branding method will not fit the timeline.',
    faqs: [
      { q: 'How early should we order event merchandise?', a: 'As early as you can. Lead times are shown on each product page. Share your event date and we confirm what fits.' },
      { q: 'Can you deliver to the event venue?', a: 'Yes. Give us the venue address and delivery window in your quote request.' },
      ...SHARED_FAQ,
    ],
  },
  'branding-customization': {
    metaTitle: 'Logo printing, embroidery and engraving in Chennai',
    metaDescription: 'Screen printing, embroidery, DTF, UV printing, laser engraving and sublimation for corporate products. Artwork preparation, sampling and quality checks from Chennai.',
    h1: 'Branding and customisation: the right technique for every product',
    intro: 'The same logo can look sharp on one product and poor on another. We match the branding method to the material and surface, prepare your artwork, and show a sample or mock-up for approval before production.',
    who: ['Companies branding products they already own or source', 'Teams unsure which method suits a material', 'Brands that need consistent logo placement across products'],
    why: 'Method selection, artwork preparation, sampling and quality checks are part of the job, not extras.',
    faqs: [
      { q: 'Which artwork files do you need?', a: 'A vector logo (AI, EPS, SVG or PDF) is best. If you only have a PNG or JPG, send it anyway and we advise on clean-up.' },
      { q: 'Do you show a sample before bulk production?', a: 'Yes. We share a mock-up for approval, and a physical sample where the order calls for it.' },
      ...SHARED_FAQ,
    ],
  },
  'awards-recognition': {
    metaTitle: 'Awards, trophies and engraved plaques in Chennai',
    metaDescription: 'Crystal, metal and wood awards, trophies and plaques, engraved for annual days, milestones and sales recognition. Presentation boxes available. Chennai.',
    h1: 'Awards, trophies and recognition gifts in Chennai',
    intro: 'Recognition should feel as good as it looks. We supply crystal, metal and wood awards, trophies and plaques, with precise laser engraving of names, titles and dates for annual days, milestones and sales achievements.',
    who: ['HR teams running annual awards and service recognition', 'Sales leaders rewarding targets and milestones', 'Companies recognising vendors, partners or long service'],
    why: 'Names and dates are engraved carefully and checked before dispatch, and awards can come in presentation boxes.',
    faqs: [
      { q: 'Can each award carry a different name?', a: 'Yes. Send a list of names and wording and we engrave each one.' },
      { q: 'Do awards come with presentation boxes?', a: 'Yes, presentation boxes are available. Mention it in your quote request.' },
      ...SHARED_FAQ,
    ],
  },
}

export const chennaiCopy = {
  metaTitle: 'Corporate gifts in Chennai | Branded gifts, uniforms and merchandise',
  metaDescription: 'Corporate gifting, branded merchandise, uniforms and employee welcome kits from Chennai, delivered across India. See products with MOQ, price tiers and lead times.',
  h1: 'Corporate gifts in Chennai, delivered across India',
  intro: 'Expert Corporate Solutions is based in Chennai, Tamil Nadu. We help companies choose, brand and deliver corporate gifts, branded merchandise, uniforms, welcome kits and event merchandise, for teams in Chennai and offices across India.',
  areas: 'Companies in Chennai, including Thiruverkadu, Ambattur, Poonamallee, Guindy, OMR, Porur and Anna Nagar, work with us, and we deliver to other cities across India as well.',
  points: [
    ['Curated, not overwhelming', 'We suggest options that fit your occasion and budget instead of handing you a catalogue to sort through.'],
    ['Clear numbers up front', 'Every product shows its minimum order quantity, price tiers, GST rate and lead time. Prices are in INR and exclude GST.'],
    ['Branded properly', 'We choose the branding method for each material, then share a mock-up for your approval before production.'],
    ['Delivered across India', 'One order can go to an office, a venue or many addresses.'],
  ] as [string, string][],
  faqs: [
    { q: 'Are you based in Chennai?', a: 'Yes. Our office is in Thiruverkadu, Chennai, Tamil Nadu, and we deliver across India.' },
    { q: 'What can I order from you?', a: 'Corporate gifts, branded merchandise, uniforms and apparel, promotional products, employee welcome kits, event merchandise, branding and customisation, and awards.' },
    ...SHARED_FAQ,
  ] as Faq[],
}
