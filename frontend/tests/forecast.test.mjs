import test from 'node:test'
import assert from 'node:assert/strict'
import {asText, readForecast, sketch} from '../src/price/forecast.ts'
import {plan, planWithForecast} from '../src/price/agent.ts'
import {memory, trial} from '../src/price/market.ts'
import {study} from './study.mjs'

const start = {100: 0, 120: 0, 140: 0}
const low = {price: 100, units: 1000}
const high = {price: 140, units: 800}

for (const [source, forecast] of [
  ['a sentence', readForecast('Write', 'I expect 1000, 900 and 800 units.')],
  ['a linear rule', readForecast('Code', 'sold = 1500 - 5 * price')],
  ['a left to right stroke', sketch(start, [low, high])],
  ['a right to left stroke', sketch(start, [high, low])],
]) {
  test(`Given ${source}, when the forecast is applied, the agent picks €140`, () => {
    const cash = 6000
    assert.deepEqual(forecast, {100: 1000, 120: 900, 140: 800})
    const branch = planWithForecast(cash, study.dailyCosts, forecast)
    assert.deepEqual(branch.best, {price: 140, sold: 800, expected: 26000})
  })
}

test('Given a fixed sales ceiling, both shortcuts produce the same forecast', () => {
  const expected = {100: 700, 120: 700, 140: 700}
  assert.deepEqual(readForecast('Write', 'I expect 700 units at each price.'), expected)
  assert.deepEqual(readForecast('Code', 'sold = 700'), expected)
})

test('Given a hand-drawn forecast, when switching notation, all three estimates survive', () => {
  const shape = {100: 0, 120: 720, 140: 1000}
  for (const mode of ['Write', 'Code']) {
    assert.deepEqual(readForecast(mode, asText(mode, shape)), shape)
  }
})

test('Given a tap outside the vertical scale, only the nearest price changes, within bounds', () => {
  const tap = {price: 118, units: 1050}
  assert.deepEqual(sketch(start, [tap]), {100: 0, 120: 1000, 140: 0})
})

test('Given equal receipts at two prices, the lower one wins', () => {
  const cash = 6000
  const forecast = {100: 960, 120: 800, 140: 500}
  assert.equal(planWithForecast(cash, study.dailyCosts, forecast).best.price, 100)
})

for (const [id, closing] of [['limited-stock', 12000], ['price-sensitive', -30000]]) {
  test(`Given a 700-unit forecast, the same price decision plays out in ${id}`, () => {
    const market = study.markets.find(m => m.id === id)
    const history = memory(market, false)
    const agent = plan(study, history, 50)
    const forecast = readForecast('Code', 'sold = [700, 700, 700]')
    const branch = planWithForecast(agent.cash, study.dailyCosts, forecast)
    const actual = trial(market, branch.best.price)
    assert.equal(agent.best.price, 100)
    assert.equal(branch.best.price, 140)
    assert.equal(branch.best.expected, 12000)
    assert.equal(actual.closingCash, closing)
    assert.deepEqual(history, memory(market, false))
  })
}

test('Given invalid writing or code, the agent receives no forecast', () => {
  for (const [mode, input] of [
    ['Write', '700, 700'], ['Write', '700, 700, 1001'], ['Write', '700, 700, 10.5'],
    ['Code', 'sold = 500 - 5 * price'], ['Code', 'sold = [700, 700, 700]; alert(1)'],
    ['Code', 'sold = [700, 700, 700, 700]'], ['Code', 'sold = eval(price)'],
  ]) assert.equal(readForecast(mode, input), null, input)
})
