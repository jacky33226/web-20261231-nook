const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const url = process.argv[2] || 'http://127.0.0.1:49371/'
const out = process.env.SCREENSHOTS
const errors = []
const a = (k) => '[data-act="' + k + '"]'
async function check(page, label) {
  const issues = await page.evaluate(() => {
    const bad = []
    for (const el of document.querySelectorAll(
      'body,header,nav,#filters,#heading,#list,dialog,article,.row,.stats,.booking,.segment,form',
    )) {
      if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        bad.push([el.className || el.id || el.tagName, el.scrollWidth, el.clientWidth])
    }
    return bad
  })
  assert.deepEqual(issues, [], label + ' ' + JSON.stringify(issues))
  if (out) {
    fs.mkdirSync(out, { recursive: true })
    await page.screenshot({ path: path.join(out, label + '.png') })
  }
}
function trace(p) {
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
  })
  p.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure().errorText))
}
async function audit(p) {
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const bad = await p.evaluate(async () =>
    (await axe.run()).violations.map((v) => [
      v.id,
      v.nodes[0].failureSummary,
      v.nodes[0].html.slice(0, 140),
    ]),
  )
  assert.deepEqual(bad, [])
}
async function run(browser, width, lang) {
  const ctx = await browser.newContext({
    viewport: { width, height: width === 320 ? 640 : 860 },
    hasTouch: width <= 768,
    isMobile: width <= 768,
    timezoneId: 'America/Los_Angeles',
    reducedMotion: 'reduce',
  })
  const p = await ctx.newPage()
  trace(p)
  const click = (k) => p.locator(a(k)).first().click()
  const count = async (n) => {
    assert.equal(await p.locator('article').count(), n)
    assert.equal(await p.locator('.pin').count(), n)
  }
  const esc = () => p.keyboard.press('Escape')
  const label = width + '-' + lang
  try {
    await p.goto(url)
    await p.selectOption('#language', '' + lang)
    await count(10)
    await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode())))
    await check(p, label)
    if (width === 1440 && lang === 0) await audit(p)
    await click('buy')
    await count(8)
    await p.selectOption('#district', '4')
    await count(2)
    await p.selectOption('#beds', '2')
    await count(1)
    await p.fill('#query', 'NO SUCH HOME')
    await count(0)
    await click('reset')
    await count(8)
    await p.selectOption('#sort', 'low')
    assert.equal(await p.locator('article').first().getAttribute('data-home'), '18')
    await check(p, label + 'sale')
    await click('rent')
    await click('price')
    await p.fill('[name=min]', '20000')
    await p.fill('[name=max]', '100')
    await p.click('#priceForm button')
    await p.waitForSelector('.feedback:not(:empty)')
    await check(p, label + 'price')
    await p.fill('[name=max]', '３５０００')
    await p.click('#priceForm button')
    await count(6)
    await click('more')
    await p.check('[value=p]')
    await p.selectOption('[name=walk]', '5')
    await p.click('#moreForm button')
    await count(2)
    await click('reset')
    await p.fill('#query', '忠孝復興')
    await count(1)
    if (width <= 960) await p.tap('.switch')
    await p.waitForSelector('.pin')
    await click('plus')
    await click('center')
    await check(p, label + 'map')
    await p.click('.pin')
    await p.waitForSelector('dialog.details')
    await check(p, label + 'detail')
    if (width === 1440 && lang === 0) await audit(p)
    await p.click('dialog .heart')
    await p.waitForSelector('dialog .liked')
    await p.click('dialog .toggle')
    await p.waitForSelector('dialog .toggle.chosen')
    await esc()
    if (width <= 960) await click('backList')
    await click('reset')
    for (const i of [2, 3, 4]) await p.click('[data-home="' + i + '"] .toggle')
    await p.waitForSelector('#notice:not(:empty)')
    await click('compare')
    assert.equal(await p.locator('th img').count(), 3)
    await check(p, label + 'compare')
    await p.locator('td button').last().click()
    await p.waitForFunction(() => document.querySelectorAll('th img').length === 2)
    await esc()
    await p.locator('article a').first().focus()
    await p.keyboard.press('Enter')
    await p.waitForSelector('dialog.details')
    assert.ok(p.url().endsWith('#home/1'))
    await click('book')
    await p.click('#bookForm button')
    await p.waitForSelector('.feedback:not(:empty)')
    await check(p, label + 'booking')
    if (width === 1440 && lang === 0) await audit(p)
    await p.check('[value="10:00"]')
    await p.click('#bookForm button')
    await p.waitForSelector('.booking')
    await check(p, label + 'visits')
    await esc()
    await p.reload()
    assert.equal(await p.inputValue('#language'), String(lang))
    await click('saved')
    assert.equal(await p.locator('article').count(), 1)
    await click('visits')
    assert.match(await p.innerText('.booking'), /10:00/)
    await click('move')
    assert.ok(await p.locator('[value="10:00"]').isDisabled())
    await p.check('[value="13:00"]')
    await p.click('#bookForm button')
    await p.waitForSelector('.booking')
    assert.match(await p.innerText('.booking'), /13:00/)
    await click('cancel')
    await click('confirmCancel')
    await p.waitForSelector('dialog .empty')
    await esc()
    await click('heart')
    await p.waitForSelector('#cards .empty')
    await click('compare')
    assert.equal(await p.locator('th img').count(), 2)
    console.log(label, 'OK')
  } finally {
    await ctx.close()
  }
}
async function edge(browser) {
  const ctx = await browser.newContext()
  const [p, q] = await Promise.all([ctx.newPage(), ctx.newPage()])
  for (const [i, page] of [p, q].entries()) {
    trace(page)
    await page.goto(url + '#home/' + (i + 1))
    await page.click(a('book'))
    await page.check('[value="10:00"]')
  }
  await Promise.all([p, q].map((page) => page.click('#bookForm button')))
  await Promise.race([p.waitForSelector('.booking'), q.waitForSelector('.booking')])
  const winner = (await p.locator('.booking').count()) ? p : q
  const other = winner === p ? q : p
  await other.waitForSelector('#bookForm .choice input:disabled')
  await other.check('[value="13:00"]')
  await other.click('#bookForm button')
  await winner.waitForFunction(() => document.querySelectorAll('.booking').length === 2)
  await winner.locator(a('cancel')).first().click()
  await other.locator(a('move')).first().click()
  await other.check('[value="15:00"]')
  await other.click('#bookForm button')
  await other.waitForSelector('.booking')
  await winner.click(a('confirmCancel'))
  await winner.waitForSelector('.feedback:not(:empty)')
  await winner.keyboard.press('Escape')
  await winner.click('nav ' + a('visits'))
  assert.match(await winner.innerText('dialog'), /15:00/)
  await winner.keyboard.press('Escape')
  await winner.evaluate(() => {
    window.real = Storage.prototype.setItem
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
  })
  await winner.locator('article .heart').first().click()
  await winner.waitForSelector('#warning')
  assert.equal(await winner.locator('.liked').count(), 0)
  await winner.evaluate(() => {
    Storage.prototype.setItem = window.real
  })
  await winner.locator('article .heart').first().click()
  await winner.waitForSelector('.liked')
  await winner.reload()
  assert.equal(await winner.locator('.liked').count(), 1)
  await winner.goto(url + '#home/999')
  await winner.waitForSelector('dialog.missing')
  await ctx.close()
  console.log('Conflict, stale cancellation, storage retry, missing URL OK')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const jobs = [320, 390, 768, 1024, 1440].flatMap((w) => [0, 1, 2].map((l) => [w, l]))
    while (jobs.length) {
      const batch = await Promise.allSettled(jobs.splice(0, 3).map(([w, l]) => run(browser, w, l)))
      for (const r of batch) if (r.status === 'rejected') throw r.reason
    }
    await edge(browser)
    assert.deepEqual(errors, [])
    console.log('PASS', url)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
