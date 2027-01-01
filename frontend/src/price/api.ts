export const names = {'limited-stock': 'Limited stock', 'price-sensitive': 'Price sensitive'}
type Market = keyof typeof names
type Sales = {day: number, price: number, sold: number, receipts: number}
export type Observation = Sales & {soldOut: boolean | null, fewerSales: number}
export type Sale = Sales & {requested: number, closingCash: number, unfilled: number, demandDrop: number}
type Choice = {price: number, expected: number}
type Model = {id: Market, weight: number, cash: number[]}

export type Point = {x: number, y: number}
export type Edit = {write: string} | {code: string} | {units: number[], stroke?: Point[]}
type Forecast = {units: number[], best: Choice, sold: number, receipts: number, tie: boolean}
export type Outcome = {id: Market, agentCash: number, previous: number, sale: Sale, change: number}
export type Controls = {
  market: Market
  prior: number
  stockSignal: boolean
  agentView: boolean
  forecast?: Edit | null
  pinned?: {units: number[]} | null
}
export type Study = {
  prices: number[]
  markets: Market[]
  prior: number
  cash: number
  dailyCosts: number
  forecast: Forecast
  limit: number
  pinned: Forecast | null
  history: Observation[]
  agent: {options: Choice[], best: Choice, models: Model[]}
  observer: null | {
    market: Market
    last: Sale
    trials: Sale[]
    salesOnly: number
    withStock: number
    referencePrice: number
    outcomes: Outcome[]
  }
}

export const money = (x: number) => (x < 0 ? '−€' : '€') + Math.abs(x).toLocaleString('en-IE')

export class InvalidEdit extends Error {}

export async function loadStudy(input?: Controls, signal?: AbortSignal): Promise<Study> {
  const timeout = AbortSignal.timeout(15000)
  const response = await fetch('/api/studies/price', {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    ...(input && {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(input)}),
  })
  if (response.status === 400 && input?.forecast) throw new InvalidEdit()
  if (!response.ok) throw new Error(`The price study request failed (HTTP ${response.status}).`)
  const view: Study = await response.json()
  // Catch stale servers and incomplete responses before drawing the study.
  if (!view?.agent?.best || !Array.isArray(view.agent.models) || !Array.isArray(view.agent.options) ||
    !view.history?.[1] || !view.markets?.length || !view.prices?.length ||
    !view.forecast?.best || !view.forecast.units?.length || !view.limit ||
    (input?.agentView ? view.observer !== null :
      !view.observer?.last || !view.observer.trials?.length || !view.observer.outcomes?.length)) {
    throw new Error('The server returned an incompatible price study.')
  }
  return view
}
