const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const url = process.argv[2] || 'http://127.0.0.1:49371/'
const out = process.env.SCREENSHOTS
const errors = []
const a = (k) => '[data-act="' + k + '"]'
async function check(page, label) {
  assert.ok(
    (await page.evaluate(() => document.documentElement.scrollWidth)) <= page.viewportSize().width,
    label,
  )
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
async function filters(browser) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  trace(p)
  const expectHomes = async (ids) => {
    assert.deepEqual(await p.locator('article').evaluateAll((els) => els.map((e) => +e.dataset.home)), ids)
    assert.deepEqual(await p.locator('.pin').evaluateAll((els) => els.map((e) => +e.dataset.id)), ids)
  }
  const range = async (min, max, ids, label) => {
    await p.click('.cost')
    await p.fill('[name=min]', min)
    await p.fill('[name=max]', max)
    await p.click('#priceForm button')
    await expectHomes(ids)
    assert.equal(await p.innerText('.cost'), label)
  }
  try {
    await p.goto(url)
    for (const lang of ['0', '1', '2']) {
      await p.selectOption('#language', lang)
      await p.click(a('rent'))
      for (const [query, id] of [
        ['忠孝復興站', 1],
        ['忠孝復興', 1],
        ['大安區 · 忠孝復興站', 1],
        ['Zhongxiao Fuxing', 1],
        ['市政府站', 2],
        ['双連駅', 3],
        ['臺大醫院站', 9],
      ]) {
        await p.fill('#query', query)
        await expectHomes([id])
      }
      await p.fill('#query', '')
      await p.click(a('buy'))
      await p.fill('#query', '双連駅')
      await expectHomes([13])
      await p.fill('#query', '')
      const unit = ['萬', '', '万'][lang]
      const exact = unit ? '1,580.0001' + unit + '–1,580.0004' + unit : '15,800,001–15,800,004'
      await range('15800001', '15800004', [], exact)
      await check(p, 'range-' + lang)
      if (lang === '0') await audit(p)
      await p.setViewportSize({ width: 320, height: 568 })
      assert.equal(await p.innerText('.cost'), ['價格 ✓', 'Price ✓', '価格 ✓'][lang])
      await check(p, 'compact-range-' + lang)
      await p.setViewportSize({ width: 1440, height: 900 })
      assert.equal(await p.innerText('.cost'), exact)
      await p.click('.mapClear')
      assert.equal(await p.locator('article').count(), 8)
      await range('', '15799999', [], unit ? '0–1,579.9999' + unit : '0–15,799,999')
      await range('', '15800000', [18], unit ? '0–1,580' + unit : '0–15,800,000')
      await range(
        '999999998',
        '999999999',
        [],
        unit ? '99,999.9998' + unit + '–99,999.9999' + unit : '999,999,998–999,999,999',
      )
      await check(p, 'max-range-' + lang)
    }
    console.log('Station labels, map matches, exact price ranges, mobile summary and reset OK')
  } finally {
    await p.close()
  }
}
async function compactMap(browser) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  trace(p)
  try {
    await p.goto(url)
    await p.tap('.switch')
    for (const lang of ['0', '1', '2']) {
      await p.selectOption('#language', lang)
      for (const mode of ['rent', 'buy']) {
        await p.tap(a(mode))
        await check(p, 'small-map-' + lang + '-' + mode)
        const pins = await p.locator('.pin').evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect()
            const x = r.left + r.width / 2
            const y = r.top + r.height / 2
            return { id: el.dataset.id, x, y, clear: document.elementFromPoint(x, y) === el }
          }),
        )
        assert.equal(pins.length, mode === 'rent' ? 10 : 8)
        for (const { id, x, y, clear } of pins) {
          assert.ok(clear, 'Covered pin ' + id)
          await p.touchscreen.tap(x, y)
          await p.waitForSelector('dialog.details')
          assert.equal(new URL(p.url()).hash, '#home/' + id)
          assert.equal(await p.getAttribute('dialog [data-act=book]', 'data-id'), id)
          await p.tap('dialog [data-act=close]')
        }
      }
    }
    await p.tap(a('plus'))
    const view = p.locator('#viewport')
    const before = await view.evaluate((el) => [el.scrollLeft, el.scrollTop])
    assert.ok(before.every((n) => n > 0))
    const box = await view.boundingBox()
    await p.mouse.move(box.x + 145, box.y + 115)
    await p.mouse.down()
    await p.mouse.move(box.x + 95, box.y + 85, { steps: 5 })
    await p.mouse.up()
    const after = await view.evaluate((el) => [el.scrollLeft, el.scrollTop])
    assert.ok(after.every((n, i) => n > before[i]))
    await p.tap(a('center'))
    assert.deepEqual(await view.evaluate((el) => [el.scrollLeft, el.scrollTop]), [0, 0])
    await p.tap(a('backList'))
    assert.ok(await p.isVisible('#list'))
    console.log('320×568 all 54 map taps, zoom, drag and recenter OK')
  } finally {
    await p.close()
  }
}
async function expiry(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    timezoneId: 'America/Los_Angeles',
    isMobile: true,
    hasTouch: true,
  })
  await ctx.clock.install({ time: new Date('2027-01-01T23:58:00+08:00') })
  await ctx.clock.pauseAt(new Date('2027-01-01T23:59:20+08:00'))
  const open = async () => {
    const page = await ctx.newPage()
    trace(page)
    await page.goto(url + '#home/1')
    return page
  }
  const p = await open()
  const detail = await open()
  const stored = () => p.evaluate(() => JSON.parse(localStorage.getItem('nook.20261231.data')))
  const badge = 'nav [data-act=visits] b'
  const book = async () => {
    await p.click(a('book'))
    await p.check('[value="10:00"]')
    await p.click('#bookForm button')
    await p.waitForSelector('.booking')
    await detail.waitForSelector('dialog.details [data-act=visits]')
    assert.equal(await detail.innerText(badge), '1')
  }
  const expired = async () => {
    for (const page of [p, detail]) assert.equal(await page.locator(badge).count(), 0)
    assert.ok(await p.isVisible('dialog.visits .empty'))
    assert.equal(await p.locator('.booking, [data-act=move], [data-act=cancel]').count(), 0)
    assert.ok(await detail.isVisible('dialog.details [data-act=book]'))
    assert.equal(await detail.locator('dialog [data-act=visits]').count(), 0)
  }
  try {
    await book()
    const initial = await stored()
    assert.equal(initial.visits[0].date, '2027-01-02')
    await p.keyboard.press('Escape')
    await p.goto(url + '#home/2')
    await p.click(a('book'))
    assert.ok(await p.isDisabled('[value="10:00"]'))
    await p.check('[value="13:00"]')
    await ctx.clock.fastForward(50000)
    const days = await p.locator('#bookForm option').evaluateAll((opts) => opts.map((o) => o.value))
    assert.deepEqual([days.length, days[0], days.at(-1)], [14, '2027-01-03', '2027-01-16'])
    assert.equal(await p.locator('[name=time]:checked').count(), 0)
    assert.ok(await p.isVisible('.feedback:not(:empty)'))
    await p.keyboard.press('Escape')

    // Reload both surfaces five seconds before the only visit starts.
    await ctx.clock.fastForward(10 * 3600000 - 15000)
    assert.equal(await p.evaluate(() => Date.now()), Date.parse('2027-01-02T09:59:55+08:00'))
    await Promise.all([p.reload(), detail.reload()])
    await p.click('nav [data-act=visits]')
    assert.equal(await p.innerText(badge), '1')
    assert.match(await p.innerText('.booking'), /10:00/)
    assert.match(await detail.innerText('dialog [data-act=visits]'), /10:00/)
    await ctx.clock.fastForward(15000)
    await expired()
    await ctx.clock.fastForward(93000)
    await expired()
    assert.deepEqual(await stored(), initial)
    await p.keyboard.press('Escape')

    // A failed write must leave the expired record intact. Only a successful save prunes it.
    await p.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = () => {
        Storage.prototype.setItem = write
        throw new DOMException('quota', 'QuotaExceededError')
      }
    })
    await p.locator('article .heart').first().click()
    await p.waitForSelector('#warning')
    assert.deepEqual(await stored(), initial)
    await p.locator('article .heart').first().click()
    await p.waitForSelector('.liked')
    assert.deepEqual((await stored()).visits, [])

    // A storage event renders a new visit in the other tab between timer callbacks.
    await p.goto(url + '#home/1')
    await book()
    await p.click(a('cancel'))
    const edit = await open()
    await edit.click('dialog [data-act=visits]')
    await edit.click(a('move'))
    await ctx.clock.fastForward(86400000)
    await expired()
    for (const page of [p, edit]) {
      assert.ok(await page.isVisible('dialog.visits .empty'))
      assert.ok(await page.isVisible('.feedback:not(:empty)'))
      assert.equal(await page.locator('#bookForm, [data-act=confirmCancel]').count(), 0)
    }
    assert.equal((await stored()).visits.length, 1)
    console.log('Taipei midnight, first timer, cross-tab expiry, stale actions and deferred cleanup OK')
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
    await expiry(browser)
    await filters(browser)
    await compactMap(browser)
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
