import type { ReactNode } from 'react'
import { SmoothScroll } from '../../lib/motion'
import { DetailProvider } from './Detail'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { Cursor } from './Cursor'

/** Header, footer, smooth scroll and cursor shared by every page. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <SmoothScroll>
      <DetailProvider>
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
        <Cursor />
      </DetailProvider>
    </SmoothScroll>
  )
}
