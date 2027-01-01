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

  await click('↺ Reset')
  await page.getByText('Stock ran out at 700 units.').waitFor()
  await page.getByLabel('Drag to test a day 3 price').press('ArrowRight')
  await page.getByText('Day 03 closes at €12,000.').waitFor()
  await page.getByLabel('Market', {exact: true}).selectOption('price-sensitive')
  await page.getByText('Day 03 closes at −€30,000.').waitFor()
  assert.deepEqual(errors, [])
})
