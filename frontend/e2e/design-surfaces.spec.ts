import { expect, test, type Page } from '@playwright/test'

const routes = [
  ['/', 'learn', 672], ['/ask', 'learn', 672], ['/together', 'learn', 672],
  ['/library', 'workbench', 896], ['/answers', 'workbench', 896], ['/progress', 'workbench', 896],
  ['/projects', 'workbench', 896], ['/preferences', 'workbench', 896], ['/vocab', 'workbench', 896],
  ['/corpus', 'workbench', 1280], ['/curriculum', 'workbench', 1280], ['/areas', 'workbench', 1280],
  ['/models', 'workbench', 1280], ['/experiments', 'workbench', 1280], ['/map', 'workbench', 1280],
  ['/playground', 'workbench', 1280],
] as const

/** A theme saved by an earlier test would win over the emulated one, so follow the system here. */
async function useScheme(page: Page, scheme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
  await page.route('**/api/preferences', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback()
    const response = await route.fetch()
    const body = await response.json()
    await route.fulfill({ response, json: { ...body, values: { ...body.values, 'ui.theme': 'system' } } })
  })
}

const ground = { light: 'rgb(247, 248, 252)', dark: 'rgb(29, 30, 36)' }

for (const scheme of ['light', 'dark'] as const) {
  test(`each page has the width and text size of its surface in ${scheme}`, async ({ page }, info) => {
    await useScheme(page, scheme)
    await page.setViewportSize({ width: 1800, height: 900 })
    for (const [path, surface, column] of routes) {
      await page.goto(path)
      const main = page.locator('main')
      await expect(main.locator('h1').first()).toBeVisible()
      await expect(page.locator('body')).toHaveCSS('background-color', ground[scheme])
      await expect(page.locator(`[data-surface="${surface}"]`)).toHaveCount(1)
      const found = await main.evaluate((el) => {
        const style = getComputedStyle(el)
        return {
          column: el.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
          text: style.fontSize,
          title: getComputedStyle(el.querySelector('h1')!).fontSize,
        }
      })
      expect(found, path).toEqual({
        column, text: surface === 'learn' ? '16px' : '14px', title: surface === 'learn' ? '28px' : '22px',
      })
      if (['/', '/ask', '/corpus'].includes(path))
        await page.screenshot({ path: info.outputPath(`${path.slice(1) || 'home'}.png`) })
    }
  })
  for (const width of [320, 390]) test(`no page scrolls sideways at ${width} in ${scheme}`, async ({ page }) => {
    await useScheme(page, scheme)
    await page.setViewportSize({ width, height: 844 })
    for (const [path] of routes) {
      await page.goto(path)
      await expect(page.locator('main h1').first()).toBeVisible()
      await expect(page.locator('body')).toHaveCSS('background-color', ground[scheme])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width)
    }
  })
}

test('compact spacing does not widen a reading column', async ({ page }) => {
  await page.setViewportSize({ width: 1800, height: 900 })
  await page.goto('/ask')
  await expect(page.locator('main h1')).toBeVisible()
  await page.evaluate(() => document.documentElement.setAttribute('data-density', 'compact'))
  expect((await page.locator('main').boundingBox())!.width).toBe(704)
})

test('large text on a phone wraps a long title instead of scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/ask')
  const title = page.locator('main h1')
  await expect(title).toBeVisible()
  await title.evaluate((el) => { el.textContent = 'Retrieval with multidimensionalrepresentations' })
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
