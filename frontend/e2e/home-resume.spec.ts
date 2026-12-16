import { expect, test } from '@playwright/test'

for (const width of [320, 800, 1280]) {
  test(`Home puts the saved topic first at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 })
    await page.route('**/api/sessions/current', (route) =>
      route.fulfill({
        json: {
          id: 'fixture',
          active_skill: { id: 'topic', title: 'Comparing groups' },
          plan: [{ type: 'retrieval', planned_min: 10 }],
          state: { block_index: 0, skill_id: 'topic', block_status: 'running', phase: 'review', plan_complete: false },
        },
      }),
    )
    const preparations: string[] = []
    let releasePreparation!: () => void
    const held = new Promise<void>(resolve => { releasePreparation = resolve })
    await page.route('**/api/sessions/fixture/prepare', async route => {
      preparations.push(route.request().method())
      await held
      await route.fulfill({ status: 503, body: 'unavailable' })
    })
    await page.goto('/')
    const resume = page.getByRole('button', { name: /^Continue$/ })
    await expect(resume).toBeVisible()
    await expect(page.getByText('Block 1 of 1 · Warm-up review', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
    await expect(page.getByText('Continue returns to your review and keeps your saved place.')).toBeVisible()
    const options = page.locator('summary').filter({ hasText: 'Start something else' })
    await expect(options.locator('..')).not.toHaveAttribute('open')
    const box = await resume.boundingBox()
    expect(box!.y).toBeLessThan((await options.boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    // One primary action while a saved session exists.
    expect(await page.locator('main').getByRole('button', { name: /^(Start|Continue)$/ }).count()).toBe(1)
    await page.getByRole('button', { name: 'Change for a new session' }).click()
    await expect(options.locator('..')).toHaveAttribute('open', '')
    await expect(page.getByRole('group', { name: 'Capacity today' }).locator('[aria-pressed="true"]')).toBeFocused()
    const topic = page.locator('summary').filter({ hasText: 'Change new-session topic' })
    await expect(topic.locator('..')).not.toHaveAttribute('open')
    expect((await topic.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await topic.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('combobox', { name: 'Knowledge area' })).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(topic.locator('..')).not.toHaveAttribute('open')
    await page.screenshot({ path: info.outputPath('resume-home.png'), fullPage: true })
    expect(preparations).toEqual([])
    await resume.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/review$/)
    await expect.poll(() => preparations).toEqual(['POST'])
    releasePreparation()
  })
}

test('an empty chosen topic offers activation instead of a dead Start button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.route('**/api/sessions/current', (route) => route.fulfill({ json: null }))
  await page.route('**/api/preferences', (route) =>
    route.fulfill({ json: { values: { 'goal.area': 'empty-topic' } } }),
  )
  await page.route('**/api/skills', (route) => route.fulfill({ json: { skills: [], next_skill_id: null } }))
  await page.route('**/api/areas', (route) =>
    route.fulfill({
      json: {
        areas: [
          {
            id: 'empty-topic',
            title: 'Local inference',
            terms: ['local'],
            description: '',
            documents: 1,
            courses: [],
            draft_ids: [],
            related: [],
          },
        ],
        total_documents: 1,
        unassigned_documents: 0,
      },
    }),
  )
  await page.goto('/')
  const startCard = page.getByLabel('New session')
  await expect(startCard.getByText(/Local inference has no activated lessons yet|No lesson is available in Local inference/)).toBeVisible()
  await expect(startCard.getByRole('button', { name: 'Start', exact: true })).toHaveCount(0)
  const activate = startCard.getByRole('link', { name: 'Review and activate a lesson', exact: true })
  await expect(activate).toHaveAttribute('href', '/areas?area=empty-topic')
  await activate.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/areas\?area=empty-topic$/)
})
