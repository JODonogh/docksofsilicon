import {useRef, useState, type PointerEvent} from 'react'
import {money, names, type Edit, type Point, type Study} from './api.ts'
import type {useStudy} from './useStudy.ts'
import OutcomeFork from './OutcomeFork.tsx'

export type Mode = 'Write' | 'Code' | 'Sketch'
type Props = {mode: Mode | null, session: ReturnType<typeof useStudy>}

function asText(mode: Mode, [a, b, c]: number[]) {
  return mode === 'Code' ? `sold = [${a}, ${b}, ${c}]` : `I expect ${a}, ${b} and ${c} units.`
}

export default function ForecastStudio({mode, session}: Props) {
  const {study, controls, observer, pending, error, invalid, update} = session
  const {prices, agent, forecast, pinned, limit} = study
  const {units, best} = forecast
  const [source, setSource] = useState<{mode: Mode, text: string} | null>(null)
  const [prediction, setPrediction] = useState('')
  const [note, setNote] = useState('')
  if (!mode) return null

  const draft = source?.mode === mode ? source.text : asText(mode, units)
  const valid = !invalid || source?.mode !== mode
  const market = observer?.outcomes.find(row => row.id === observer.market)
  const busy = pending || !!error

  function edit(text: string) {
    if (!mode || mode === 'Sketch') return
    setSource({mode, text})
    update({forecast: mode === 'Write' ? {write: text} : {code: text}})
  }

  function adjust(next: Edit | null) {
    setSource(null)
    update({forecast: next})
  }

  function pin() {
    update({pinned: {units}, agentView: true})
    setPrediction('')
    setNote('')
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
            <label htmlFor="forecast">Units sold at {prices.map(p => '€'+p).join(', ')}</label>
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
            {!valid && <p role="alert">Use the format above with whole results from 0 to {limit.toLocaleString('en-IE')}. The last valid forecast is retained.</p>}
          </>}
          <div className="actions">
            <button disabled={!valid || busy} onClick={pin}>{pinned ? 'Replace pin' : 'Pin forecast'}</button>
            {pinned && <>
              <button onClick={() => adjust({units: pinned.units})}>Restore pin</button>
              <button onClick={() => update({pinned: null})}>Unpin</button>
            </>}
            <button onClick={() => adjust(null)}>Load tie</button>
            <button disabled={!valid || busy || units[2] === limit}
              onClick={() => adjust({units: units.with(2, units[2] + 1)})}>+1 unit at €{prices[2]}</button>
          </div>
        </div>
        {valid && <SalesPlot study={study} editable={mode === 'Sketch'} onChange={adjust}
          units={controls.forecast && 'units' in controls.forecast ? controls.forecast.units : units}/>}
      </div>
    </section>
    {valid && !error && <>
      <section className="decision-bar" aria-live="polite">
        <div>
          <b>With your forecast → €{best.price}</b>
          <p>{forecast.tie ? 'Receipts tie. The lower price wins. ' : ''}
            €{best.price} × {forecast.sold} = {money(forecast.receipts)} expected receipts.</p>
        </div>
        {!observer && <div className="actions">
          {pinned && <label>Which market will gain?
            <select value={prediction} onChange={e => setPrediction(e.target.value)}>
              <option value="">Skip prediction</option>
              {study.markets.map(id => <option key={id}>{names[id]}</option>)}
              <option>Neither</option>
            </select>
          </label>}
          <button className="primary" disabled={pending} onClick={() => update({agentView: false})}>Reveal outcomes →</button>
        </div>}
      </section>
      {observer && <OutcomeFork outcomes={observer.outcomes} pinned={!!pinned}
        before={observer.referencePrice} after={best.price}/>}
      <section className="comparison">
        <h2>Day 03 closing cash{market && ' · '+names[market.id]}</h2>
        <table>
          <thead><tr><th>Plan</th><th>Price</th><th>Expected</th>{market && <th>Actual</th>}</tr></thead>
          <tbody>{[
            {label: 'Agent alone', decision: agent.best, actual: market?.agentCash},
            ...(pinned ? [{label: 'Pinned', decision: pinned.best, actual: market?.previous}] : []),
            {label: 'Your forecast', decision: best, actual: market?.sale.closingCash},
          ].map(({label, decision, actual}) => <tr key={label}>
            <td>{label}</td><td>€{decision.price}</td><td>{money(decision.expected)}</td>
            {actual !== undefined && <td>{money(actual)}</td>}
          </tr>)}</tbody>
        </table>
        {market && <p>At €{best.price}, customers requested {market.sale.requested} units and {market.sale.sold} sold.</p>}
        {observer && pinned && <div className="reflection">
          {prediction && <p>You predicted a gain in {prediction === 'Neither' ? 'neither market' : prediction}.</p>}
          <label htmlFor="note">What surprised you?</label>
          <div className="actions">
            <input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="Keep a sentence about this edit"/>
            {!pending && <a download="price-discovery.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent([
              'Study 01 / Price discovery · Day 03',
              'Prices in order — '+prices.map(p => '€'+p).join(', '),
              'Before — '+asText('Write', pinned.units)+' → €'+pinned.best.price,
              'After — '+asText('Write', units)+' → €'+best.price,
              'Predicted gain — '+(prediction || 'Skipped'),
              ...observer.outcomes.map(m => names[m.id]+' — '+money(m.previous)+' → '+money(m.sale.closingCash)),
              note,
            ].join('\n'))}>Save note ↓</a>}
          </div>
        </div>}
      </section>
    </>}
  </>
}

type PlotProps = {
  study: Study
  units: number[]
  editable: boolean
  onChange: (forecast: Edit) => void
}

function shape(units: number[], limit: number) {
  const [a, b, c] = units.map(n => 100 - n * 100 / limit)
  return `M0 ${a} C22 ${a} 32 ${b} 50 ${b} S82 ${c} 100 ${c}`
}

function SalesPlot({study, units, editable, onChange}: PlotProps) {
  const {prices, pinned, limit, forecast} = study
  const chosen = forecast.best.price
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
    stroke.current.push({x, y})
    setInk(line => line + ` ${100*x},${100*y}`)
    if (event.type === 'pointerup') onChange({units, stroke: stroke.current})
  }

  const path = shape(units, limit)
  return <div className="sales-plot">
    <div className="row">{prices.map((p, i) => <b key={p}>{units[i]} units</b>)}</div>
    <div className="plot-area">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
        className={editable ? 'drawing' : ''} onPointerDown={draw} onPointerMove={draw}
        onPointerUp={draw} onLostPointerCapture={() => setInk('')}>
        <path d="M0 0H100 M0 50H100 M0 100H100 M0 0V100 M50 0V100 M100 0V100"
          stroke="#8887" fill="none" vectorEffect="non-scaling-stroke"/>
        <path d={path+' V100H0Z'} fill="var(--ink)"/>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={3} vectorEffect="non-scaling-stroke"/>
        {pinned && <path d={shape(pinned.units, limit)} stroke="var(--blue)" strokeDasharray="5 6" strokeWidth={2}
          fill="none" vectorEffect="non-scaling-stroke"/>}
        {ink && <polyline points={ink} stroke="var(--blue)" strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke"/>}
      </svg>
      {prices.map((price, i) => <span key={price} style={{left: i*50+'%', top: 100 - units[i]*100/limit+'%'}}/>)}
    </div>
    <div className="row">{prices.map((price, i) => <label key={price} className={price === chosen ? 'choice' : undefined}>
      €{price}{price === chosen && ' ✓'}
      {editable && <input type="range" min={0} max={limit} value={units[i]}
        aria-label={`Units sold at €${price}`}
        onChange={event => onChange({units: units.with(i, event.target.valueAsNumber)})}/>}
    </label>)}</div>
  </div>
}
