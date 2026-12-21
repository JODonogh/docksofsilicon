import { useState } from 'react'
import './App.css'

function App() {
  const [pull, setPull] = useState(0)
  const slack = 1 - pull / 100
  const tip = 420 + 3 * pull

  return (
    <main>
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M 210 232 C 320 232 275 ${250 - 195 * slack} 340 ${250 - 100 * slack}
                  S ${235 + pull} ${250 + 60 * slack} ${300 + pull} 250
                  S 390 ${250 + 80 * slack} ${tip} 250`} />
        <path d={`M ${tip} 250 H 720`} strokeDasharray="1 9" opacity=".55" />
        <g opacity={Math.max(0, (pull - 65) / 35)}>
          <path d="M 720 250 C 800 250 790 185 906 185" />
          <path d="M 720 250 C 800 250 760 343 788 343" />
        </g>
      </svg>
      <span aria-hidden="true">✦</span>
      <input type="range" min="0" max="100" value={pull} aria-label="Pull the thread"
        onChange={event => setPull(event.currentTarget.valueAsNumber)} />
      <p aria-live="polite">
        {pull === 100 ? 'Two threads. Pull back to loosen them.' : 'Pull the blue circle towards the light.'}
      </p>
    </main>
  )
}

export default App
