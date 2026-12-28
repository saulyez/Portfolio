import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import './index.css'
import { LENGTH } from './journey'
import { Campus } from './ui/Campus'
import { Hero } from './ui/Hero'
import { followHash } from './ui/navigate'
import { Projects } from './ui/Projects'
import { Route } from './ui/Route'
import { Skills } from './ui/Skills'
import { About, Contact, Education, Experience, Tagline } from './ui/Stops'
import { Backdrop } from './world/Backdrop'

function App() {
  useEffect(followHash, [])
  return (
    <>
      <a href="#main" className="skip focus-ring button-sm">Skip to content</a>
      <Backdrop />
      <Campus />
      <Route />
      {/* The tall main element gives the page its scroll distance. */}
      <main id="main" tabIndex={-1} className="jump-fade relative outline-none" style={{ height: `${(LENGTH + 1) * 100}vh` }}>
        <Hero />
        <About />
        <Education />
        <Experience />
        <Projects />
        <Skills />
        <Tagline />
        <Contact />
      </main>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
