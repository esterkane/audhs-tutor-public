import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { SessionOut } from '../../lib/api'
import { ResumeContext } from './ResumeContext'
const session = { state: { block_status: 'running', block_index: 1, phase: 'assess' }, plan: [{ type: 'retrieval' }, { type: 'new_material', planned_min: 20 }] } as unknown as SessionOut
const daysAgo = (days: number) => {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

describe('resume context', () => {
  it.each([[0, 'saved today'], [1, 'saved yesterday'], [2, 'saved 2 days ago']])('says where and when the place was saved (%i)', (days, text) => {
    render(<ResumeContext session={{ ...session, saved_at: daysAgo(days) }} />)
    expect(screen.getByText(`Block 2 of 2 · New material · ${text}`)).toBeVisible()
  })
  it('leaves out an unknown or unreadable time', () => {
    const { rerender } = render(<ResumeContext session={session} />)
    expect(screen.getByText('Block 2 of 2 · New material')).toBeVisible()
    rerender(<ResumeContext session={{ ...session, saved_at: 'now' }} />)
    expect(screen.getByText('Block 2 of 2 · New material')).toBeVisible()
  })
  it.each(['ended', null])('omits stale activity when status is %s', block_status => {
    const { container } = render(<ResumeContext session={{ ...session, state: { ...session.state, block_status: block_status as 'ended' | null } }} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('shows only the saved time when no block is running', () => {
    render(<ResumeContext session={{ ...session, saved_at: daysAgo(0), state: { ...session.state, block_status: null } }} />)
    expect(screen.getByText('Saved today')).toBeVisible()
  })
  it('does not show a completed plan as unfinished work', () => {
    const { container } = render(<ResumeContext session={{ ...session, state: { ...session.state, plan_complete: true } }} />)
    expect(container).toBeEmptyDOMElement()
  })
  it('does not invent a block for unavailable plan data', () => {
    const { container } = render(<ResumeContext session={{ ...session, plan: [] }} />)
    expect(container).toBeEmptyDOMElement()
  })
})
