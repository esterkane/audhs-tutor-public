import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { MainNavigation } from './MainNavigation'

afterEach(() => { vi.restoreAllMocks(); sessionStorage.clear() })
const show = (path: string) => render(<MemoryRouter initialEntries={[path]}><MainNavigation /></MemoryRouter>)

it('starts as icons on a learning screen and with labels in the workbench', () => {
  const learn = show('/ask')
  expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByRole('link', { name: 'Library' })).toHaveAttribute('title', 'Library')
  learn.unmount()
  show('/models')
  expect(screen.getByRole('button', { name: 'Collapse navigation' })).toHaveAttribute('aria-expanded', 'true')
})

it('remembers a manual choice for that kind of screen only', () => {
  const first = show('/ask')
  fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }))
  expect(screen.getByRole('button', { name: 'Collapse navigation' })).toBeVisible()
  first.unmount()
  const home = show('/')
  expect(screen.getByRole('button', { name: 'Collapse navigation' })).toBeVisible()
  home.unmount()
  show('/library')
  fireEvent.click(screen.getByRole('button', { name: 'Collapse navigation' }))
  expect(JSON.parse(sessionStorage.getItem('audhs-rail')!)).toEqual({ learn: false, workbench: true })
})

it('still works when the tab storage is damaged or blocked', () => {
  sessionStorage.setItem('audhs-rail', '{"learn":"yes"')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
  show('/')
  fireEvent.click(screen.getByRole('button', { name: 'Expand navigation' }))
  expect(screen.getByRole('button', { name: 'Collapse navigation' })).toBeVisible()
})
