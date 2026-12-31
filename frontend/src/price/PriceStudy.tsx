import {useState} from 'react'
import {plan} from './agent.ts'
import {closeDay, dailyCosts, markets, memory, money, prices, sell, type Market, type Price} from './market.ts'
import {modes, type Mode} from './forecast.ts'
import ForecastStudio from './ForecastStudio.tsx'
import Threads from './Threads.tsx'
import './price.css'

export default function PriceStudy() {
  const [market, setMarket] = useState<Market>(markets[0])
  const [observer, setObserver] = useState(true)
  const [signal, setSignal] = useState(false)
  const [prior, setPrior] = useState(50)
  const [trial, setTrial] = useState<Price | null>(null)
  const [studio, setStudio] = useState<Mode | null>(null)
  const history = memory(market, signal)
  const agent = plan(history, prior)
  const sale = trial === null ? sell(market, 2, 120) : sell(market, 3, trial)
  const gap = sale.requested - sale.sold
  const outcome = (price:Price) => closeDay(agent.cash, sell(market,3,price))
  const baseline = plan(memory(market,false), prior)
  const informed = plan(memory(market,true), prior)
  function tryPrice(price:Price) {
    setTrial(price)
    setObserver(true)
  }

  return <main className="study">
    <aside>
      <header><a href="./" title="Return to the thread study">◯ Docks of Silicon</a></header>
      <section>
        <div className="row"><b>Agent 01</b><small>Paused · Day 02</small></div>
        <p>Last price tested</p>
        <strong>€120</strong>
      </section>
      <section>
        <b>Market memory</b>
        <table>
          <thead><tr><th>Day</th><th>Price</th><th>Sold</th></tr></thead>
          <tbody>{history.map(row => <tr key={row.day}>
            <td>0{row.day}</td><td>€{row.price}</td><td>{row.sold.toLocaleString('en-IE')}</td>
          </tr>)}</tbody>
        </table>
        <div className="row">Cash on hand <b>{money(agent.cash)}</b></div>
      </section>
      <section>
        <label><input type="checkbox" checked={signal} onChange={e=>setSignal(e.target.checked)}/> Give stock signal</label>
        <p>{signal ? (history[1].soldOut ? 'Sold out on day 02.' : 'Stock remained on day 02.') : 'The agent sees prices and sales only.'}</p>
        <label>Initial chance of limited stock · {prior}%
          <input type="range" min="1" max="99" value={prior} onChange={e=>setPrior(e.target.valueAsNumber)}/>
        </label>
      </section>
      <section aria-live="polite">
        {studio ? 'Agent alone' : 'Next price'} <strong>€{agent.best.price}</strong>
        {money(agent.best.expected)} expected closing cash
        <p>Local rule model · 0 API calls</p>
      </section>
    </aside>
    <div>
      <header className="study-tools">
        <div className="row">
          <b>Study 01  /  Price discovery</b>
          {observer && <select aria-label="Market" value={market} onChange={e=>setMarket(e.target.value as Market)}>
            {markets.map(m=><option key={m}>{m}</option>)}
          </select>}
        </div>
        <button aria-pressed={!observer} onClick={()=>{setTrial(null); setObserver(false)}}>Agent view</button>
        <button aria-pressed={observer} onClick={()=>setObserver(true)}>Observer</button>
        <button onClick={()=>{setStudio(null); setTrial(null); setMarket(markets[0]); setSignal(false); setPrior(50); setObserver(true)}}>Reset</button>
      </header>
      {studio ? <ForecastStudio initialMode={studio} agent={agent}
        market={observer ? market : undefined} onClose={() => setStudio(null)}/> : <>
        <section aria-live="polite">
          <h1>{!observer ? 'Why did sales fall by 300 units?' : trial !== null ?
            'Day 03 · '+money(outcome(trial))+' closing cash.' : gap ? 'Stock ran out at 700 units.' : 'Demand fell by 300 units.'}</h1>
          {observer ? `Customers requested ${sale.requested.toLocaleString('en-IE')} units. We shipped ${sale.sold.toLocaleString('en-IE')}. ${gap} went unfilled.` :
            signal ? 'The stock signal leaves one explanation in this model.' : 'Both markets fit the sales data. The agent cannot tell them apart.'}
          <div className="modes">
            <b>Give the agent a day 03 forecast</b>
            {modes.map(mode =>
              <button key={mode} onClick={() => setStudio(mode)}>{mode}</button>)}
          </div>
        </section>
        <Threads sale={observer ? sale : history[1]} onTry={tryPrice}/>
        <footer>
          <button aria-pressed={trial===null} onClick={()=>setTrial(null)}>Day 02</button>
          <b>Try day 03</b>
          {prices.map(p=><button key={p} aria-pressed={p===trial} onClick={()=>tryPrice(p)}>€{p}</button>)}
          <button onClick={()=>tryPrice(agent.best.price)}>Try agent’s price</button>
        </footer>
      </>}
      <section>
        <b>How the agent decides on its own</b>
        <p>It chooses the highest weighted average closing cash across matching markets. A tie favours the lower price.</p>
        <table>
          <thead><tr><th>Price</th>{agent.models.map(m=><th key={m.market}>{m.market} · {m.weight}%</th>)}<th>Expected</th></tr></thead>
          <tbody>{agent.options.map(o=><tr key={o.price}>
            <td>€{o.price}</td>{o.outcomes.map(r=><td key={r.market}>{money(r.cash)}</td>)}<td><b>{money(o.expected)}</b></td>
          </tr>)}</tbody>
        </table>
        <p>Day 03 starts with {money(agent.cash)}. Add sales receipts and subtract {money(dailyCosts)} in costs. Each trial starts from the same snapshot.</p>
        {observer && <p>Sales only · €{baseline.best.price} leaves {money(outcome(baseline.best.price))}. With stock data · €{informed.best.price} leaves {money(outcome(informed.best.price))}.</p>}
        <p>Every euro above €100 reduces orders by 5 in the limited market and 15 in the sensitive market. Only the limited market caps sales at 700 per day from day 02.</p>
      </section>
    </div>
  </main>
}
