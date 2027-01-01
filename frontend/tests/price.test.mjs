import test from 'node:test'
import assert from 'node:assert/strict'
import {memory, parseStudy, trial} from '../src/price/market.ts'
import {plan, planWithForecast} from '../src/price/agent.ts'
import {study} from './study.mjs'

const [limited, sensitive] = study.markets

test('Given sales alone, both markets produce identical evidence and decisions', () => {
  const sales = memory(limited, false)
  assert.deepEqual(sales, memory(sensitive, false))
  assert.deepEqual(Object.keys(sales[1]), ['day', 'price', 'sold'])
  const decision = plan(study, sales, 50)
  assert.equal(decision.cash, 6000)
  assert.equal(decision.best.price, 100)
  assert.deepEqual(decision.options.map(o => o.expected), [-1000, -2000, -9000])
})

for (const [market, requested, next, closing] of [
  [limited, 900, 140, 12000],
  [sensitive, 700, 100, 14000],
]) {
  test(`Given ${market.id}, when stock is visible, the agent selects €${next}`, () => {
    const sale = market.history[1]
    assert.equal(sale.requested, requested)
    assert.equal(sale.sold, 700)
    const result = plan(study, memory(market, true), 50)
    assert.equal(result.best.price, next)
    assert.equal(trial(market, next).closingCash, closing)
  })
}

test('Changing the prior influences only an ambiguous decision', () => {
  for (const market of study.markets) {
    assert.equal(plan(study, memory(market, false), 99).best.price, 140)
    assert.deepEqual(plan(study, memory(market, true), 1), plan(study, memory(market, true), 99))
  }
})

test('Given a tie, when one extra sale is forecast, the same edit has opposite effects', () => {
  const cash = limited.history[1].closingCash
  const before = {100: 700, 120: 700, 140: 600}
  const after = {...before, 140: 601}
  const a = planWithForecast(cash, study.dailyCosts, before).best
  const b = planWithForecast(cash, study.dailyCosts, after).best
  assert.deepEqual(a, {price: 120, sold: 700, expected: -2000})
  assert.deepEqual(b, {price: 140, sold: 601, expected: -1860})
  const changes = study.markets.map(m => trial(m, b.price).closingCash - trial(m, a.price).closingCash)
  assert.deepEqual(changes, [14000, -28000])
})

test('An incomplete, misordered or duplicated market cannot drive a trial', () => {
  for (const change of [
    m => m.history.pop(), m => m.trials.reverse(), m => delete m.trials[0].closingCash,
    m => {m.id = sensitive.id},
  ]) {
    const invalid = structuredClone(study)
    change(invalid.markets[0])
    assert.throws(() => parseStudy(invalid), /incompatible/)
  }
})
