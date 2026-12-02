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
  | { page: 'notfound' }

export function routeFor(pathname: string): Route {
  const p = pathname.replace(/\/index\.html$/, '/').replace(/\/+$/, '/') || '/'
  if (p === '/') return { page: 'home' }
  if (p === '/products/' || p === '/products') return { page: 'catalog' }
  const m = p.match(/^\/products\/([a-z0-9-]+)\/?$/)
  if (m) return { page: 'product', slug: m[1] }
  return { page: 'notfound' }
}
