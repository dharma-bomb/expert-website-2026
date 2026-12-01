import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/inter'
import './index.css'
import { loadSheetOverrides } from './content/content'

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

// Apply any live changes from the Google Sheet first, then load the site (which reads the content).
loadSheetOverrides().finally(() =>
  import('./App').then(({ default: App }) => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  }),
)
