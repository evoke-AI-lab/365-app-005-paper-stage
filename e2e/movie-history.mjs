// PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node e2e/movie-history.mjs http://127.0.0.1:3651/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const engines = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const target = process.argv[2] || 'http://127.0.0.1:3651/'
const url = /^https?:/.test(target) ? new URL(target) : pathToFileURL(target)
assert.ok(url.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
url.hash = 'movie'

const button = (page, key) => page.locator('dd365-bar [data-kit="' + key + '"]')
const frames = '.mvBoard [data-row=scene] [data-slot]'
async function state(page, count, canUndo, canRedo) {
  await page.waitForFunction(([selector, expected]) => document.querySelectorAll(selector).length === expected, [frames, count])
  // The host syncs with the native editor on the next animation frame.
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
  const positions = {}
  for (const [key, enabled] of [['undo', canUndo], ['redo', canRedo]]) {
    const control = button(page, key)
    assert.equal(await control.count(), 1, key + ' must have one toolbar button')
    assert.ok(await control.isVisible(), key + ' must stay visible with an empty stack')
    assert.equal(await control.isEnabled(), enabled, key + ' availability')
    const box = await control.boundingBox()
    assert.ok(box.width >= 44 && box.height >= 44, key + ' touch target')
    positions[key] = [box.x, box.y, box.width, box.height]
  }
  assert.ok(positions.undo[0] + positions.undo[2] <= positions.redo[0], 'separate targets')
  return positions
}

for (const engine of ['webkit', 'chromium']) {
  test(engine + ' movie history stays in place through edits, undo, redo and new edits', async t => {
    const browser = await engines[engine].launch({ headless: true })
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true, permissions: [] })
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(url.href)
    await page.locator(frames).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    const start = await page.locator(frames).count()
    const append = page.locator('[data-m=append]:visible')
    const undo = button(page, 'undo')
    const redo = button(page, 'redo')
    const positions = await state(page, start, false, false)
    const check = async (...args) => assert.deepEqual(await state(page, ...args), positions)
    await append.click()
    await append.click()
    await check(start + 2, true, false)
    await undo.click()
    await check(start + 1, true, true)
    // Repeated taps in the same spot must not land on Redo.
    const [x, y, w, h] = positions.undo
    await page.touchscreen.tap(x + w / 2, y + h / 2)
    await check(start, false, true)
    await redo.click()
    await check(start + 1, true, true)
    await redo.click()
    await check(start + 2, true, false)
    await undo.focus()
    await page.keyboard.press('Control+z')
    await check(start + 1, true, true)
    await page.keyboard.press('Control+Shift+z')
    await check(start + 2, true, false)
    await undo.click()
    await append.click()
    await check(start + 2, true, false)
    for (const width of [820, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      const compact = await state(page, start + 2, true, false)
      await undo.tap()
      assert.deepEqual(await state(page, start + 1, true, true), compact)
      await redo.tap()
      assert.deepEqual(await state(page, start + 2, true, false), compact)
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('[data-m=mode][data-val=advanced]').click()
    const clips = page.locator('.mvClip')
    await clips.first().waitFor()
    const length = await clips.count()
    await page.locator('.mvEditActions [data-m=duplicate]').click()
    assert.equal(await clips.count(), length + 1)
    await undo.click()
    assert.equal(await clips.count(), length)
    await redo.click()
    assert.equal(await clips.count(), length + 1)
    assert.deepEqual(errors, [])
  })

  test(engine + ' the first caption enables history and changing editors preserves separate stacks', async t => {
    const browser = await engines[engine].launch({ headless: true })
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1280, height: 850 }, permissions: [] })
    page.setDefaultTimeout(7500)
    const undo = button(page, 'undo')
    const redo = button(page, 'redo')
    await page.goto(url.href)
    await page.locator(frames).first().waitFor()
    const start = await page.locator(frames).count()
    await page.locator('[data-m=append]:visible').click()
    await undo.click()
    await state(page, start, false, true)
    await button(page, 'subject.0').click()
    await page.locator('[data-w=pStep][data-v="1"]:visible').first().click()
    const caption = page.locator('#pCaption')
    const original = await caption.inputValue()
    const changed = '我也想拍電影。'
    await caption.fill(changed)
    await caption.press('Enter')
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))))
    assert.ok(await undo.isEnabled(), 'first caption must unlock undo without changing steps')
    assert.ok(await redo.isVisible() && await redo.isDisabled(), 'do not use movie redo on a story')
    await undo.click()
    await page.waitForFunction(value => document.querySelector('#pCaption')?.value === value, original)
    await redo.click()
    await page.waitForFunction(value => document.querySelector('#pCaption')?.value === value, changed)
    await button(page, 'subject.1').click()
    await page.locator('#line:visible').waitFor()
    await undo.click()
    await page.waitForFunction(value => document.querySelector('#line').value === value, original)
    await redo.click()
    await page.waitForFunction(value => document.querySelector('#line').value === value, changed)
    await button(page, 'subject.3').click()
    await page.locator(frames).first().waitFor()
    await state(page, start, false, true)
    await redo.click()
    await state(page, start + 1, true, false)
  })
}

for (const engine of ['webkit', 'chromium']) {
  test(engine + ' My film can recover without reloading after artwork fails', async t => {
    const browser = await engines[engine].launch({ headless: true })
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    page.setDefaultTimeout(8000)
    const pattern = '**/art/sky.avif*'
    await page.route(pattern, route => route.abort())
    await page.goto(url.href)
    await page.locator('.mvRetry button').waitFor()
    await button(page, 'files').click()
    await page.locator('[data-kit="output.0"]:visible').click()
    const blank = page.locator('dialog [data-m=new]:visible')
    await blank.waitFor()
    assert.ok(await blank.isDisabled(), 'wait for artwork before editing')
    assert.ok(await page.locator('dialog [data-m=open]:visible').isEnabled(), 'opening a saved file remains available')
    const retry = page.locator('dialog [data-retry-art]:visible')
    assert.equal(await retry.count(), 1, 'offer recovery inside the open dialog')
    await page.unroute(pattern)
    await retry.click()
    await page.locator('dialog [data-m=new]:enabled:visible').waitFor()
    assert.ok(await page.locator('dialog .mvName input:visible').isEnabled())
    assert.equal(await retry.count(), 0)
    await blank.click()
    // A new film has one empty slot and no scene clip.
    await page.locator(frames + '.mvBlankCell').waitFor()
    assert.equal(await page.locator(frames + '[data-clip]').count(), 0)
  })
}
