// One business, two possible explanations for exactly the same sales history.
// All money in this study is in whole euros. Stock replenishes each morning.
export const prices = [100, 120, 140] as const
export type Price = typeof prices[number]
export const markets = ['Limited stock', 'Price sensitive'] as const
export type Market = typeof markets[number]
export const dailyCosts = 92_000
export const openingCash = 6_000
export const money = (x: number) => (x < 0 ? '−€' : '€') + Math.abs(x).toLocaleString('en-IE')

export function quantityDemanded(price: Price, sensitivity: number) {
  const relativeChange = (price - 100) / 100
  return Math.max(0, Math.round(1000 * (1 - sensitivity * relativeChange)))
}

export function sell(market: Market, day: 1 | 2 | 3, price: Price) {
  const limited = market === 'Limited stock'
  const requested = quantityDemanded(price, limited ? 0.5 : 1.5)
  const stock = limited && day > 1 ? 700 : 1200
  const sold = Math.min(requested, stock)
  return {day, price, requested, sold, soldOut: sold === stock, receipts: price * sold}
}

export type Sale = ReturnType<typeof sell>
export type Observation = Pick<Sale,'day'|'price'|'sold'> & {soldOut?: boolean}

export function observe(sale: Sale, stockSignal: boolean): Observation {
  const {day, price, sold, soldOut} = sale
  return stockSignal ? {day, price, sold, soldOut} : {day, price, sold}
}

export function memory(market: Market, stockSignal: boolean) {
  return [observe(sell(market, 1, 100), stockSignal), observe(sell(market, 2, 120), stockSignal)]
}

export function closeDay(cash: number, sale: Observation) {
  return cash + sale.price * sale.sold - dailyCosts
}
