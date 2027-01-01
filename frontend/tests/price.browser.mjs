import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {study} from './study.mjs'

// Run against npm run dev. The real Vite proxy and Spring controller are part of the test.
const url = process.env.STUDY_URL || 'http://localhost:5173/'
const api = '/api/studies/price'

test('Given the default route, one mark changes a decision across both Spring markets', async t => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH})
  t.after(() => browser.close())
  const page = await browser.newPage({hasTouch: true})
  page.setDefaultTimeout(10000)
  const click = name => page.getByRole('button', {name, exact: true}).click()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const responses = []
  page.on('response', r => { if (new URL(r.url()).pathname === api) responses.push(r) })

  // Given a real response at /, with no special query string
  await page.goto(url)
  await page.getByText('Stock ran out at 700 units.').waitFor()
  assert.deepEqual(await responses[0].json(), study)
  assert.equal(await page.locator('aside strong').last().textContent(), '€100')
  await page.getByLabel('Give stock signal').check()
  assert.equal(await page.locator('aside strong').last().textContent(), '€140')
  await page.getByLabel('Give stock signal').uncheck()

  // When all three editors are used, they edit a single forecast
  await click('Agent view')
  assert.equal(await page.getByLabel('Market', {exact: true}).count(), 0)
  assert.doesNotMatch(await page.locator('main').innerText(), /unfilled|900 units|€12,000|€30,000/)
  await click('Write')
  await page.locator('textarea').fill('I expect 700 units at each price.')
  await click('Code')
  assert.equal(await page.locator('textarea').inputValue(), 'sold = [700, 700, 700]')
  await page.locator('textarea').fill('sold = alert(1)')
  await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.comparison').count(), 0)
  await page.locator('textarea').fill('sold = [700, 700, 600]')
  await click('Sketch')
  await click('Pin forecast')
  const last = page.getByLabel('Units sold at €140')
  assert.equal(await last.inputValue(), '600')
  assert.match(await page.locator('.decision-bar').innerText(), /→ €120/)
  await page.getByLabel('Which market will gain?').selectOption({label: 'Limited stock'})
  await last.press('ArrowRight')
  assert.equal(await last.inputValue(), '601')
  assert.match(await page.locator('.decision-bar').innerText(), /→ €140/)
  assert.equal(await page.locator('.fork, th:text-is("Actual")').count(), 0)
  assert.doesNotMatch(await page.locator('main').innerText(), /€12,000|€30,000/)

  // Then both branches use the same starting cash. Switching markets keeps the edit.
  await click('Reveal outcomes →')
  assert.match(await page.locator('.limited-stock').innerText(), /€12,000[\s\S]*\+€14,000/)
  assert.match(await page.locator('.price-sensitive').innerText(), /−€30,000[\s\S]*−€28,000/)
  const actual = page.locator('.comparison tbody tr:last-child td:last-child')
  assert.equal(await actual.textContent(), '€12,000')
  await page.getByLabel('Market', {exact: true}).selectOption('price-sensitive')
  assert.equal(await actual.textContent(), '−€30,000')
  assert.equal(await last.inputValue(), '601')
  await click('Restore pin')
  assert.equal(await actual.textContent(), '−€2,000')

  // A continuous stroke and a tap work on a phone as well as a keyboard.
  await page.setViewportSize({width: 375, height: 812})
  const {x, y, width, height} = await page.locator('.drawing').boundingBox()
  await page.mouse.move(x + 1, y + height * 0.2)
  await page.mouse.down()
  await page.mouse.move(x + width - 1, y + height * 0.4, {steps: 10})
  await page.mouse.up()
  assert.equal(await page.getByLabel('Units sold at €100').inputValue(), '800')
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  assert.equal(await page.getByLabel('Units sold at €120').inputValue(), '500')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await click('↺ Reset')
  await page.getByText('Stock ran out at 700 units.').waitFor()
  await page.getByLabel('Drag to test a day 3 price').press('ArrowRight')
  await page.getByText('Day 03 closes at €12,000.').waitFor()
  assert.equal(responses.length, 1)
  assert.deepEqual(errors, [])
})
