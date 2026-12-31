import {closeDay, markets, openingCash, prices, sell} from './market.ts'
import type {Observation} from './market.ts'
import type {Forecast} from './forecast.ts'

function bestPrice<T extends {expected: number}>(options: T[]) {
  // Prices are in ascending order. On a tie keep the lower price.
  return options.reduce((a,b) => a.expected >= b.expected ? a : b)
}

// Only the forecast changes. Use the same cash calculation and price policy.
export function planWithForecast(cash: number, forecast: Forecast) {
  const options = prices.map(price => {
    const sold = forecast[price]
    return {price, sold, expected: closeDay(cash, {day: 3, price, sold})}
  })
  return {options, best: bestPrice(options)}
}

// Deliberately no argument for the true market. Each model either explains
// every observation or is ruled out. The remaining weights are normalised.
export function plan(history: Observation[], stockPrior: number) {
  if (!(stockPrior > 0 && stockPrior < 100)) throw new RangeError('Keep both markets possible')
  const cash = history.reduce(closeDay, openingCash)
  const compatible = markets.filter(market => history.every(observation => {
    const forecast = sell(market, observation.day, observation.price)
    return observation.sold === forecast.sold &&
      (observation.soldOut === undefined || observation.soldOut === forecast.soldOut)
  }))
  if (!compatible.length) throw new Error('Neither market explains the evidence.')
  const models = compatible.map(market => ({
    market, weight: compatible.length === 1 ? 100 : market === 'Limited stock' ? stockPrior : 100 - stockPrior,
  }))
  const options = prices.map(price => {
    const outcomes = models.map(({market, weight}) => {
      const sale = sell(market, 3, price)
      return {market, weight, sold: sale.sold, cash: closeDay(cash, sale)}
    })
    const expected = outcomes.reduce((sum, o) => sum + o.cash * o.weight, 0) / 100
    return {price, outcomes, expected}
  })
  return {cash, models, options, best: bestPrice(options)}
}
export type Plan = ReturnType<typeof plan>
