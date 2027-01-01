import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'

// Run against npm run dev. Both the Vite proxy and the real Spring server are under test.
const url = process.env.STUDY_URL || 'http://localhost:5173/'

test('Given identical sales, switching evidence changes the agent’s choice', async t => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH})
  t.after(() => browser.close())
  const page = await browser.newPage({hasTouch: true})
  page.setDefaultTimeout(10000)
  const click = name => page.getByRole('button', {name, exact: true}).click()
  const settled = () => page.locator('main[aria-busy=false]').waitFor()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))

  // Given the default route with no special query string
  const edits = []
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith('/api/studies/price')) {
      edits.push(request.postDataJSON())
    }
  })
  await page.goto(url)
  await page.getByText('Stock ran out at 700 units.').waitFor()
  const choice = page.locator('aside strong').last()
  assert.equal(await choice.textContent(), '€100')

  // When the agent gains the stock signal
  await page.getByLabel('Give stock signal').check()
  await settled()
  assert.equal(await choice.textContent(), '€140')
  await page.getByLabel('Give stock signal').uncheck()
  await settled()

  // Then removing that signal and switching to Agent view hides the observer's sales breakdown
  await click('Agent view')
  await settled()
  assert.equal(await choice.textContent(), '€100')
  assert.equal(await page.getByLabel('Market', {exact: true}).count(), 0)
  assert.doesNotMatch(await page.locator('main').innerText(), /unfilled|900 units|€12,000|€30,000/)

  // When the same forecast is edited as text, code and a sketch
  await click('Write')
  await page.locator('textarea').fill('I expect 700 units at each price.')
  await settled()
  assert.equal(edits.at(-1).forecast.write, 'I expect 700 units at each price.')
  await click('Code')
  assert.equal(await page.locator('textarea').inputValue(), 'sold = [700, 700, 700]')
  await page.locator('textarea').fill('sold = alert(1)')
  await settled()
  await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.comparison').count(), 0)
  await page.locator('textarea').fill('sold = [700, 700, 600]')
  await settled()
  assert.equal(edits.at(-1).forecast.code, 'sold = [700, 700, 600]')
  await click('Sketch')
  await click('Pin forecast')
  await settled()
  const last = page.getByLabel('Units sold at €140')
  assert.equal(await last.inputValue(), '600')
  assert.match(await page.locator('.decision-bar').innerText(), /→ €120/)
  await page.getByLabel('Which market will gain?').selectOption({label: 'Limited stock'})
  await last.press('ArrowRight')
  await settled()
  assert.equal(await last.inputValue(), '601')
  assert.match(await page.locator('.decision-bar').innerText(), /→ €140/)
  assert.equal(await page.locator('.fork, th:text-is("Actual")').count(), 0)
  assert.doesNotMatch(await page.locator('main').innerText(), /€12,000|€30,000/)

  // Then both branches use the same starting cash. Switching markets keeps the edit.
  await click('Reveal outcomes →')
  await settled()
  assert.match(await page.locator('.limited-stock').innerText(), /€12,000[\s\S]*\+€14,000/)
  assert.match(await page.locator('.price-sensitive').innerText(), /−€30,000[\s\S]*−€28,000/)
  const actual = page.locator('.comparison tbody tr:last-child td:last-child')
  assert.equal(await actual.textContent(), '€12,000')
  await page.getByLabel('Market', {exact: true}).selectOption('price-sensitive')
  await settled()
  assert.equal(await actual.textContent(), '−€30,000')
  assert.equal(await last.inputValue(), '601')
  await click('Restore pin')
  await settled()
  assert.equal(await actual.textContent(), '−€2,000')

  // A continuous stroke and a tap work on a phone as well as a keyboard.
  await page.setViewportSize({width: 375, height: 812})
  const {x, y, width, height} = await page.locator('.drawing').boundingBox()
  await page.mouse.move(x + 1, y + height * 0.2)
  const requestsBeforeStroke = edits.length
  await page.mouse.down()
  await page.mouse.move(x + width - 1, y + height * 0.4, {steps: 10})
  await page.mouse.up()
  await settled()
  assert.equal(edits.length, requestsBeforeStroke + 1)
  assert.ok(edits.at(-1).forecast.stroke.length > 2)
  assert.equal(await page.getByLabel('Units sold at €100').inputValue(), '800')
  await page.touchscreen.tap(x + width / 2, y + height / 2)
  await settled()
  assert.equal(await page.getByLabel('Units sold at €120').inputValue(), '500')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

  await click('↺ Reset')
  await page.getByText('Stock ran out at 700 units.').waitFor()
  await page.getByLabel('Drag to test a day 3 price').press('ArrowRight')
  await page.getByText('Day 03 closes at €12,000.').waitFor()
  await page.getByLabel('Market', {exact: true}).selectOption('price-sensitive')
  await page.getByText('Day 03 closes at −€30,000.').waitFor()
  assert.deepEqual(errors, [])
})
