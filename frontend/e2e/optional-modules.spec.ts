import { expect, test } from '@playwright/test'
import axe from 'axe-core'
import { API, expectOk } from './helpers'

test('a module switched off disappears and returns with its writing', async ({ page, request }) => {
  const set = async (value: boolean) =>
    expectOk(await request.put(`${API}/api/preferences`, { data: { key: 'modules.elasticsearch', value } }))
  const projects = async () =>
    (await (await request.get(`${API}/api/projects`)).json()) as { id: string; slug: string; version: number; notes: string; evidence: string; reflection: string; status: string }[]
  await set(true)
  try {
    const project = (await projects()).find((row) => row.slug === 'elasticsearch-relevance')!
    await expectOk(
      await request.put(`${API}/api/projects/${project.id}`, {
        data: { expected_version: project.version, notes: 'Kept note', evidence: project.evidence, reflection: project.reflection, status: 'working' },
      }),
    )
    await page.goto('/preferences')
    const toggle = page.getByRole('switch', { name: /^Elasticsearch module/ })
    await expect(toggle).toBeChecked()
    await toggle.click()
    await expect(toggle).not.toBeChecked()

    await page.goto('/projects')
    await expect(page.getByText(/Optional modules switched off: Elasticsearch/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open project: PostgreSQL' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open project: Elasticsearch' })).toHaveCount(0)
    await page.addScriptTag({ content: axe.source })
    expect(await page.evaluate(async () => (await (window as unknown as { axe: typeof axe }).axe.run('main')).violations)).toEqual([])

    await page.getByRole('link', { name: 'Change this in Preferences' }).click()
    await page.getByRole('switch', { name: /^Elasticsearch module/ }).click()
    await expect(page.getByRole('switch', { name: /^Elasticsearch module/ })).toBeChecked()
    await page.goto('/projects')
    await page.getByRole('button', { name: 'Open project: Elasticsearch' }).click()
    await expect(page.getByLabel('My project notes')).toHaveValue('Kept note')
  } finally {
    await set(true)
  }
})

test('the Supabase page explains a switched-off module', async ({ page, request }) => {
  const set = async (value: boolean) =>
    expectOk(await request.put(`${API}/api/preferences`, { data: { key: 'modules.supabase', value } }))
  await set(false)
  try {
    await page.goto('/projects/supabase')
    await expect(page.getByText('The optional Supabase module is switched off. Your saved work is kept.')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Switch it on in Preferences' })).toBeVisible()
  } finally {
    await set(true)
  }
})
