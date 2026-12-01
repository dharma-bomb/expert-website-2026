/**
 * ONE place for every image on the site.
 *
 * To replace an image: drop your file into /public/assets/<folder>/ and change the path here.
 * Cloudinary works too — paste a full URL, or use `cld()` below with your cloud name.
 *
 * Content images (products, solutions, industries, clients…) are chosen in the admin panel — see /content.
 */

import icCuration from '../assets/icons/extensive-portfolio.svg'
import icQuality from '../assets/icons/quaity-assurance.svg'
import icBranding from '../assets/icons/customisation.svg'
import icExecution from '../assets/icons/guaranteed-delivery.svg'
import icEndToEnd from '../assets/icons/end-to-end.svg'
import logoWhite from '../assets/expert-logo-white.svg'

const BASE = import.meta.env.BASE_URL

/** Optional Cloudinary helper: cld('expert/products/mug') -> optimised auto-format URL */
export const CLOUDINARY_CLOUD = '' // e.g. 'expert-corporate'
export function cld(publicId: string, width = 1200) {
  if (!CLOUDINARY_CLOUD) return ''
  return `https://res.cloudinary.com/${CLOUDINARY_CLOUD}/image/upload/f_auto,q_auto,w_${width}/${publicId}`
}

const local = (p: string) => `${BASE}assets/${p}`

export const assets = {
  /**
   * Company logo. Upload the official file to /public/assets/logo/ and set the path,
   * e.g. local('logo/expert-logo.svg'). While null, a plain text wordmark is shown
   * (it is NOT a recreation of the logo).
   */
  logo: local('logo/expert-logo.svg') as string | null,
  /** Light-on-dark version for the hero / dark navigation, if you have one. */
  logoOnDark: logoWhite as string | null,

  // Product, solution, branding, industry and client images are set in /content (admin panel).

  /** "Why Expert" icons */
  icons: { curation: icCuration, quality: icQuality, branding: icBranding, execution: icExecution, endToEnd: icEndToEnd },

  og: local('backgrounds/og-image.jpg'),
}


/**
 * Opening film (your 7 Flow clips, joined), extracted to WebP frames (10 fps) so it can be scrubbed by scrolling.
 * To replace it: export a new MP4 and run `npm run frames -- path/to/video.mp4` (see README).
 */
const SINGLE = import.meta.env.MODE === 'single'
export const sequence = {
  // the single-file preview uses every 2nd frame (fewer files to host); the real site uses all 476
  step: SINGLE ? 2 : 1,
  frames: SINGLE ? 238 : 476,
  fps: SINGLE ? 5 : 10,
  desktop: `${BASE}assets/sequence/desktop/`,
  // the single-file preview build serves one frame set to all screens (fewer files to host)
  mobile: import.meta.env.MODE === 'single' ? `${BASE}assets/sequence/desktop/` : `${BASE}assets/sequence/mobile/`,
  poster: `${BASE}assets/sequence/poster.webp`,
}
