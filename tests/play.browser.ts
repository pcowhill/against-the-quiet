import { test, expect } from '@playwright/test'
test('desktop gig, save, replay and pause', async ({ page }) => {
  const errors: string[] = []
  const tracks: string[] = []
  page.on('request', (req) => {
    if (req.url().endsWith('.mp3')) tracks.push(req.url().split('/').pop()!)
  })
  page.on('pageerror', (e) => errors.push(e.message))
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Play').click()
  await button('Start gig').click()
  await expect(page.locator('time')).toContainText('0:01', { timeout: 10000 })
  expect(tracks.sort()).toEqual(['cues.mp3', 'sidewalk-guitar.mp3'])
  await page.keyboard.press('q')
  await expect(page.locator('.pulse')).toHaveClass(/cooling/)
  await page.keyboard.press('Escape')
  await button('Resume').click()
  const limit = Date.now() + 82000
  while (!(await button('Replay').isVisible()) && Date.now() < limit) {
    await page.keyboard.press('e')
    await page.keyboard.press('q')
    await page.waitForTimeout(1000)
  }
  await expect(button('Replay')).toBeVisible()
  await expect(page.locator('.rewards')).toContainText('XP')
  const cash = await page.locator('header .cash').textContent()
  expect(Number(cash)).toBeGreaterThan(0)
  await button('Replay').click()
  await button('Pause').click()
  await button('Leave gig').click()
  await page.reload()
  await button('Band & shop').click()
  await expect(page.locator('header .cash')).toHaveText(cash!)
  expect(errors).toEqual([])
})
test('touch menu, sandbox band, abilities, restart and isolation', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto('/')
  await button('Sandbox').tap()
  await page.locator('.lineup').tap()
  await page.locator('.gear').filter({ hasText: 'Redline' }).getByRole('button').tap()
  await button('Done').tap()
  await page.locator('.gig').last().tap()
  await button('2×').tap()
  await button('Start gig').tap()
  await expect(page.locator('time')).toContainText('/ 0:36')
  await button('Overdrive').tap()
  await expect(page.locator('.boost')).toHaveClass(/cooling/)
  await button('Pause').tap()
  await button('Restart').tap()
  await expect(page.locator('.boost')).not.toHaveClass(/cooling/)
  await button('Pause').tap()
  await button('Leave gig').tap()
  await button('Back').tap()
  await button('Band & shop').tap()
  await expect(page.locator('.gear').filter({ hasText: 'Redline' }).getByRole('button')).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('against-the-quiet.v1'))).toBeNull()
  await page.close()
})
