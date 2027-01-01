import type {Sale, Observation} from './api.ts'

type Props = {
  prices: number[]
  baseline: Observation
  sale: Observation | Sale
  onTry?: (price: number) => void
}

const ink = '#0a0a0a'
const paper = '#f7f5ee'

// All three supported prices produce whole groups of 100 units.
export default function Threads({prices, baseline, sale, onTry}: Props) {
  const position = prices.indexOf(sale.price)
  const x = 420 + position * 200 / (prices.length - 1)
  const sold = sale.sold / 100
  const known = 'unfilled' in sale
  const unmet = known ? sale.unfilled / 100 : 0
  const missing = known ? sale.demandDrop : sale.fewerSales
  const rim = (i: number) =>
    `M0 ${400+i*4} C220 ${450+i*8} ${x-150} ${350+i*5} ${x} 235
     C${x+145} 128 730 ${380+i*10} 1100 ${140+i*7}`
  const threads = Array.from({length: baseline.sold / 100}, (_,i) => i)
  return (
    <div className="threads">
      <svg viewBox="0 0 1100 530" role="img"
        aria-label={`${baseline.sold} baseline units. ${sale.sold} sold at €${sale.price}. ${known ? sale.unfilled+' unfilled.' : 'Only sales shown.'}`}>
        <path d={rim(0)+' V530H0Z'} fill={ink}/>
        {threads.slice(1).map(i => <path key={i} d={rim(i)} fill="none" stroke={paper} opacity={0.75/i}/>)}
        <text x="44" y="46" className="legend">One line represents 100 units</text>
        <text x="44" y="142" fontSize="44" fontWeight="bold">{baseline.sold.toLocaleString('en-IE')}</text>
        <text x="44" y="176">Sold at €{baseline.price}</text>
        {threads.map(i => {
          const y = i < sold ? 48 + i*13 : i < sold+unmet ? 324 + (i-sold)*16
            : (unmet ? 451 : 339) + (i-sold-unmet)*15
          const color = i < sold ? ink : paper
          return <g key={i}>
            <path fill="none" stroke={ink} d={`M142 263 C245 ${60+29*i} ${x-165} ${112+35*i} ${x} 235`}/>
            <path fill="none" stroke={color} strokeDasharray={!known && i>=sold?'5 6':undefined}
              d={`M${x} 235 C${x+118} ${i<sold?92+i*12:240+(i-sold)*9} 674 ${y} 860 ${y}`}/>
            <circle cx="860" cy={y} r="4" fill={color}/>
          </g>
        })}
        <circle cx="142" cy="263" r="11" fill="#59a2ff" stroke={ink} strokeWidth="3"/>
        <text x={x} y="86" textAnchor="middle" fontSize="34" fontWeight="bold">€{sale.price}</text>
        {onTry && <text x={x} y="120" textAnchor="middle">← Drag →</text>}
        <path d={`M${x} 136 V210`} stroke={ink}/>
        <circle cx={x} cy="235" r="19" fill="#ff741d" stroke={ink} strokeWidth="3"/>
        <text x="890" y="95" fontSize="52" fontWeight="bold">{sale.sold.toLocaleString('en-IE')}</text>
        <text x="890" y="123">Units sold</text>
        {known && unmet > 0 && <g fill={paper}>
          <text x="890" y="337" fontSize="44" fill="#ff741d" fontWeight="bold">{sale.unfilled}</text>
          <text x="890" y="364">Unmet demand</text>
        </g>}
        {missing > 0 && <g fill={paper} transform={`translate(890 ${unmet?462:370})`}>
          <text fontSize="44" fontWeight="bold">{missing}</text>
          <text y="30">{known?'Demand drop':'Fewer sales'}</text>
        </g>}
        <text className="receipts" x="44" y="483" fill={paper} fontSize="25" fontWeight="bold">
          €{sale.price} × {sale.sold.toLocaleString('en-IE')} = €{sale.receipts.toLocaleString('en-IE')}
        </text>
      </svg>
      {onTry && <input type="range" min={0} max={prices.length - 1} value={position}
        aria-label="Drag to test a day 3 price" aria-valuetext={'€'+sale.price}
        onChange={event => onTry(prices[event.target.valueAsNumber])}/>}
    </div>
  )
}
