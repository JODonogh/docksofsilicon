import {prices, trial, type Observation, type Study} from './market.ts'
import type {Forecast} from './forecast.ts'

function bestPrice<T extends {expected: number}>(options: T[]) {
  // Prices are in ascending order. On a tie keep the lower price.
  return options.reduce((a, b) => a.expected >= b.expected ? a : b)
}

// A mark is a prediction of units sold. It never writes to the market snapshot.
export function planWithForecast(cash: number, dailyCosts: number, forecast: Forecast) {
  const options = prices.map(price => {
    const sold = forecast[price]
    return {price, sold, expected: cash + price * sold - dailyCosts}
  })
  return {options, best: bestPrice(options)}
}

// Both hypotheses are known to the rule. The observer's selected market is not an input.
export function plan(study: Study, history: Observation[], stockPrior: number) {
  if (!(stockPrior > 0 && stockPrior < 100)) throw new RangeError('Keep both markets possible')
  const compatible = study.markets.filter(market => history.every(observation => {
    const row = market.history[observation.day - 1]
    return row && row.price === observation.price && row.sold === observation.sold &&
      (observation.soldOut === undefined || observation.soldOut === row.soldOut)
  }))
  if (!compatible.length) throw new Error('Neither market explains the evidence.')
  const models = compatible.map(market => ({
    market, weight: compatible.length === 1 ? 100 : market.id === 'limited-stock' ? stockPrior : 100 - stockPrior,
  }))
  const options = prices.map(price => {
    const outcomes = models.map(({market, weight}) => ({
      id: market.id, weight, cash: trial(market, price).closingCash,
    }))
    const expected = outcomes.reduce((sum, o) => sum + o.cash * o.weight, 0) / 100
    return {price, outcomes, expected}
  })
  return {cash: compatible[0].history[1].closingCash, options, best: bestPrice(options)}
}
export type Plan = ReturnType<typeof plan>
