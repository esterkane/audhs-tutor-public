import { fireEvent, screen, waitFor } from '@testing-library/react'
import { axe } from 'vitest-axe'
import { afterEach, expect, it, vi } from 'vitest'
import type { LaterQuestions } from '../../lib/api'
import { jsonResponse, renderApp } from '../../test/utils'
import { AnswerLaterQuestion, LaterQuestionsNote, ReadyLaterQuestions } from './LaterQuestions'

const lesson = (over: Partial<LaterQuestions> = {}): LaterQuestions => ({
  skill_id: 'k1',
  title: 'Triples and subclasses',
  ready: 0,
  waiting: 0,
  unanswered: 0,
  wait_days: 2,
  opens_at: null,
  ...over,
})
function respond(lessons: LaterQuestions[]) {
  const mock = vi.fn<typeof fetch>(async () => jsonResponse({ lessons }))
  vi.stubGlobal('fetch', mock)
  return mock
}
afterEach(() => vi.unstubAllGlobals())

it('links one ready lesson from Home and collapses the others', async () => {
  const mock = respond([
    lesson({ ready: 1 }),
    lesson({ skill_id: 'k 2', title: 'Ontology scope', ready: 2 }),
  ])
  const { container } = renderApp(<ReadyLaterQuestions />)
  expect(await screen.findByRole('link', { name: 'Triples and subclasses' })).toHaveAttribute('href', '/?lesson=k1')
  expect(screen.getByText(/^1 later question open \(optional\)/)).toBeInTheDocument()
  expect(screen.getByText('Later questions in 1 more lesson').closest('details')).not.toHaveAttribute('open')
  expect(screen.getByText('Ontology scope')).toHaveAttribute('href', '/?lesson=k%202')
  expect(mock.mock.calls.map(([url]) => url)).toEqual(['/api/assess/later'])
  expect((await axe(container)).violations).toEqual([])
})

it('shows nothing when no question is ready or the read fails', async () => {
  const none = respond([])
  const empty = renderApp(<ReadyLaterQuestions />)
  await waitFor(() => expect(none).toHaveBeenCalled())
  expect(empty.container).toBeEmptyDOMElement()
  const failing = vi.fn(async () => jsonResponse({ error: { code: 'x', message: 'down' } }, 500))
  vi.stubGlobal('fetch', failing)
  const failed = renderApp(<ReadyLaterQuestions />)
  await waitFor(() => expect(failing).toHaveBeenCalled())
  expect(failed.container).toBeEmptyDOMElement()
})

it.each([
  [{ waiting: 2, unanswered: 3 }, /2 later questions will open 2 days after .* once\. 3 left to answer\./],
  [{ waiting: 1, opens_at: '2026-12-15T12:00:00+00:00' }, /1 later question opens on .*2026/],
  [{ waiting: 2, opens_at: '2026-12-15T12:00:00+00:00' }, /2 later questions waiting; the first opens on .*2026/],
  [{ ready: 1 }, /^1 later question open now\./],
])('says literally what is left or when it opens: %o', async (over, text) => {
  respond([lesson(over)])
  renderApp(<LaterQuestionsNote skillId="k1" answered="a1" />)
  expect(await screen.findByText(text)).toHaveTextContent('Optional.')
})

it('offers a ready question on the lesson before any explanation', async () => {
  respond([lesson({ ready: 1 })])
  const answer = vi.fn()
  renderApp(<AnswerLaterQuestion skillId="k1" onAnswer={answer} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Answer a later question' }))
  expect(answer).toHaveBeenCalledOnce()
})

it('stays silent on the lesson while questions are only waiting', async () => {
  const mock = respond([lesson({ waiting: 2, unanswered: 1 })])
  const { container } = renderApp(<AnswerLaterQuestion skillId="k1" onAnswer={() => {}} />)
  await waitFor(() => expect(mock).toHaveBeenCalledWith('/api/assess/later?skill_id=k1', expect.anything()))
  expect(container).toBeEmptyDOMElement()
})
