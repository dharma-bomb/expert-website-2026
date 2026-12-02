/**
 * Site-wide configuration. Email, phone and location come from /content/company.json
 * (editable in the admin panel). Integrations are set here.
 *
 * Contact values left as `null` are hidden on the site until you fill them in.
 * Never put secrets here — this file ships to the browser.
 */
import { content } from '../content/content'
import { collections } from '../catalog/catalog'
import { solutions } from '../content/data'

const c = content.company

export const site = {
  name: 'Expert Corporate Solutions',
  shortName: 'Expert',
  location: c.location,
  tagline: "We don't just supply products. We create brand experiences.",
  url: 'https://www.expertcorporatesolutions.com',

  contact: {
    /** e.g. '+91 98xxx xxxxx' — add your verified number */
    phone: (c.phone || null) as string | null,
    /** verified sales address */
    email: (c.email || null) as string | null,
    website: 'www.expertcorporatesolutions.com',
    city: c.city,
  },

  /**
   * Google Apps Script web-app URL for enquiries (see /apps-script/README.md).
   * Set VITE_ENQUIRY_ENDPOINT in a .env file. When empty, the form says
   * integration is pending instead of pretending to submit.
   */
  enquiryEndpoint: (import.meta.env.VITE_ENQUIRY_ENDPOINT as string | undefined)?.trim() || '',

}

export type NavItem = { label: string; href: string; children?: { label: string; href: string; blurb?: string; solution?: string }[] }

export const nav: NavItem[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  {
    label: 'Solutions', href: '#solutions',
    children: [
      { label: 'All solutions', href: '#solutions' },
      ...solutions.map((s) => ({ label: s.title, href: `#solution-${s.id}`, solution: s.id })),
    ],
  },
  {
    label: 'Category', href: '/products/',
    children: [
      { label: 'All products', href: '/products/' },
      ...collections.map((c) => ({ label: c.name, href: `/products/?collection=${c.slug}`, blurb: c.blurb })),
    ],
  },
  { label: 'How we work', href: '#how-we-work' },
  { label: 'Contact', href: '#contact' },
]
