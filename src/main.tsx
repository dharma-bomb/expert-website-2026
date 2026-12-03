import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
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
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <Page path={location.pathname} />
      </StrictMode>,
    )
    setupWebMcp()
  }),
)
