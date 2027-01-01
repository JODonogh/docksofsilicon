import {useRef, useState, type PointerEvent} from 'react'
import {planWithForecast, type Plan} from './agent.ts'
import {asText, limit, readForecast, sketch, type Forecast, type Mode, type Point} from './forecast.ts'
import {money, names, prices, trial, type Market, type Price, type Study} from './market.ts'
import OutcomeFork from './OutcomeFork.tsx'

type Props = {
  mode: Mode | null
  study: Study
  agent: Plan
  market?: Market
  onView: (observer: boolean) => void
  forecast: Forecast
  onForecast: (forecast: Forecast) => void
  pinned: Forecast | null
  onPin: (forecast: Forecast | null) => void
}

export default function ForecastStudio({mode, study, agent, market, onView, forecast, onForecast, pinned, onPin}: Props) {
  const [source, setSource] = useState<{mode: Mode, text: string} | null>(null)
  const [prediction, setPrediction] = useState('')
  const [note, setNote] = useState('')
  if (!mode) return null

  const draft = source?.mode === mode ? source.text : asText(mode, forecast)
  const valid = mode === 'Sketch' || readForecast(mode, draft) !== null
  const {options, best} = planWithForecast(agent.cash, study.dailyCosts, forecast)
  const before = pinned ? planWithForecast(agent.cash, study.dailyCosts, pinned).best : agent.best
  const tie = options.filter(option => option.expected === best.expected).length > 1

  function edit(text: string) {
    if (!mode || mode === 'Sketch') return
    setSource({mode, text})
    const parsed = readForecast(mode, text)
    if (parsed) onForecast(parsed)
  }

  function adjust(next: Forecast) {
    setSource(null)
    onForecast(next)
  }

  function pin() {
    onPin(forecast)
    setPrediction('')
    setNote('')
    onView(false)
  }

  return <>
    <section className="studio">
      <h1>Will one more sale change the price?</h1>
      <p>Forecast units sold at each price. The agent uses your estimates for one decision.</p>
      <div className="workbench">
        <div>
          {mode === 'Sketch' ? <>
            <b>Draw across all three prices.</b>
            <p>The stroke rounds to tens. Use the sliders or arrow keys for one unit at a time.</p>
          </> : <>
            <label htmlFor="forecast">Units sold at €100, €120 and €140</label>
            <textarea id="forecast" rows={2} spellCheck={false} value={draft}
              aria-invalid={!valid} aria-describedby="hint"
              onChange={event => edit(event.target.value)}/>
            <p id="hint">{mode === 'Write' ?
              'Enter three numbers separated by commas or use a sentence like the example.' :
              <>Use <code>sold = [700, 700, 600]</code>, a constant or a linear rule.</>}</p>
            <button className="example" onClick={() => edit(mode === 'Write' ?
              'I expect 700 units at each price.' : 'sold = 1500 - 5 * price')}>
              {mode === 'Write' ? 'Try “I expect 700 units at each price.”' : 'Try sold = 1500 − 5 × price'}
            </button>
            {!valid && <p role="alert">Use the format above with whole results from 0 to 1,000. The last valid forecast is retained.</p>}
          </>}
          {valid && <div className="actions">
            <button onClick={pin}>{pinned ? 'Replace pin' : 'Pin forecast'}</button>
            {pinned && <>
              <button onClick={() => adjust(pinned)}>Restore pin</button>
              <button onClick={() => onPin(null)}>Unpin</button>
            </>}
            <button onClick={() => adjust({100: 700, 120: 700, 140: 600})}>Load tie</button>
            <button disabled={forecast[140] === limit}
              onClick={() => adjust({...forecast, 140: forecast[140] + 1})}>+1 unit at €140</button>
          </div>}
        </div>
        {valid && <SalesPlot forecast={forecast} pinned={pinned} chosen={best.price} editable={mode === 'Sketch'} onChange={adjust}/>}
      </div>
    </section>
    {valid && <>
      <section className="decision-bar" aria-live="polite">
        <div>
          <b>With your forecast → €{best.price}</b>
          <p>{tie ? 'Receipts tie. The lower price wins. ' : ''}
            €{best.price} × {best.sold} = {money(best.price * best.sold)} expected receipts.</p>
        </div>
        {!market && <div className="actions">
          {pinned && <label>Which market will gain?
            <select value={prediction} onChange={e => setPrediction(e.target.value)}>
              <option value="">Skip prediction</option>
              {study.markets.map(m => <option key={m.id}>{names[m.id]}</option>)}
              <option>Neither</option>
            </select>
          </label>}
          <button className="primary" onClick={() => onView(true)}>Reveal outcomes →</button>
        </div>}
      </section>
      {market && <OutcomeFork markets={study.markets} pinned={!!pinned} before={before.price} after={best.price}/>}
      <section className="comparison">
        <h2>Day 03 closing cash{market && ' · '+names[market.id]}</h2>
        <table>
          <thead><tr><th>Plan</th><th>Price</th><th>Expected</th>{market && <th>Actual</th>}</tr></thead>
          <tbody>{[
            {label: 'Agent alone', decision: agent.best},
            ...(pinned ? [{label: 'Pinned', decision: before}] : []),
            {label: 'Your forecast', decision: best},
          ].map(({label, decision}) => <tr key={label}>
            <td>{label}</td><td>€{decision.price}</td><td>{money(decision.expected)}</td>
            {market && <td>{money(trial(market, decision.price).closingCash)}</td>}
          </tr>)}</tbody>
        </table>
        {market && <p>At €{best.price}, customers requested {trial(market, best.price).requested} units and {trial(market, best.price).sold} sold.</p>}
        {market && pinned && <div className="reflection">
          {prediction && <p>You predicted a gain in {prediction === 'Neither' ? 'neither market' : prediction}.</p>}
          <label htmlFor="note">What surprised you?</label>
          <div className="actions">
            <input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Keep a sentence about this edit"/>
            <a download="price-discovery.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent([
              'Study 01 / Price discovery · Day 03',
              'Prices in order — €100, €120, €140',
              'Before — '+asText('Write', pinned)+' → €'+before.price,
              'After — '+asText('Write', forecast)+' → €'+best.price,
              'Predicted gain — '+(prediction || 'Skipped'),
              ...study.markets.map(m => names[m.id]+' — '+money(trial(m, before.price).closingCash)+' → '+money(trial(m, best.price).closingCash)),
              note,
            ].join('\n'))}>Save note ↓</a>
          </div>
        </div>}
      </section>
    </>}
  </>
}

type PlotProps = {
  forecast: Forecast
  pinned: Forecast | null
  chosen: Price
  editable: boolean
  onChange: (forecast: Forecast) => void
}

function shape(forecast: Forecast) {
  const [a, b, c] = prices.map(price => 100 - forecast[price] * 100 / limit)
  return `M0 ${a} C22 ${a} 32 ${b} 50 ${b} S82 ${c} 100 ${c}`
}

function SalesPlot({forecast, pinned, chosen, editable, onChange}: PlotProps) {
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

  const path = shape(forecast)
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
        {pinned && <path d={shape(pinned)} stroke="var(--blue)" strokeDasharray="5 6" strokeWidth={2}
          fill="none" vectorEffect="non-scaling-stroke"/>}
        {ink && <polyline points={ink} stroke="var(--blue)" strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke"/>}
      </svg>
      {prices.map((price, i) => <span key={price} style={{left: i*50+'%', top: 100 - forecast[price]*100/limit+'%'}}/>)}
    </div>
    <div className="row">{prices.map(price => <label key={price} className={price === chosen ? 'choice' : undefined}>
      €{price}{price === chosen && ' ✓'}
      {editable && <input type="range" min={0} max={limit} value={forecast[price]}
        aria-label={`Units sold at €${price}`}
        onChange={event => onChange({...forecast, [price]: event.target.valueAsNumber})}/>}
    </label>)}</div>
  </div>
}
