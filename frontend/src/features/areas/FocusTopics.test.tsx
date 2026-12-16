import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { FocusTopics } from './FocusTopics'

const data = vi.hoisted(() => ({ areas: [] as unknown[] }))
vi.mock('./api', () => ({ useAreas: () => ({ data }) }))
const area = (id: string, focus: boolean, active_lessons = 0, draft_ids: string[] = [], lesson_draft_ids: string[] = []) => ({
  id, title: id, description: `About ${id}`, focus, active_lessons, draft_ids, lesson_draft_ids,
})

it('shows only focus topics and gives the real state of each', () => {
  data.areas = [area('Ready', true, 1), area('Waiting', true, 0, ['n1', 'd1'], ['d1']), area('Notes', true, 0, ['n2']), area('Empty', true), area('Qdrant', false, 3)]
  render(<MemoryRouter><FocusTopics /></MemoryRouter>)
  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'ReadyAbout Ready1 active lesson',
    'WaitingAbout WaitingLesson waiting for your review',
    'NotesAbout NotesContinue your saved material',
    'EmptyAbout EmptyNo lesson yet',
  ])
  expect(screen.getByRole('link', { name: 'Ready' })).toHaveAttribute('href', '/explore?area=Ready')
  expect(screen.getByRole('link', { name: 'Lesson waiting for your review' })).toHaveAttribute('href', '/curriculum?draft=d1')
  expect(screen.getByRole('link', { name: 'Continue your saved material' })).toHaveAttribute('href', '/curriculum?draft=n2')
})

it('shows nothing when no focus topics are set', () => {
  data.areas = [area('Python', false)]
  const { container } = render(<MemoryRouter><FocusTopics /></MemoryRouter>)
  expect(container).toBeEmptyDOMElement()
})
