import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
const click = (p: Page, name: string) => button(p, name).click()
const buy = (p: Page, name: string) =>
  p.locator('.gear').filter({ hasText: name }).getByRole('button').click()
const key = 'against-the-quiet.v2'
const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
})
test.afterEach(() => expect(errors).toEqual([]))

// Advance the audio clock between frames to exercise long campaigns without
// depending on wall-clock speeds. Actual playback gets a separate real-time test.
async function controlled(p: Page) {
  await p.addInitScript(() => {
    let seconds = 0
    Object.defineProperty(AudioContext.prototype, 'currentTime', { get: () => seconds })
    Object.defineProperty(AudioContext.prototype, 'outputLatency', { get: () => 0 })
    Object.assign(window, {
      advance: (t: number) => {
        seconds += t
      },
    })
  })
  await p.goto('./')
  return async (seconds: number) =>
    p.evaluate(async (t) => {
      ;(window as any).advance(t)
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
    }, seconds)
}
test('career • first stamp, recruits, both solos, territory and persistent rewards', async ({
  page: p,
}) => {
  test.setTimeout(180000)
  await p.setViewportSize({ width: 900, height: 480 })
  const step = await controlled(p)
  const start = async () => {
    await click(p, 'Start gig')
    await expect(button(p, 'Pause')).toBeVisible()
    await step(0.23)
  }
  await click(p, 'Play')
  await p.locator('.gig').nth(1).click()
  await expect(button(p, 'Start gig')).toBeDisabled()
  await p.locator('.gig').first().click()
  await start()
  await step(1.5)
  for (let i = 0; i < 8; i++) {
    await p.keyboard.press('q')
    await step(9)
  }
  await expect(p.locator('.earned')).toContainText('one-string')
  await click(p, 'Band & shop')
  await buy(p, 'Sunburst')
  await buy(p, 'Bucket')
  await click(p, 'Done')
  await click(p, 'Choose gig')
  await p.locator('.gig').nth(1).click()
  for (const solo of ['Drums', 'Guitar']) {
    await start()
    await step(36)
    await click(p, solo)
    await step(0.1)
    await expect(button(p, solo)).toHaveAttribute('aria-pressed', 'true')
    await step(10)
    await expect(p.locator('.upcoming')).toContainText(solo === 'Drums' ? 'Boom' : 'Kit')
    await step(28)
    await expect(p.locator('.earned')).toContainText(solo === 'Drums' ? 'Boom solo' : 'Kit solo')
    await click(p, 'Choose gig')
  }
  await p.locator('.lineup').click()
  for (const name of ['Junkyard', 'First Aid', 'Redline']) await buy(p, name)
  await click(p, 'Done')
  await p.locator('.gig').last().click()
  await start()
  const move = async (key: string, distance: number) => {
    await p.keyboard.down(key)
    await step(distance / 5)
    await p.keyboard.up(key)
  }
  await move('w', 3)
  await move('a', 3)
  await step(14)
  await move('d', 3)
  await move('w', 3)
  await step(25)
  await expect(p.locator('.districts')).toContainText('North ✓')
  await move('s', 10)
  await move('a', 4)
  await step(14)
  await move('a', 5)
  await step(25)
  await expect(p.locator('.districts')).toContainText('West ✓')
  await move('d', 13)
  await step(14)
  await move('d', 5)
  await step(25)
  await expect(p.locator('.earned')).toContainText('north rift')
  await p.reload()
  const save = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key)
  expect(save.best.every(Boolean)).toBeTruthy()
  expect(save.stamps).toEqual(expect.arrayContaining(['0-0', '1-0', '1-1', '2-1']))
  expect(save.xp.guitar).toBe(220)
})
test('production audio clock, note diagnostics, pause, band setup and sandbox isolation', async ({
  page: p,
}) => {
  const urls: string[] = []
  p.on('request', (r) => {
    if (r.url().endsWith('.mp3')) urls.push(r.url())
  })
  await p.goto('./')
  await click(p, 'Sandbox')
  await p.locator('.lineup').click()
  await buy(p, 'Bubble Wrap')
  await click(p, 'Done')
  await p.getByRole('switch', { name: 'Sync diagnostics' }).click()
  await click(p, 'Start gig')
  await expect(p.locator('time')).toContainText('0:02', { timeout: 15000 })
  await p.keyboard.down('d')
  await click(p, 'Fill')
  await p.keyboard.up('d')
  await p.keyboard.press('Escape')
  const time = await p.locator('time').textContent()
  await p.waitForTimeout(500)
  expect(await p.locator('time').textContent()).toBe(time)
  await click(p, 'Resume')
  await p.waitForTimeout(1600)
  const text = await p.locator('.diag').innerText()
  const rows = [...text.matchAll(/(\d+) \/ (\d+) \/ (\d+)/g)]
  expect(rows).toHaveLength(4)
  for (const [, notes, events, scheduled] of rows) {
    expect(Math.abs(+notes - +events)).toBeLessThanOrEqual(2)
    expect(+notes).toBeLessThanOrEqual(+scheduled)
  }
  expect(urls.some((u) => u.includes('/bank/tines'))).toBeTruthy()
  expect(urls.some((u) => u.includes('/music/sidewalk'))).toBeFalsy()
  await click(p, 'Pause')
  await click(p, 'Restart')
  await expect(p.locator('time')).toContainText('0:00')
  await click(p, 'Pause')
  await click(p, 'Leave gig')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBeNull()
})
test('edit, undo, redo, round trip, play the variation and restore', async ({ page: p }) => {
  await p.goto('./')
  await click(p, 'Sandbox')
  await click(p, 'Music editor')
  const notes = p.locator('.note'),
    count = await notes.count()
  await notes.first().click()
  await p.getByLabel('Duration').fill('1.5')
  await click(p, 'Delete')
  expect(await notes.count()).toBe(count - 1)
  await click(p, 'Undo')
  expect(await notes.count()).toBe(count)
  await click(p, 'Redo')
  expect(await notes.count()).toBe(count - 1)
  await p
    .locator('.lane')
    .filter({ hasText: /^G4$/ })
    .dblclick({ position: { x: 2, y: 10 } })
  expect(await notes.count()).toBe(count)
  await click(p, 'Save local')
  const wait = p.waitForEvent('download')
  await click(p, 'Export')
  const path = await (await wait).path()
  const file = JSON.parse(await readFile(path, 'utf8'))
  expect(file.notes.some((n: any) => n.beat === 0 && n.role === 'guitar')).toBeTruthy()
  await p.reload()
  await click(p, 'Sandbox')
  await click(p, 'Music editor')
  await expect(p.locator('.strip').first()).toContainText('Local')
  await p.locator('input[type=file]').setInputFiles(path)
  await expect(p.getByRole('status')).toContainText('Imported')
  await click(p, 'Loop')
  await click(p, 'Play')
  await p.waitForTimeout(900)
  await click(p, 'Pause')
  await click(p, 'Stop')
  await click(p, 'Test in sandbox')
  await expect(p.locator('.labtools')).toContainText('Playing local')
  await click(p, 'Start gig')
  await expect(p.locator('time')).toContainText('0:01', { timeout: 12000 })
  await click(p, 'Pause')
  await click(p, 'Leave gig')
  await click(p, 'Music editor')
  p.once('dialog', (d) => d.accept())
  await click(p, 'Restore')
  expect(await p.evaluate((k) => localStorage.getItem(k + '.score.sidewalk'), key)).toBeNull()
})
for (const [width, height] of [
  [740, 320],
  [844, 390],
  [1024, 768],
])
  test('touch loadout and gameplay ' + width, async ({ browser }) => {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 1.5,
    })
    await p.goto('./')
    await button(p, 'Sandbox').tap()
    await p.locator('.lineup').tap()
    await p.locator('.gear').last().getByRole('button').tap()
    await expect(p.locator('.gear').last()).toContainText('Remove')
    await button(p, 'Done').tap()
    await p.locator('.gig').nth(1).tap()
    await button(p, '2×').tap()
    await button(p, 'Start gig').tap()
    await expect(p.locator('time')).toContainText('/ 0:36', { timeout: 15000 })
    await button(p, 'Fill').tap()
    await button(p, 'Pause').tap()
    await button(p, 'Leave gig').tap()
    await p.close()
  })
test('gallery navigates to the scoped original and keeps saves separate', async ({ page: p }) => {
  await p.goto('./')
  if (process.env.PRODUCTION) await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.reload()
  await p.locator('.version').click()
  await p.getByText('Play 001').click()
  await click(p, 'Play')
  await click(p, 'Start gig')
  await expect(p.locator('time')).toContainText('0:01', { timeout: 15000 })
  await expect(button(p, 'Shockwave')).toBeVisible()
  await click(p, 'Pause')
  await click(p, 'Leave gig')
  await click(p, 'Back')
  await click(p, 'Sandbox')
  p.once('dialog', (d) => d.accept())
  await click(p, 'Grant all')
  expect(await p.evaluate((k) => localStorage.getItem(k), key)).toBeNull()
  expect(await p.evaluate(() => localStorage.getItem('against-the-quiet.v1'))).toBeTruthy()
})

test('short landscape • one thumb steers while the other revises the solo', async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 740, height: 320 },
    hasTouch: true,
    isMobile: true,
  })
  const step = await controlled(p)
  await button(p, 'Sandbox').tap()
  await p.locator('.gig').nth(1).tap()
  await button(p, 'Start gig').tap()
  await expect(button(p, 'Pause')).toBeVisible()
  await step(36.25)
  const stick = (await p.locator('.stick').boundingBox())!
  const cdp = await p.context().newCDPSession(p)
  const finger = { x: stick.x + stick.width * 0.84, y: stick.y + stick.height * 0.5, id: 1 }
  for (const role of ['Drums', 'Guitar', 'Drums']) {
    const box = (await button(p, role).boundingBox())!
    expect(box.x).toBeGreaterThan(stick.x + stick.width)
    expect(box.y + box.height).toBeLessThan(320)
    const second = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [finger, second] })
    await step(0.16)
    await expect(button(p, role)).toHaveAttribute('aria-pressed', 'true')
    await expect(p.locator('.stick')).toHaveAttribute('style', /--tx/)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await p.close()
})

test('sampler emits the same pitches at double speed with scaled starts and gates', async ({
  page: p,
}) => {
  await p.addInitScript(() => {
    const starts: { offset: number; time: number; rate: number; gate?: number }[] = []
    const notes = new WeakMap<AudioBufferSourceNode, number>()
    const start = AudioBufferSourceNode.prototype.start,
      stop = AudioBufferSourceNode.prototype.stop
    Object.assign(window, { starts })
    AudioBufferSourceNode.prototype.start = function (time = 0, offset = 0, len?: number) {
      notes.set(this, starts.length)
      starts.push({ offset, time, rate: this.playbackRate.value })
      return start.call(this, time, offset, len)
    }
    AudioBufferSourceNode.prototype.stop = function (time = 0) {
      const i = notes.get(this)
      if (i !== undefined && time) starts[i].gate = time - starts[i].time
      return stop.call(this, time)
    }
  })
  await p.goto('./')
  await click(p, 'Sandbox')
  await click(p, 'Music editor')
  await click(p, 'Solo guitar')
  const read = async (tempo: string) => {
    await p.getByLabel('Tempo').selectOption(tempo)
    await p.evaluate(() => ((window as any).starts.length = 0))
    await click(p, 'Play')
    await p.waitForFunction(() => (window as any).starts.length >= 4)
    const rows = await p.evaluate(() => (window as any).starts.slice(0, 4))
    await click(p, 'Stop')
    return rows
  }
  const normal = await read('1'),
    fast = await read('2')
  for (let i = 0; i < 4; i++) {
    expect(fast[i].offset).toBe(normal[i].offset)
    expect(fast[i].rate).toBe(normal[i].rate)
    expect(fast[i].gate * 2).toBeCloseTo(normal[i].gate, 4)
    expect(fast[i].time - fast[0].time).toBeCloseTo((normal[i].time - normal[0].time) / 2, 3)
  }
})

test('frozen 002 has independent scores, assets and offline cache', async ({ page: p, context }) => {
  await p.goto('./')
  await p.evaluate((k) => localStorage.setItem(k, JSON.stringify({ coins: 71 })), key)
  if (process.env.PRODUCTION) await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.reload()
  await p.locator('.version').click()
  await p.getByText('Play 002').click()
  await expect(p).toHaveURL(/prototypes\/002\/$/)
  await p.waitForFunction(async () =>
    (await navigator.serviceWorker.getRegistration())?.active?.scriptURL.endsWith('/002/sw.js'),
  )
  await p.reload()
  await click(p, 'Band & shop')
  await expect(p.locator('header .cash')).toHaveText('0')
  await click(p, 'Back')
  await click(p, 'Sandbox')
  await click(p, 'Music editor')
  await click(p, 'Save local')
  expect(
    await p.evaluate(() => !!localStorage.getItem('against-the-quiet.archive-002.score.sidewalk')),
  ).toBeTruthy()
  expect(await p.evaluate((k) => localStorage.getItem(k + '.score.sidewalk'), key)).toBeNull()
  await context.setOffline(true)
  await p.reload()
  await click(p, 'Play')
  await click(p, 'Start gig')
  await expect(p.locator('time')).toContainText('0:01', { timeout: 15000 })
  await context.setOffline(false)
  await p.goto('./')
  await click(p, 'Band & shop')
  await expect(p.locator('header .cash')).toHaveText('71')
})
