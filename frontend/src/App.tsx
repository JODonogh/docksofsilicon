import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import './App.css'

type Point = { x: number; y: number }
const origin: Point = { x: 420, y: 250 }

function withinScene(x: number, y: number): Point {
  return { x: Math.max(20, Math.min(980, x)), y: Math.max(20, Math.min(430, y)) }
}

function strokePath(points: Point[]) {
  // Quadratic curves through the midpoints soften the sampled pointer positions.
  const [first, ...rest] = points
  let path = 'M ' + first.x + ' ' + first.y
  let previous = first
  for (const point of rest) {
    path += ' Q ' + previous.x + ' ' + previous.y + ' ' +
      (previous.x + point.x) / 2 + ' ' + (previous.y + point.y) / 2
    previous = point
  }
  return path + ' L ' + previous.x + ' ' + previous.y
}

function App() {
  const [points, setPoints] = useState<Point[]>([origin])
  const activePointer = useRef<number | null>(null)
  const tip = points[points.length - 1]

  function extend(point: Point) {
    setPoints(previous => {
      const last = previous[previous.length - 1]
      return Math.hypot(point.x - last.x, point.y - last.y) < 2
        ? previous : [...previous, point]
    })
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (activePointer.current !== null || event.button !== 0) return
    activePointer.current = event.pointerId
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId !== activePointer.current) return
    const bounds = event.currentTarget.parentElement!.getBoundingClientRect()
    extend(withinScene(
      (event.clientX - bounds.left) / bounds.width * 1000,
      (event.clientY - bounds.top) / bounds.height * 500,
    ))
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId === activePointer.current) activePointer.current = null
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const directions: Record<string, Point> = {
      ArrowLeft: { x: -15, y: 0 }, ArrowRight: { x: 15, y: 0 },
      ArrowUp: { x: 0, y: -15 }, ArrowDown: { x: 0, y: 15 },
    }
    if (event.key === 'Escape') {
      setPoints([origin])
    } else if (directions[event.key]) {
      event.preventDefault()
      const delta = directions[event.key]
      extend(withinScene(tip.x + delta.x, tip.y + delta.y))
    }
  }

  return (
    <main>
      <svg viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 210 232 C 320 232 275 55 340 150 S 235 310 300 250 S 390 330 420 250" />
        <path d={strokePath(points)} />
      </svg>
      <button className="thread-tip" aria-label="Draw thread with drag or arrow keys"
        style={{ left: tip.x / 10 + '%', top: tip.y / 5 + '%' }}
        onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onKeyDown={keyboard} />
      <p>{points.length === 1 ? 'Draw from the blue circle.' : 'Keep drawing from the circle.'}</p>
      <button className="reset" onClick={() => setPoints([origin])} disabled={points.length === 1}>
        Reset
      </button>
    </main>
  )
}

export default App
