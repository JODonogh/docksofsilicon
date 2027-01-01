import {Suspense, use, useState} from 'react'
import {loadStudy, money, names, type Controls, type Study} from './api.ts'
import {useStudy} from './useStudy.ts'
import ForecastStudio, {type Mode} from './ForecastStudio.tsx'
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
  return <Workspace key={reset} initial={result} onReset={() => setReset(reset + 1)}/>
}

function Workspace({initial, onReset}: {initial: Study, onReset: () => void}) {
  const session = useStudy(initial)
  const {study, controls, pending, observer, error, update} = session
  const {history, agent, prices, forecast, pinned} = study
  const [mode, setMode] = useState<Mode | null>(null)
  const [tested, setTested] = useState<number | null>(null)
  const sale = observer && (observer.trials.find(row => row.price === tested) ?? observer.last)

  return <main className="study" aria-busy={pending}>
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
            <tbody>{prices.map((price, i) => <tr key={price}>
              <td>€{price}</td>{pinned && <td>{pinned.units[i]}</td>}
              <td className={pinned && pinned.units[i] !== forecast.units[i] ? 'changed' : ''}>{forecast.units[i]}</td>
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
        <div className="row">Cash on hand <b>{money(study.cash)}</b></div>
      </section>
      <section>
        <label><input type="checkbox" checked={controls.stockSignal}
          onChange={e => update({stockSignal: e.target.checked})}/> Give stock signal</label>
        <p>{history[1].soldOut == null ? 'The agent sees prices and sales only.' :
          history[1].soldOut ? 'Sold out on day 02.' : 'Stock remained on day 02.'}</p>
        <label>Initial chance of limited stock · {controls.prior}%
          <input type="range" min="1" max="99" value={controls.prior}
            onChange={e => update({prior: e.target.valueAsNumber})}/>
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
          {observer && <select aria-label="Market" value={controls.market}
            onChange={e => update({market: e.target.value as Controls['market']})}>
            {study.markets.map(id => <option value={id} key={id}>{names[id]}</option>)}
          </select>}
        </div>
        <button aria-pressed={controls.agentView} onClick={() => {
          setTested(null)
          update({agentView: true})
        }}>Agent view</button>
        <button aria-pressed={!controls.agentView} onClick={() => update({agentView: false})}>Observer</button>
        <button onClick={onReset}>↺ Reset</button>
      </header>
      {error && <section role="alert">{error} <button onClick={() => update({})}>Retry</button></section>}
      <nav className="modes" aria-label="Study workspace">
        <button aria-pressed={!mode} onClick={() => {setMode(null); setTested(null)}}>Day 02</button>
        <span>Day 03 forecast</span>
        {(['Write', 'Code', 'Sketch'] as const).map(m =>
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}
      </nav>
      {!mode && <>
        <section className="introduction" aria-live="polite">
          <h1>{!sale ? 'Why did sales fall by '+history[1].fewerSales+' units?' : tested !== null ?
            'Day 03 closes at '+money(sale.closingCash)+'.' : sale.unfilled ?
            'Stock ran out at '+sale.sold+' units.' : 'Demand fell by '+sale.demandDrop+' units.'}</h1>
          <p>{sale ? <>Customers requested {sale.requested.toLocaleString('en-IE')} units. We shipped {sale.sold.toLocaleString('en-IE')}. {sale.unfilled ? sale.unfilled+' went unfilled.' : 'Every order was filled.'}</> :
            history[1].soldOut != null ? 'The stock signal leaves one explanation in this study.' : 'Both markets fit the sales data. The agent cannot tell them apart.'}</p>
        </section>
        <Threads prices={prices} baseline={history[0]} sale={sale ?? history[1]} onTry={observer ? setTested : undefined}/>
        <footer>
          {observer ? <>
            <b>Try day 03</b>
            {prices.map(p => <button key={p} aria-pressed={p === tested} onClick={() => setTested(p)}>€{p}</button>)}
            <button onClick={() => setTested(agent.best.price)}>Try agent’s price</button>
          </> : <span>Switch to Observer to run a market trial.</span>}
          <button className="primary" onClick={() => setMode('Sketch')}>Sketch a forecast →</button>
        </footer>
      </>}
      <ForecastStudio mode={mode} session={session}/>
      <section id="decision">
        <h2>How the agent decides on its own</h2>
        <p>It chooses the highest weighted average closing cash across matching markets. A tie favours the lower price.</p>
        <table>
          <thead><tr><th>Price</th>{observer && agent.models.map(m =>
            <th key={m.id}>{names[m.id]} · {m.weight}%</th>)}<th>Expected</th></tr></thead>
          <tbody>{agent.options.map((o, i) => <tr key={o.price}>
            <td>€{o.price}</td>{observer && agent.models.map(m => <td key={m.id}>{money(m.cash[i])}</td>)}
            <td><b>{money(o.expected)}</b></td>
          </tr>)}</tbody>
        </table>
        <p>Each day 03 trial starts with {money(study.cash)}. Add sales receipts and subtract {money(study.dailyCosts)} in costs.</p>
        {observer && <p>At the same starting odds, sales alone lead to €{observer.salesOnly}. With the stock signal the agent chooses €{observer.withStock}.</p>}
      </section>
    </div>
  </main>
}
