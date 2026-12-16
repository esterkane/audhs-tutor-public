import { expect, test } from '@playwright/test'
import { openHomeMore } from './helpers'
import axe from 'axe-core'

const area = (id: string, title: string, focus: boolean, active_lessons = 0, draft_ids: string[] = []) => ({
  id, title, slug: id, description: `About ${title}.`, focus, active_lessons, draft_ids, lesson_draft_ids: draft_ids, terms: [], courses: [], documents: 0, related: [],
})

for (const width of [320, 1280]) {
  test(`Home lists the focus topics and opens a waiting lesson ${width}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 })
    await page.route('**/api/areas', (route) =>
      route.fulfill({
        json: {
          areas: [area('cyborg', 'Cyborg psychology', true), area('graphs', 'Knowledge graphs', true, 0, ['waiting']), area('qdrant', 'Qdrant', false)],
          unassigned_documents: 0,
          total_documents: 0,
        },
      }),
    )
    await page.goto('/')
    await openHomeMore(page)
    const topics = page.getByRole('region', { name: 'Your topics' })
    await expect(topics.getByRole('listitem')).toHaveCount(2)
    await expect(topics.getByRole('listitem').first()).toContainText('No lesson yet')
    await page.addScriptTag({ content: axe.source })
    expect(await page.evaluate(async () => (await (window as unknown as { axe: typeof axe }).axe.run('main')).violations)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('focus-topics.png'), fullPage: true })
    await topics.getByRole('link', { name: 'Lesson waiting for your review' }).click()
    await expect(page).toHaveURL(/\/curriculum\?draft=waiting$/)
  })
}
