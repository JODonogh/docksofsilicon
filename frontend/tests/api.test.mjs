import test from 'node:test'
import assert from 'node:assert/strict'
import {loadStudy} from '../src/price/api.ts'

test('Given an older server, the incompatible response is rejected before rendering', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({markets: []}))
  await assert.rejects(loadStudy(), /incompatible/)
})

test('Given a failed edit, the client forwards the inputs and reports the HTTP error', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 503}))
  const controls = {prior: 28, stockSignal: true, market: 'price-sensitive', agentView: true}

  await assert.rejects(loadStudy(controls), /HTTP 503/)

  const [url, options] = request.mock.calls[0].arguments
  assert.equal(url, '/api/studies/price')
  assert.equal(options.method, 'POST')
  assert.deepEqual(JSON.parse(options.body), controls)
})
