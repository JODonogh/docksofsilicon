import {money, names, trial, type Market, type Price} from './market.ts'

type Props = {markets: Market[], pinned: boolean, before: Price, after: Price}

// The branches show which choice led to each outcome. Read cash at the tips.
export default function OutcomeFork({markets, pinned, before, after}: Props) {
  const rim = (i: number) =>
    `M0 ${280+i*7} C170 ${295+i*8} 280 ${255+i*3} 390 195 C565 ${98+i} 685 ${297+i*10} 960 ${180+i*5}`
  const outcomes = markets.map(m => {
    const sale = trial(m, after)
    const previous = trial(m, before).closingCash
    const change = sale.closingCash - previous
    return {id: m.id, sale, previous, change}
  })

  return <figure className="fork" aria-label="Day 03 outcomes in both markets">
    <svg viewBox="0 0 960 420" preserveAspectRatio="none" aria-hidden="true">
      <path d={rim(0)+' V420H0Z'} fill="var(--ink)"/>
      {Array.from({length: 9}, (_, i) =>
        <path key={i} d={rim(i+1)} fill="none" stroke="var(--paper)" opacity={0.75/(i+1)}/>)}
      <g fill="none" stroke="var(--ink)" strokeWidth="1.5">
        <path d="M84 113V201 M390 113V195"/>
        {[0, 1, 2, 3].map(i => <path key={i} d={`M84 206 C190 ${206+i*4} 240 ${90+i*51} 390 195`}/>)}
      </g>
      <path d="M390 195 C518 163 442 50 640 50" fill="none" stroke="var(--ink)" strokeWidth="3"/>
      <path d="M390 195 C543 208 465 330 640 330" fill="none" stroke="var(--paper)" strokeWidth="3"/>
      <circle cx="640" cy="50" r="5" fill="var(--ink)"/>
      <circle cx="640" cy="330" r="5" fill="var(--paper)"/>
      <circle cx="84" cy="206" r="13" fill="var(--blue)" stroke="var(--ink)" strokeWidth="3"/>
      <circle cx="390" cy="195" r="24" fill="var(--accent)" stroke="var(--ink)" strokeWidth="4"/>
    </svg>
    <div className="from">{pinned ? 'Pinned' : 'Agent alone'}<b>€{before}</b></div>
    <div className="to">Your forecast<b>€{after}</b></div>
    <div className="previous">
      <small>{pinned ? 'Pinned' : 'Agent alone'} · €{before}</small>
      {outcomes.map(o => <div key={o.id}>{names[o.id]} <strong>{money(o.previous)}</strong></div>)}
    </div>
    {outcomes.map(({id, sale, change}) =>
      <div key={id} className={'outcome '+id}>
        <strong>{names[id]}</strong>
        <b>{money(sale.closingCash)}</b>
        <span>{sale.sold.toLocaleString('en-IE')} sold <span className="delta">{change > 0 && '+'}{money(change)}</span></span>
      </div>)}
  </figure>
}
