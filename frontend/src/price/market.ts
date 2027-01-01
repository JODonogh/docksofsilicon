// The three prices are also the x coordinates of the study's drawing surface.
export const prices = [100, 120, 140] as const
export type Price = typeof prices[number]
export const names = {'limited-stock': 'Limited stock', 'price-sensitive': 'Price sensitive'} as const
export type MarketId = keyof typeof names

export type Sale = {
  day: number
  price: Price
  requested: number
  sold: number
  soldOut: boolean
  receipts: number
  closingCash: number
}

export type Market = {id: MarketId, history: Sale[], trials: Sale[]}
export type Study = {dailyCosts: number, markets: Market[]}
export const money = (x: number) => (x < 0 ? '−€' : '€') + Math.abs(x).toLocaleString('en-IE')

// Reject incomplete or incompatible snapshots before a partial comparison can be drawn.
function isSale(row: Partial<Sale> | null, day: number, price: Price) {
  return row?.day === day && row.price === price && typeof row.soldOut === 'boolean' &&
    [row.requested, row.sold, row.receipts, row.closingCash].every(Number.isSafeInteger)
}

export function parseStudy(data: unknown): Study {
  const snapshot = data as Study | null
  if (!snapshot || !Number.isSafeInteger(snapshot.dailyCosts) ||
      !Array.isArray(snapshot.markets) || snapshot.markets.length !== 2 ||
      !Object.keys(names).every(id => snapshot.markets.some(m => m?.id === id)) ||
      !snapshot.markets.every(m =>
        Array.isArray(m.history) && m.history.length === 2 &&
        isSale(m.history[0], 1, 100) && isSale(m.history[1], 2, 120) &&
        Array.isArray(m.trials) && m.trials.length === prices.length &&
        prices.every((price, i) => isSale(m.trials[i], 3, price)))) {
    throw new Error('The server returned an incompatible price study.')
  }
  return snapshot
}

export async function loadStudy() {
  const response = await fetch('/api/studies/price', {signal: AbortSignal.timeout(15000)})
  if (!response.ok) throw new Error(`The price study request failed (HTTP ${response.status}).`)
  return parseStudy(await response.json())
}

export function trial(market: Market, price: Price) {
  return market.trials[prices.indexOf(price)]
}

export type Observation = Pick<Sale, 'day' | 'price' | 'sold'> & {soldOut?: boolean}

export function memory(market: Market, stockSignal: boolean): Observation[] {
  return market.history.map(({day, price, sold, soldOut}) =>
    stockSignal ? {day, price, sold, soldOut} : {day, price, sold})
}
