import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import './index.css'
import { loadSheetOverrides } from './content/content'
import { setPath } from './lib/route'
import { setupWebMcp } from './lib/webmcp'

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// Apply any live changes from the Google Sheet first, then load the site (which reads the content).
loadSheetOverrides().finally(() =>
  import('./Router').then(({ Page }) => {
    setPath(location.pathname)
    const root = document.getElementById('root')!
    const app = (
      <StrictMode>
        <Page path={location.pathname} />
      </StrictMode>
    )
    // The page is already in the HTML (pre-rendered): hydrate it instead of rebuilding it.
    // If something differs (e.g. live sheet edits, a filtered catalogue), React quietly re-renders that part.
    if (root.firstElementChild) hydrateRoot(root, app, { onRecoverableError: () => {} })
    else createRoot(root).render(app)
    setupWebMcp()
  }),
)
