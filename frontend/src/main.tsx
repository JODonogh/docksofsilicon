import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// Load only the active study's styles. The original thread uses global SVG rules.
const study = new URLSearchParams(location.search).get('study')
const entry = study === 'price' ? import('./price/PriceStudy.tsx') : import('./App.tsx')

entry.then(({ default: App }) => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
