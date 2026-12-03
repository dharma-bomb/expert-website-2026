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
  | { page: 'thanks' }
  | { page: 'privacy' }
  | { page: 'ai' }
  | { page: 'notfound' }

export function routeFor(pathname: string): Route {
  const p = pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '/') || '/'
  if (p === '/') return { page: 'home' }
  if (p === '/products/' || p === '/products') return { page: 'catalog' }
  if (p === '/quote/') return { page: 'quote' }
  if (p === '/thank-you/') return { page: 'thanks' }
  if (p === '/privacy/') return { page: 'privacy' }
  if (p === '/ai/') return { page: 'ai' }
  const m = p.match(/^\/products\/([a-z0-9-]+)\/?$/)
  if (m) return { page: 'product', slug: m[1] }
  return { page: 'notfound' }
}
