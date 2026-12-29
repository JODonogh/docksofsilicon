import test from 'node:test'
import assert from 'node:assert/strict'
import { memory, markets, sell, closeDay } from '../src/price/market.ts'
import { plan } from '../src/price/agent.ts'

test('Given sales alone, both markets produce identical evidence and decisions', () => {
  const sales = memory('Limited stock', false)
  assert.deepEqual(sales, memory('Price sensitive', false))
  assert.deepEqual(Object.keys(sales[1]), ['day', 'price', 'sold'])
  const decision = plan(sales, 50)
  assert.equal(decision.cash, 6000)
  assert.equal(decision.best.price, 100)
  assert.deepEqual(decision.options.map(o => o.expected), [-1000, -2000, -9000])
})

for (const [market, requested, next, closing] of [
  ['Limited stock', 900, 140, 12000],
  ['Price sensitive', 700, 100, 14000],
]) {
  test(`Given ${market}, when stock is visible, the agent selects €${next}`, () => {
    const sale = sell(market, 2, 120)
    assert.equal(sale.requested, requested)
    assert.equal(sale.sold, 700)
    const result = plan(memory(market, true), 50)
    assert.equal(result.best.price, next)
    assert.equal(closeDay(result.cash, sell(market, 3, next)), closing)
  })
}

test('Changing the prior influences only an ambiguous decision', () => {
  for (const market of markets) {
    assert.equal(plan(memory(market, false), 99).best.price, 140)
    assert.deepEqual(plan(memory(market, true), 1), plan(memory(market, true), 99))
  }
})
