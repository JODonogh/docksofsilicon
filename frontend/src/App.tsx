import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import './App.css'

type Point = { x: number; y: number; pressure: number }
const origin: Point = { x: 405, y: 260, pressure: .5 }

function withinScene(x: number, y: number, pressure = .5): Point {
  return { x: Math.max(25, Math.min(975, x)), y: Math.max(25, Math.min(460, y)), pressure }
}

function blend(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
    pressure: a.pressure + (b.pressure - a.pressure) * t }
}

// Round only gentle turns. A deliberate corner survives exactly where it was drawn.
function smooth(points: Point[]): Point[] {
  const result = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1]
    const ab = Math.hypot(b.x - a.x, b.y - a.y)
    const bc = Math.hypot(c.x - b.x, c.y - b.y)
    const cosine = ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) / (ab * bc)
    if (cosine < .65) {
      result.push(b)
    } else {
      const start = blend(a, b, .5), end = blend(b, c, .5)
      for (let j = 0; j <= 4; j++) {
        const t = j / 4
        result.push(blend(blend(start, b, t), blend(b, end, t), t))
      }
    }
  }
  if (points.length > 1) result.push(points[points.length - 1])
  return result
}

// An angled nib changes width with direction; pen input also supplies pressure.
function inkOutline(points: Point[]) {
  if (points.length < 2) return ''
  const curve = smooth(points)
  const left: string[] = [], right: string[] = []
  let distance = 0
  curve.forEach((point, i) => {
    const a = curve[Math.max(0, i - 1)], b = curve[Math.min(curve.length - 1, i + 1)]
    distance += Math.hypot(point.x - a.x, point.y - a.y)
    const angle = Math.atan2(b.y - a.y, b.x - a.x)
    const nib = Math.abs(Math.sin(angle - Math.PI / 3))
    const grain = .9 + .1 * Math.sin(distance * .19)
    const half = (.65 + 4.7 * nib * (.45 + point.pressure)) * grain
    const nx = -Math.sin(angle) * half, ny = Math.cos(angle) * half
    left.push((point.x + nx).toFixed(2) + ' ' + (point.y + ny).toFixed(2))
    right.push((point.x - nx).toFixed(2) + ' ' + (point.y - ny).toFixed(2))
  })
  return 'M ' + [...left, ...right.reverse()].join(' L ') + ' Z'
}

function App() {
  const [points, setPoints] = useState<Point[]>([origin])
  const activePointer = useRef<number | null>(null)
  const tip = points[points.length - 1]

  function extend(samples: Point[]) {
    setPoints(previous => {
      const next = [...previous]
      for (const point of samples) {
        const last = next[next.length - 1]
        if (Math.hypot(point.x - last.x, point.y - last.y) >= 1.5) next.push(point)
      }
      return next.length === previous.length ? previous : next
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
    const samples = event.nativeEvent.getCoalescedEvents?.() || []
    extend((samples.length ? samples : [event.nativeEvent]).map(sample => withinScene(
      (sample.clientX - bounds.left) / bounds.width * 1000,
      (sample.clientY - bounds.top) / bounds.height * 500,
      sample.pointerType === 'pen' ? sample.pressure : .5,
    )))
  }

  function finish(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId === activePointer.current) activePointer.current = null
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15],
    }
    if (event.key === 'Escape') setPoints([origin])
    else if (directions[event.key]) {
      event.preventDefault()
      const [dx, dy] = directions[event.key]
      extend([withinScene(tip.x + dx, tip.y + dy)])
    }
  }

  return (
    <main>
      <svg className="scene" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="distance" x2="0" y2="1">
            <stop stopColor="#b6b2a7" stopOpacity=".73" />
            <stop offset="1" stopColor="#f3eddf" stopOpacity=".08" />
          </linearGradient>
          <linearGradient id="glass" x2="1" y2=".7">
            <stop stopColor="#f7f2e7" stopOpacity=".24" />
            <stop offset="1" stopColor="#57544b" stopOpacity=".32" />
          </linearGradient>
        </defs>
        {/* Flat silhouettes and a restrained distant layer. */}
        <path fill="url(#distance)" d="M0 155 82 128 318 198 548 130 548 105 585 105 585 74 615 74 615 117 687 94 687 40 698 40 698 91 730 80 730 13 739 13 739 77 855 48 1000 79 V365 H0Z" />
        <path fill="#10100e" d="M0 199 H63 V246 H125 V294 H192 V363 L360 378 588 410 780 428 1000 475 V500 H0Z" />
        <g stroke="#e8e1d3" strokeWidth="1.1">
          <path d="M42 207l-5 12m13-12-5 12m13-12-5 12M105 255l-5 12m13-12-5 12M169 304l-5 12m13-12-5 12" />
        </g>
        <path fill="url(#glass)" stroke="#6b6860" strokeWidth=".7" d="M711 349 894 293 1000 319 1000 390 711 359Z" />
        <path fill="#242320" d="M711 359 1000 390 1000 475Z" />
        <g fill="none" stroke="#272622" strokeWidth=".85">
          <path d="M125 254 C360 254 565 274 705 262 S853 265 866 267" />
          <path d="M125 267 C276 264 299 309 419 292 S686 275 866 267" />
        </g>
        <g fill="#171714"><circle cx="480" cy="265" r="3.2" /><circle cx="549" cy="282" r="3.2" /></g>
        {/* Ink striations hint at a breakdown in context. */}
        <g fill="none" stroke="#1b1a17">
          {Array.from({ length: 28 }, (_, i) => {
            const x = 814 + i * 5.1, y = 265 + Math.sin(i * 2.1) * 23
            return <path key={i} opacity={.12 + (i % 5) * .12} strokeWidth={i % 7 === 0 ? 2.3 : .55}
              d={`M ${x - 90 + Math.sin(i) * 65} ${y + 60} Q ${x} ${y} ${x + 45 + i * 4} ${y - 58 - i * 3}`} />
          })}
          {[852, 869, 875, 882, 890, 900, 906].map((x, i) =>
            <path key={x} opacity={.3 + i * .06} strokeWidth=".65" d={`M ${x} 0 V ${356 + i * 8}`} />)}
        </g>
        <path fill="#161512" d="M190 254 C253 256 289 252 309 219 C340 170 393 187 405 260 L401 260 C389 196 344 180 311 225 C287 258 248 258 190 255Z" />
        <path d="M285 246 Q302 233 315 215 Q351 176 386 210" fill="none" stroke="#161512" strokeWidth=".7" />
        <path className="ink" d={inkOutline(points)} />
      </svg>
      <button className="thread-tip" aria-label="Draw thread with drag or arrow keys"
        style={{ left: tip.x / 10 + '%', top: tip.y / 5 + '%' }}
        onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onKeyDown={keyboard} />
      <p>{points.length === 1 ? 'Draw from the blue circle.' : 'Keep drawing from the circle.'}</p>
      <button className="reset" onClick={() => setPoints([origin])} disabled={points.length === 1}>Reset</button>
    </main>
  )
}

export default App
