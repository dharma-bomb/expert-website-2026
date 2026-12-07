/**
 * Which page is showing. Set once per render: from the browser address in main.tsx,
 * and from the page being pre-rendered in entry-server.tsx.
 */
let current = '/'

export const setPath = (p: string) => { current = p || '/' }
export const currentPath = () => current
export const isHome = () => current === '/' || current === '/index.html'

/** "#about" on the home page stays "#about"; on other pages it becomes "/#about". */
export const homeHref = (href: string) => (href.startsWith('#') && !isHome() ? '/' + href : href)

export type Route =
  | { page: 'home' }
  | { page: 'catalog' }
  | { page: 'product'; slug: string }
  | { page: 'quote' }
  | { page: 'byb' }
  | { page: 'thanks' }
  | { page: 'privacy' }
  | { page: 'ai' }
  | { page: 'solution'; id: string }
  | { page: 'chennai' }
  | { page: 'notfound' }

export function routeFor(pathname: string): Route {
  const p = pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '/') || '/'
  if (p === '/') return { page: 'home' }
  if (p === '/products/' || p === '/products') return { page: 'catalog' }
  if (p === '/byb/') return { page: 'byb' }
  if (p === '/quote/') return { page: 'quote' }
  if (p === '/thank-you/') return { page: 'thanks' }
  if (p === '/privacy/') return { page: 'privacy' }
  if (p === '/ai/') return { page: 'ai' }
  if (p === '/corporate-gifts-chennai/') return { page: 'chennai' }
  const sm = p.match(/^\/solutions\/([a-z0-9-]+)\/?$/)
  if (sm) return { page: 'solution', id: sm[1] }
  const m = p.match(/^\/products\/([a-z0-9-]+)\/?$/)
  if (m) return { page: 'product', slug: m[1] }
  return { page: 'notfound' }
}
