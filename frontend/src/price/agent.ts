import {closeDay, markets, openingCash, prices, sell} from './market.ts'
import type {Observation} from './market.ts'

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
  // On a tie keep the lower price.
  const best = options.reduce((a,b) => a.expected >= b.expected ? a : b)
  return {cash, models, options, best}
}
export type Plan = ReturnType<typeof plan>
