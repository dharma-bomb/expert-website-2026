// Server-side entry: renders the site to plain HTML at build time (pre-rendering).
// Used only by scripts/prerender.mjs, never shipped to the browser.
import { renderToString } from 'react-dom/server'
import App from './App'

export function render(): string {
  return renderToString(<App />)
}
