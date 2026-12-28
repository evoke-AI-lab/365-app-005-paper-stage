// Run against a local build with Playwright browsers installed.
// PLAYWRIGHT_CORE=/path/to/playwright-core/index.mjs node e2e/puppet-p1.mjs http://127.0.0.1:3651/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'

const engines = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const target = process.argv[2] || 'http://127.0.0.1:3651/'
const url = /^https?:/.test(target) ? new URL(target) : pathToFileURL(target)
assert.ok(url.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
url.hash = ''

async function record(page) {
  // The only source is a silent audio graph, never a camera or microphone.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        async getUserMedia() {
          const audio = new AudioContext()
          await audio.resume()
          const { stream } = audio.createMediaStreamDestination()
          window.testAudio = { audio, track: stream.getAudioTracks()[0] }
          return stream
        },
      },
    })
  })
  await page.goto(url.href + '#P01')
  await page.locator('[data-w=pScene][data-v="1"]:visible').first().click()
  await page.locator('[data-kit="subject.1"]:visible, [data-w=pToggle]:visible').first().click()
  await page.locator('#recordVoice').waitFor()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await page.locator('#recordVoice').tap()
  await page.waitForFunction(() => window.testAudio?.track.readyState === 'live' && document.querySelector('#recordBadge').textContent.includes('錄對白'))
  for (const [width, height] of [[864, 506], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height })
    for (const id of ['stage', 'recordBadge', 'stopper']) {
      const visible = await page.locator('#' + id).evaluate((el) => {
        const b = el.getBoundingClientRect()
        if (b.top < -0.5 || b.left < -0.5 || b.bottom > innerHeight + 0.5 || b.right > innerWidth + 0.5 || !b.height) return false
        return el.id !== 'stopper' || el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
      })
      assert.ok(visible, id + ' must fit the viewport at ' + width + ' x ' + height)
    }
  }
  await page.locator('#stopper').tap()
  await page.waitForFunction(() => window.testAudio.track.readyState === 'ended' && !document.body.classList.contains('shooting'))
  assert.equal(await page.evaluate(() => document.activeElement.id), 'recordVoice')
}

async function dialogue(page) {
  await page.goto(url.href + '#movie')
  await page.locator('.mvBoard [data-row=text] [data-slot="0"]').click()
  const box = page.locator('.mvMessage textarea')
  const original = await box.inputValue()
  const protectedEdit = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))
  await box.click()
  assert.equal(await protectedEdit(), false)
  await box.selectText()
  await page.keyboard.insertText('新')
  assert.ok(await protectedEdit(), 'The first character must be protected without blurring the field')
  await box.fill(original)
  assert.equal(await protectedEdit(), false, 'Typing back the original text must clear the draft')
  const line = '新對白，等等我！'
  await box.fill(line)
  assert.ok(await box.evaluate((el) => el === document.activeElement))
  const warning = page.waitForEvent('dialog')
  const start = await page.evaluate(() => {
    setTimeout(() => location.reload(), 20)
    return performance.timeOrigin
  })
  const dialog = await warning
  await dialog.dismiss()
  assert.equal(dialog.type(), 'beforeunload')
  assert.equal(await page.evaluate(() => performance.timeOrigin), start)
  assert.equal(await box.inputValue(), line)
}

for (const engine of ['chromium', 'webkit']) {
  for (const check of [record, dialogue]) {
    test(engine + ' ' + check.name, async (t) => {
      const browser = await engines[engine].launch({ headless: true })
      t.after(() => browser.close())
      const viewport = check === record ? { width: 864, height: 506 } : { width: 1440, height: 900 }
      const page = await browser.newPage({ viewport, hasTouch: true, permissions: [], locale: 'zh-HK' })
      page.setDefaultTimeout(12000)
      await check(page)
    })
  }
}
