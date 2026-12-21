import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { advancePull, releaseVelocity, type Motion } from './pullPhysics'
import './App.css'

function App() {
  const [motion, setMotion] = useState<Motion>({ pull: 0, velocity: 0, reached: false })
  const current = useRef(motion)
  const frame = useRef(0)
  const gesture = useRef<{ id: number; time: number; velocity: number } | null>(null)
  const { pull, reached } = motion
  const slack = 1 - pull / 100
  const tip = 420 + 3 * pull

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function show(next: Motion) {
    current.current = next
    setMotion(next)
  }

  function start(event: PointerEvent<HTMLInputElement>) {
    if (event.button !== 0 || gesture.current) return
    cancelAnimationFrame(frame.current)
    gesture.current = { id: event.pointerId, time: performance.now(), velocity: 0 }
  }

  function change(pull: number) {
    const now = performance.now()
    const active = gesture.current
    if (active) {
      const elapsed = Math.max(8, now - active.time)
      active.velocity = (pull - current.current.pull) * 1000 / elapsed
      active.time = now
    }
    show({ pull, velocity: 0, reached: pull === 100 || (current.current.reached && pull >= 65) })
  }

  function finish(event: PointerEvent<HTMLInputElement>) {
    const active = gesture.current
    if (active?.id !== event.pointerId) return
    gesture.current = null
    let time = performance.now()
    const velocity = releaseVelocity(current.current.pull, active.velocity, time - active.time)
    show({ ...current.current, velocity })
    function animate(now: number) {
      show(advancePull(current.current, Math.min(.05, (now - time) / 1000)))
      time = now
      if (current.current.velocity) frame.current = requestAnimationFrame(animate)
    }
    if (velocity) frame.current = requestAnimationFrame(animate)
  }

  function cancel() {
    gesture.current = null
    cancelAnimationFrame(frame.current)
    show({ ...current.current, velocity: 0 })
  }

  return (
    <main>
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M 210 232 C 320 232 275 ${250 - 195 * slack} 340 ${250 - 100 * slack}
                  S ${235 + pull} ${250 + 60 * slack} ${300 + pull} 250
                  S 390 ${250 + 80 * slack} ${tip} 250`} />
        <path d={`M ${tip} 250 H 720`} strokeDasharray="1 9" opacity=".55" />
        <g opacity={reached ? 1 : 0} style={{ transition: 'opacity 180ms' }}>
          <path d="M 720 250 C 800 250 790 185 906 185" />
          <path d="M 720 250 C 800 250 760 343 788 343" />
        </g>
      </svg>
      <span aria-hidden="true">✦</span>
      <input type="range" min="0" max="100" step="any" value={pull} aria-label="Pull the thread"
        onPointerDown={start} onPointerUp={finish} onPointerCancel={cancel}
        onLostPointerCapture={event => { if (gesture.current?.id === event.pointerId) cancel() }}
        onKeyDown={cancel} onChange={event => change(event.currentTarget.valueAsNumber)} />
      <p aria-live="polite">
        {reached ? 'Two threads. Pull back to loosen them.' : 'Pull the blue circle towards the light.'}
      </p>
    </main>
  )
}

export default App
