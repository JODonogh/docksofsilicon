import {Suspense, use, useState} from 'react'
import {plan} from './agent.ts'
import {loadStudy, memory, money, names, prices, trial, type MarketId, type Price, type Study} from './market.ts'
import {modes, type Forecast, type Mode} from './forecast.ts'
import ForecastStudio from './ForecastStudio.tsx'
import Threads from './Threads.tsx'
import './price.css'

// This module is loaded only for the study. StrictMode and edits share one request.
const snapshot = loadStudy().catch((error: unknown) =>
  error instanceof Error ? error : new Error('Could not load the study.'))

export default function PriceStudy() {
  return <Suspense fallback={<main className="loading">Opening price discovery…</main>}>
    <StudyEntry/>
  </Suspense>
}

function StudyEntry() {
  const result = use(snapshot)
  const [reset, setReset] = useState(0)
  if (result instanceof Error) return <main className="loading" role="alert">
    <h1>Price discovery is unavailable.</h1>
    <p>{result.message}</p>
    <p>Check that Spring is running and that Vite can reach /api/studies/price.</p>
    <button onClick={() => location.reload()}>Retry</button>
  </main>
  return <Workspace key={reset} study={result} onReset={() => setReset(reset + 1)}/>
}

function Workspace({study, onReset}: {study: Study, onReset: () => void}) {
  const [marketId, setMarketId] = useState<MarketId>('limited-stock')
  const [observer, setObserver] = useState(true)
  const [signal, setSignal] = useState(false)
  const [prior, setPrior] = useState(50)
  const [tested, setTested] = useState<Price | null>(null)
  const [mode, setMode] = useState<Mode | null>(null)
  const [forecast, setForecast] = useState<Forecast>({100: 700, 120: 700, 140: 600})
  const [pinned, setPinned] = useState<Forecast | null>(null)
  const market = study.markets.find(m => m.id === marketId)!
  const history = memory(market, signal)
  const agent = plan(study, history, prior)
  const sale = tested === null ? market.history[1] : trial(market, tested)
  const gap = sale.requested - sale.sold

  function tryPrice(price: Price) {
    setTested(price)
    setObserver(true)
  }

  return <main className="study">
    <aside>
      <header>
        <a href="?study=thread" title="Open the original thread study">
          <svg width="35" height="35" viewBox="0 0 36 36" aria-hidden="true">
            <g stroke="currentColor" fill="none" strokeWidth="2.3">
              <circle cx="13" cy="23" r="11"/><circle cx="23" cy="13" r="11"/>
            </g>
          </svg>
          Docks of Silicon
        </a>
      </header>
      <section>
        <div className="row"><b><i className="dot"/>Agent 01</b><small>Paused · Day 02</small></div>
        {mode ? <>
          <p>Sales forecast · Day 03</p>
          <table className="estimates">
            <thead><tr><th>Price</th>{pinned && <th>Before</th>}<th>Now</th></tr></thead>
            <tbody>{prices.map(price => <tr key={price}>
              <td>€{price}</td>{pinned && <td>{pinned[price]}</td>}
              <td className={pinned && pinned[price] !== forecast[price] ? 'changed' : ''}>{forecast[price]}</td>
            </tr>)}</tbody>
          </table>
        </> : <>
          <p>Last price tested</p>
          <strong>€{history[1].price}</strong>
        </>}
      </section>
      <section>
        <b>Market memory</b>
        <table>
          <thead><tr><th>Day</th><th>Price</th><th>Sold</th></tr></thead>
          <tbody>{history.map(row => <tr key={row.day}>
            <td><i className="dot"/>0{row.day}</td><td>€{row.price}</td><td>{row.sold.toLocaleString('en-IE')}</td>
          </tr>)}</tbody>
        </table>
        <div className="row">Cash on hand <b>{money(agent.cash)}</b></div>
      </section>
      <section>
        <label><input type="checkbox" checked={signal} onChange={e => setSignal(e.target.checked)}/> Give stock signal</label>
        <p>{signal ? (history[1].soldOut ? 'Sold out on day 02.' : 'Stock remained on day 02.') : 'The agent sees prices and sales only.'}</p>
        <label>Initial chance of limited stock · {prior}%
          <input type="range" min="1" max="99" value={prior} onChange={e => setPrior(e.target.valueAsNumber)}/>
        </label>
      </section>
      <section aria-live="polite">
        Agent alone <strong>€{agent.best.price}</strong>
        {money(agent.best.expected)} expected closing cash
        <p>Rule-based agent · No model calls</p>
        <a className="inspect" href="#decision">Inspect decision <span>↓</span></a>
      </section>
    </aside>
    <div className="canvas">
      <header className="study-tools">
        <div className="row">
          <b>Study 01 <span>/</span> Price discovery</b>
          {observer && <select aria-label="Market" value={marketId}
            onChange={e => setMarketId(e.target.value as MarketId)}>
            {study.markets.map(m => <option value={m.id} key={m.id}>{names[m.id]}</option>)}
          </select>}
        </div>
        <button aria-pressed={!observer} onClick={() => {setTested(null); setObserver(false)}}>Agent view</button>
        <button aria-pressed={observer} onClick={() => setObserver(true)}>Observer</button>
        <button onClick={onReset}>↺ Reset</button>
      </header>
      <nav className="modes" aria-label="Study workspace">
        <button aria-pressed={!mode && tested === null} onClick={() => {setMode(null); setTested(null)}}>Day 02</button>
        <span>Day 03 forecast</span>
        {modes.map(m => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}
      </nav>
      {!mode && <>
        <section className="introduction" aria-live="polite">
          <h1>{!observer ? 'Why did sales fall by 300 units?' : tested !== null ?
            'Day 03 closes at '+money(sale.closingCash)+'.' : gap ? 'Stock ran out at 700 units.' : 'Demand fell by 300 units.'}</h1>
          <p>{observer ? <>Customers requested {sale.requested.toLocaleString('en-IE')} units. We shipped {sale.sold.toLocaleString('en-IE')}. {gap ? gap+' went unfilled.' : 'Every order was filled.'}</> :
            signal ? 'The stock signal leaves one explanation in this study.' : 'Both markets fit the sales data. The agent cannot tell them apart.'}</p>
        </section>
        <Threads sale={observer ? sale : history[1]} onTry={observer ? tryPrice : undefined}/>
        <footer>
          {observer ? <>
            <b>Try day 03</b>
            {prices.map(p => <button key={p} aria-pressed={p === tested} onClick={() => tryPrice(p)}>€{p}</button>)}
            <button onClick={() => tryPrice(agent.best.price)}>Try agent’s price</button>
          </> : <span>Switch to Observer to run a market trial.</span>}
          <button className="primary" onClick={() => setMode('Sketch')}>Sketch a forecast →</button>
        </footer>
      </>}
      <ForecastStudio mode={mode} study={study} agent={agent}
        market={observer ? market : undefined} onView={setObserver}
        forecast={forecast} onForecast={setForecast} pinned={pinned} onPin={setPinned}/>
      <section id="decision">
        <h2>How the agent decides on its own</h2>
        <p>It chooses the highest weighted average closing cash across matching markets. A tie favours the lower price.</p>
        <table>
          <thead><tr><th>Price</th>{observer && agent.best.outcomes.map(m =>
            <th key={m.id}>{names[m.id]} · {m.weight}%</th>)}<th>Expected</th></tr></thead>
          <tbody>{agent.options.map(o => <tr key={o.price}>
            <td>€{o.price}</td>{observer && o.outcomes.map(r => <td key={r.id}>{money(r.cash)}</td>)}<td><b>{money(o.expected)}</b></td>
          </tr>)}</tbody>
        </table>
        <p>Each day 03 trial starts with {money(agent.cash)}. Add sales receipts and subtract {money(study.dailyCosts)} in costs.</p>
        {observer && <p>At the same starting odds, sales alone lead to €{plan(study, memory(market, false), prior).best.price}. With the stock signal the agent chooses €{plan(study, memory(market, true), prior).best.price}.</p>}
      </section>
    </div>
  </main>
}
