import {useRef, useState, type PointerEvent} from 'react'
import {planWithForecast, type Plan} from './agent.ts'
import {asText, limit, modes, readForecast, sketch, type Forecast, type Mode, type Point} from './forecast.ts'
import {closeDay, money, prices, sell, type Market, type Price} from './market.ts'
import Threads from './Threads.tsx'

type Props = {
  initialMode: Mode
  agent: Plan
  market?: Market
  onClose: () => void
}

export default function ForecastStudio({initialMode, agent, market, onClose}: Props) {
  const [mode, setMode] = useState(initialMode)
  const [forecast, setForecast] = useState<Forecast>({100: 900, 120: 800, 140: 500})
  // Keep the handwritten expression until another input edits its values.
  const [source, setSource] = useState<{mode: Mode, text: string} | null>(null)
  const draft = source?.mode === mode ? source.text : asText(mode, forecast)
  const valid = mode === 'Sketch' || readForecast(mode, draft) !== null

  const {best} = planWithForecast(agent.cash, forecast)

  function edit(text: string) {
    if (mode === 'Sketch') return
    setSource({mode, text})
    const parsed = readForecast(mode, text)
    if (parsed) setForecast(parsed)
  }

  return <>
    <section className="studio">
      <div className="row">
        <b>Day 03 / Sales forecast</b>
        <button onClick={onClose}>Back to study</button>
      </div>
      <h1>Will the agent change its price?</h1>
      <p>Edit the agent’s sales estimates for one decision. Both runs use the same market.</p>
      <div className="workbench">
        <div>
          <div className="modes" role="group" aria-label="Forecast input">
            {modes.map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}
          </div>
          {mode === 'Sketch' ?
            <p>Draw across the three prices. The stroke sets sales in steps of 10 units. Use the sliders for fine adjustments.</p>
            : <>
              <label htmlFor="forecast">Units sold at €100, €120 and €140</label>
              <textarea id="forecast" rows={2} spellCheck={false} value={draft}
                aria-invalid={!valid} aria-describedby="hint"
                onChange={event => edit(event.target.value)}/>
              <p id="hint">{mode === 'Write' ?
                'Enter three numbers separated by commas or use a sentence like the example.' :
                <>Use <code>sold = [900, 800, 500]</code>, a constant or a linear rule.</>}</p>
              <button className="example" onClick={() => edit(mode === 'Write' ?
                'I expect 700 units at each price.' : 'sold = 1500 - 5 * price')}>
                {mode === 'Write' ? 'Try “I expect 700 units at each price.”' : 'Try sold = 1500 − 5 × price'}
              </button>
              {!valid && <p role="alert">Use the format above with whole results from 0 to 1,000. Other modes keep the last valid estimates.</p>}
            </>}
        </div>
        {valid && <SalesPlot forecast={forecast} chosen={best.price} editable={mode === 'Sketch'} onChange={next => {
          setSource(null)
          setForecast(next)
        }}/>}
      </div>
    </section>
    {valid && <Comparison agent={agent} market={market} best={best}/>}
  </>
}

type ComparisonProps = Pick<Props, 'agent' | 'market'> & {best: ReturnType<typeof planWithForecast>['best']}

function Comparison({agent, market, best}: ComparisonProps) {
  const sale = market && sell(market, 3, best.price)
  const original = market && sell(market, 3, agent.best.price)
  const delta = sale && original ? sale.receipts - original.receipts : 0
  return <>
    <section className="comparison" aria-live="polite">
      <div className="row">
        <b>Day 03 closing cash</b>
        {market && <b>{delta === 0 ? 'No change in cash' :
          money(Math.abs(delta)) + (delta > 0 ? ' more' : ' less') + ' with your forecast'}</b>}
      </div>
      <table>
        <thead><tr><th>Plan</th><th>Price</th><th>Expected</th>{market && <th>Actual</th>}</tr></thead>
        <tbody>
          <tr><td>Agent alone</td><td>€{agent.best.price}</td><td>{money(agent.best.expected)}</td>
            {original && <td>{money(closeDay(agent.cash, original))}</td>}</tr>
          <tr><td>With your forecast</td><td>€{best.price}</td><td>{money(best.expected)}</td>
            {sale && <td>{money(closeDay(agent.cash, sale))}</td>}</tr>
        </tbody>
      </table>
      The agent expects to sell {best.sold} units at €{best.price}. Both runs start with {money(agent.cash)}.
      {sale && <> Customers requested {sale.requested} units and {sale.sold} sold.</>}
    </section>
    {sale && <Threads sale={sale}/>}
  </>
}

type PlotProps = {forecast: Forecast, chosen: Price, editable: boolean, onChange: (forecast: Forecast) => void}

function SalesPlot({forecast, chosen, editable, onChange}: PlotProps) {
  const stroke = useRef<Point[]>([])
  const [ink, setInk] = useState('')
  function draw(event: PointerEvent<SVGSVGElement>) {
    if (!editable || !event.isPrimary) return
    const svg = event.currentTarget
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      svg.setPointerCapture(event.pointerId)
      stroke.current = []
    } else if (!svg.hasPointerCapture(event.pointerId)) return
    const bounds = svg.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width
    const y = (event.clientY - bounds.top) / bounds.height
    stroke.current.push({price: 100 + 40 * x, units: limit * (1 - y)})
    setInk(line => line + ` ${100*x},${100*y}`)
    onChange(sketch(forecast, stroke.current))
  }

  const [a, b, c] = prices.map(price => (limit - forecast[price]) / 10)
  const path = `M0 ${a} C22 ${a} 32 ${b} 50 ${b} S82 ${c} 100 ${c}`
  return <div className="sales-plot">
    <div className="row">{prices.map(p => <b key={p}>{forecast[p]} units</b>)}</div>
    <div className="plot-area">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
        className={editable ? 'drawing' : ''} onPointerDown={draw} onPointerMove={draw}
        onPointerUp={draw} onLostPointerCapture={() => setInk('')}>
        <path d="M0 0H100 M0 50H100 M0 100H100 M0 0V100 M50 0V100 M100 0V100"
          stroke="#8887" fill="none" vectorEffect="non-scaling-stroke"/>
        <path d={path+' V100H0Z'} fill="var(--ink)"/>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={3} vectorEffect="non-scaling-stroke"/>
        {ink && <polyline points={ink} stroke="#59a2ff" strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke"/>}
      </svg>
      {[a, b, c].map((top, index) => <span key={index} style={{left: index*50+'%', top: top+'%'}}/>)}
    </div>
    <div className="row">{prices.map(price => <label key={price} className={price === chosen ? 'choice' : undefined}>
      €{price}{price === chosen && ' ✓'}
      {editable && <input type="range" min={0} max={limit} value={forecast[price]}
        aria-label={`Units sold at €${price}`}
        onChange={event => onChange({...forecast, [price]: event.target.valueAsNumber})}/>}
    </label>)}</div>
  </div>
}
