import {prices, type Price} from './market.ts'

export type Forecast = Record<Price, number>
export const modes = ['Write', 'Code', 'Sketch'] as const
export type Mode = typeof modes[number]
export const limit = 1000

// Each notation describes units sold at €100, €120 and €140, in that order.
// Match the entire input. No user text is executed as JavaScript.
export function readForecast(mode: Exclude<Mode, 'Sketch'>, input: string): Forecast | null {
  const text = input.trim()
  const constant = mode === 'Write' ? /^(?:I expect\s+)?(\d+) units at (?:each|every) price\.?$/i : /^sold\s*=\s*(\d+);?$/
  const fixed = constant.exec(text)
  let values: number[]
  if (fixed) {
    values = prices.map(() => Number(fixed[1]))
  } else if (mode === 'Write') {
    const sentence = /^(?:I expect\s+|Sell\s+)?(\d+)\s*,\s*(\d+)(?:\s*,\s*(?:and\s+)?|\s+and\s+)(\d+)(?:\s+units)?\.?$/i.exec(text)
    if (!sentence) return null
    values = sentence.slice(1).map(Number)
  } else {
    const rule = /^sold\s*=\s*(\d+)\s*([+-])\s*(\d+)\s*\*\s*price;?$/.exec(text)
    const list = /^sold\s*=\s*\[\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\];?$/.exec(text)
    if (rule) {
      const intercept = Number(rule[1])
      const slope = Number(rule[3]) * (rule[2] === '-' ? -1 : 1)
      if (!Number.isSafeInteger(intercept) || !Number.isSafeInteger(slope)) return null
      values = prices.map(price => intercept + slope * price)
    } else if (list) {
      values = list.slice(1).map(Number)
    } else {
      return null
    }
  }
  if (!values.every(n => Number.isInteger(n) && n >= 0 && n <= limit)) return null
  return {100: values[0], 120: values[1], 140: values[2]}
}

export function asText(mode: Mode, forecast: Forecast) {
  const [a, b, c] = prices.map(price => forecast[price])
  return mode === 'Code' ? `sold = [${a}, ${b}, ${c}]` : `I expect ${a}, ${b} and ${c} units.`
}

// Sample the stroke at each price. Interpolate sparse pointer events and
// leave any price more than half a column away from the stroke untouched.
export type Point = {price: number, units: number}
export function sketch(forecast: Forecast, stroke: Point[]): Forecast {
  const next = {...forecast}
  for (const price of prices) {
    let distance = 10
    for (const [i, point] of stroke.entries()) {
      const prev = stroke[i - 1]
      const crosses = prev && (prev.price - price) * (point.price - price) < 0
      const gap = crosses ? 0 : Math.abs(point.price - price)
      if (gap > distance) continue
      distance = gap
      const units = crosses
        ? prev.units + (point.units - prev.units) * (price - prev.price) / (point.price - prev.price)
        : point.units
      next[price] = Math.max(0, Math.min(limit, Math.round(units / 10) * 10))
    }
  }
  return next
}
