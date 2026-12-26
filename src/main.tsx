import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import { Hero } from './ui/Hero'
import { Nav } from './ui/Nav'
import { Backdrop } from './world/Backdrop'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <a href="#main" className="skip focus-ring button-sm">Skip to content</a>
    <Backdrop />
    <Nav />
    {/* The tall main element gives the page its scroll distance. */}
    <main id="main" tabIndex={-1} className="relative h-[450vh] outline-none">
      <Hero />
    </main>
  </StrictMode>,
)
