import { useComfort } from './comfortStore'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { BreakReminder, ComfortMenu } from './ComfortControls'
import { useGenerationActivity } from './generationActivity'
import { claimReading, updateReading, useReadingControls } from '../voice/readingOwner'
const save = vi.hoisted(() => vi.fn())
vi.mock('../preferences/api', () => ({ usePreferences: () => ({ data: { values: { 'ui.break_reminder': '15', 'ui.theme': 'dark' } } }), useSetPreference: () => ({ mutate: save, isError: false }) }))
afterEach(() => { cleanup(); vi.useRealTimers(); useGenerationActivity.setState({ count: 0 }); useComfort.setState({ focus: false }); localStorage.clear() })
function advanceActive() {
  for (let i = 0; i < 16; i++) { fireEvent.keyDown(window, { key: 'ArrowDown' }); act(() => vi.advanceTimersByTime(60_000)) }
}
it('counts active time, pauses while idle and defers reminders until generation and editing finish', async () => {
  vi.useFakeTimers()
  render(<MemoryRouter initialEntries={['/curriculum']}><textarea aria-label="Research" /><button>Done writing</button><BreakReminder /></MemoryRouter>)
  act(() => vi.advanceTimersByTime(16 * 60_000))
  expect(screen.queryByLabelText('Gentle break reminder')).toBeNull()
  act(() => useGenerationActivity.setState({ count: 1 }))
  advanceActive()
  expect(screen.queryByLabelText('Gentle break reminder')).toBeNull()
  act(() => screen.getByLabelText('Research').focus())
  act(() => useGenerationActivity.setState({ count: 0 }))
  expect(screen.queryByLabelText('Gentle break reminder')).toBeNull()
  await act(async () => { screen.getByRole('button', { name: 'Done writing' }).focus(); await Promise.resolve() })
  expect(screen.getByLabelText('Gentle break reminder')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Keep learning' }))
  expect(screen.queryByLabelText('Gentle break reminder')).toBeNull()
})
it('never reminds on settings and preserves the explicit focus choice across remounts', () => {
  vi.useFakeTimers()
  const view = render(<MemoryRouter initialEntries={['/preferences']}><ComfortMenu /><BreakReminder /></MemoryRouter>)
  advanceActive()
  expect(screen.queryByLabelText('Gentle break reminder')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Comfort' }))
  fireEvent.click(screen.getByRole('button', { name: 'Focus mode' }))
  expect(JSON.parse(localStorage.getItem('audhs-comfort')!).state.focus).toBe(true)
  view.unmount()
  render(<MemoryRouter><ComfortMenu /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Comfort' }))
  expect(screen.getByRole('button', { name: 'Exit focus mode' })).toHaveAttribute('aria-pressed', 'true')
})

it('holds the display settings, saves a choice, and Escape closes the panel and returns focus', () => {
  render(<MemoryRouter><ComfortMenu /></MemoryRouter>)
  const trigger = screen.getByRole('button', { name: 'Comfort' })
  expect(trigger).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(trigger)
  expect(screen.getByRole('dialog', { name: 'Comfort settings' })).toBeVisible()
  expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Standard' })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: 'Larger' }))
  expect(save).toHaveBeenCalledWith({ key: 'ui.font_scale', value: 'xlarge' })
  fireEvent.keyDown(screen.getByRole('button', { name: 'Larger' }), { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(trigger).toHaveFocus()
})

it('shows Stop next to Comfort only while sound is active and returns focus to Comfort', () => {
  render(<MemoryRouter><ComfortMenu /></MemoryRouter>)
  expect(screen.queryByRole('button', { name: 'Stop voice activity' })).toBeNull()
  let release!: () => void
  act(() => {
    release = claimReading(() => {}, 'a recording')
    updateReading(release, { kind: 'voice', status: 'Listening locally', stop: release })
  })
  fireEvent.click(screen.getByRole('button', { name: 'Stop voice activity' }))
  expect(useReadingControls.getState().reading).toBeNull()
  expect(screen.queryByRole('button', { name: 'Stop voice activity' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Comfort' })).toHaveFocus()
})

it('moves focus into the panel and stays closed after going back and forward', () => {
  function Moves() {
    const go = useNavigate()
    return <><button onClick={() => go(-1)}>Back</button><button onClick={() => go(1)}>Forward</button></>
  }
  render(<MemoryRouter initialEntries={['/projects', '/projects?id=1']}><ComfortMenu /><Moves /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Comfort' }))
  expect(screen.getByRole('button', { name: 'Focus mode' })).toHaveFocus()
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
  expect(screen.queryByRole('dialog')).toBeNull()
})
