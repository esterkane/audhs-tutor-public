import { expect, test } from '@playwright/test'

/** One name per page: menu label, page heading and browser title. */
const names = [
  ['/', 'Home'], ['/library', 'Library'], ['/progress', 'Progress'], ['/projects', 'Projects'], ['/ask', 'Ask'],
  ['/preferences', 'Settings'], ['/areas', 'Learning areas'], ['/corpus', 'Materials'], ['/models', 'Models'],
  ['/experiments', 'Experiments'], ['/curriculum', 'Knowledge material'], ['/answers', 'Saved answers'],
  ['/playground', 'Playground'], ['/vocab', 'Vocabulary'], ['/together', 'Quiet space'], ['/explore', 'Explore'],
  ['/map', 'Skill map'], ['/corrections', 'Correction drafts'],
] as const

test('every page has one name in search, heading and browser title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Search and go to', exact: true }).click()
  const search = page.getByRole('dialog', { name: 'Search and go to' })
  for (const [path, name] of names)
    await expect(search.getByRole('link', { name, exact: true })).toHaveAttribute('href', path)
  for (const [path, name] of names) {
    await page.goto(path)
    await expect(page.locator('main h1').first()).toHaveText(name)
    await expect(page).toHaveTitle(`${name} · AuDHS Tutor`)
  }
})

test('content starts near the top and the area picker is only on Home', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.addInitScript(() => localStorage.setItem('audhs-comfort-welcome', 'seen'))
  for (const path of ['/', '/ask', '/library', '/models']) {
    await page.goto(path)
    const heading = page.locator('main h1').first()
    await expect(heading).toBeVisible()
    if (path !== '/ask') await expect(page.getByRole('button', { name: 'Listen or ask about this page' })).toBeVisible()
    if (path !== '/models') expect((await heading.boundingBox())!.y, path).toBeLessThanOrEqual(112)
    await expect(page.locator('summary').filter({ hasText: /^Browse area/ })).toHaveCount(path === '/' ? 1 : 0)
  }
})

test('keyboard order in the shell follows the design', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/ask')
  await expect(page.locator('main h1')).toBeVisible()
  const seen: string[] = []
  for (let i = 0; i < 7; i++) {
    await page.keyboard.press('Tab')
    seen.push(await page.evaluate(() => {
      const el = document.activeElement!
      return el.getAttribute('aria-label') ?? el.textContent!.trim()
    }))
  }
  expect(seen).toEqual(['Skip to learning content', 'AuDHS Tutor', 'Search and go to', 'Save for later', 'Comfort', 'Expand navigation', 'Home'])
})

for (const width of [320, 390, 1280]) test(`Comfort opens inside the screen and closes with Escape at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 844 })
  await page.goto('/library')
  const trigger = page.getByRole('button', { name: 'Comfort', exact: true })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const panel = page.getByRole('dialog', { name: 'Comfort settings' })
  await expect(panel.getByRole('button', { name: 'Standard', exact: true })).toBeVisible()
  await panel.getByText(/^Audio controls/).click()
  await expect(panel.getByLabel('Audio volume')).toBeVisible()
  const box = (await panel.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(width)
  expect(box.y + box.height).toBeLessThanOrEqual(844)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  await page.screenshot({ path: info.outputPath(`comfort-${width}.png`) })
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('Stop is one Tab from Comfort while sound plays', async ({ page }) => {
  await page.goto('/together')
  await page.evaluate(async () => {
    const owner = await import(/* @vite-ignore */ '/src/features/voice/readingOwner.ts' as string)
    const release = owner.claimReading(() => {}, 'a test')
    owner.updateReading(release, { kind: 'ambient', status: 'Playing', stop: release })
  })
  await page.getByRole('button', { name: 'Comfort', exact: true }).focus()
  await page.keyboard.press('Tab')
  const stop = page.locator('header').getByRole('button', { name: 'Stop ambient sound' })
  await expect(stop).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(stop).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Comfort', exact: true })).toBeFocused()
})

test('Comfort stays inside the screen when large text and Stop wrap the header', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/library')
  await page.evaluate(async () => {
    document.documentElement.style.fontSize = '200%'
    const owner = await import(/* @vite-ignore */ '/src/features/voice/readingOwner.ts' as string)
    const release = owner.claimReading(() => {}, 'a test')
    owner.updateReading(release, { kind: 'ambient', status: 'Playing', stop: release })
  })
  const header = page.locator('header').first()
  await expect(header.getByRole('button', { name: 'Stop ambient sound' })).toBeVisible()
  // The header must really wrap here, otherwise this test proves nothing.
  expect((await header.boundingBox())!.height).toBeGreaterThan(120)
  await page.getByRole('button', { name: 'Comfort', exact: true }).click()
  const panel = page.getByRole('dialog', { name: 'Comfort settings' })
  await expect(panel.getByRole('button', { name: 'Standard', exact: true })).toBeVisible()
  const box = (await panel.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(844)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await panel.getByRole('link', { name: 'All settings' }).scrollIntoViewIfNeeded()
  await expect(panel.getByRole('link', { name: 'All settings' })).toBeInViewport()
  await page.screenshot({ path: info.outputPath('comfort-wrapped.png') })
})
