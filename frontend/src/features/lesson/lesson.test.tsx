import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Schemas } from '../../lib/api'
import { LessonText } from './LessonText'
import { percentTable } from './percentTable'
import { TripleGraph } from './TripleGraph'
import { inferredTypes, placeTriples, statedTriples, type Triple } from './triples'

const VIOLIN: Triple[] = [
  ['violin1', 'type', 'Violin'],
  ['Violin', 'subClassOf', 'StringInstrument'],
  ['StringInstrument', 'subClassOf', 'Instrument'],
]
const TEXT =
  'Stated: (violin1, type, Violin), (Violin, subClassOf, StringInstrument), and (StringInstrument, subClassOf, Instrument). What follows?'

describe('statements in a text', () => {
  it('reads an introduced list and ignores statements that are only discussed', () => {
    expect(statedTriples(TEXT)).toEqual(VIOLIN)
    expect(statedTriples('It follows (a, type, B), (a, type, C).')).toEqual([])
    expect(statedTriples('Stated: (a, type, ?x), (a, type, B).')).toEqual([])
    expect(statedTriples('Plain prose without statements.')).toEqual([])
  })
  it('infers types along the class chain, never for a class, and survives a cycle', () => {
    expect(inferredTypes(VIOLIN)).toEqual([
      ['violin1', 'type', 'StringInstrument'],
      ['violin1', 'type', 'Instrument'],
    ])
    expect(inferredTypes(VIOLIN.slice(1))).toEqual([])
    const cycle: Triple[] = [['x', 'type', 'A'], ['A', 'subClassOf', 'B'], ['B', 'subClassOf', 'A']]
    expect(inferredTypes(cycle)).toEqual([['x', 'type', 'B']])
    expect(placeTriples(cycle)).toHaveLength(3)
  })
  it('places classes with many shared ancestors without walking every path', () => {
    const layers = 40 // 2^40 paths: only finishes when each name is visited once
    const triples: Triple[] = Array.from({ length: layers }, (_, i) =>
      ['a', 'b'].flatMap((x) => ['a', 'b'].map((y): Triple => [`${x}${i}`, 'subClassOf', `${y}${i + 1}`])),
    ).flat()
    const placed = new Map(placeTriples(triples).map((p) => [p.name, p.row]))
    expect([placed.get('a0'), placed.get('b39'), placed.get('a40')]).toEqual([40, 1, 0])
  })
  it('keeps a class above a cycle that leads to it', () => {
    const placed = placeTriples([['A', 'subClassOf', 'B'], ['B', 'subClassOf', 'A'], ['B', 'subClassOf', 'Top']])
    expect(placed.map((p) => [p.name, p.row])).toEqual([['A', 1], ['B', 1], ['Top', 0]])
  })
  it('never places two names on the same spot', () => {
    const placed = placeTriples([...VIOLIN, ['cello1', 'type', 'Cello'], ['Cello', 'subClassOf', 'StringInstrument']])
    expect(new Set(placed.map((p) => `${p.column}:${p.row}`)).size).toBe(placed.length)
  })
})

describe('percentage table', () => {
  const table = '| Way | Practice | Exam |\n|---|---:|---:|\n| Book | 28% | 32% |\n| Chat | 42% | 27% |'
  it('reads only a complete table of percentages', () => {
    expect(percentTable(`Text.\n\n${table}\n\nMore.`)).toEqual({
      columns: ['Practice', 'Exam'],
      rows: [{ name: 'Book', values: [28, 32] }, { name: 'Chat', values: [42, 27] }],
    })
    expect(percentTable(table.replace('27%', 'about a quarter'))).toBeNull()
    expect(percentTable(table.replace('27%', '270%'))).toBeNull()
    expect(percentTable('81% against 75% | no table')).toBeNull()
  })
})

describe('graph picture', () => {
  it('shows what follows only on request, and never in a question', () => {
    const { rerender } = render(<TripleGraph triples={VIOLIN} explain />)
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toContain('Inferred')
    fireEvent.click(screen.getByRole('button', { name: 'Show what follows' }))
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Inferred: violin1 type StringInstrument; violin1 type Instrument')
    rerender(<TripleGraph triples={VIOLIN} />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toContain('Inferred')
  })
})

describe('lesson text', () => {
  beforeEach(() => localStorage.clear())
  const reading = {
    draft_id: 'd1', learning_object_version: 1, title: 'T', objective: '', explanation: '', worked_example: '',
    question: '', notes: '', sources: [],
    sections: [{ title: 'First idea', text: 'One.' }, { title: 'Second idea', text: 'Two.' }],
    examples: [TEXT], exercises: ['Draw it.'],
  } as Schemas['KnowledgeReadingOut']
  const view = (onQuestions = vi.fn()) => render(
    <QueryClientProvider client={new QueryClient()}><MemoryRouter>
      <LessonText reading={reading} active questionLabel="Start the questions" onQuestions={onQuestions} />
    </MemoryRouter></QueryClientProvider>,
  )
  it('moves part by part, keeps the place, and lets the learner go to the questions at any time', () => {
    const onQuestions = vi.fn()
    const { unmount } = view(onQuestions)
    expect(screen.getByRole('heading', { name: 'First idea' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Start the questions' }))
    expect(onQuestions).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Next part' }))
    expect(screen.getByRole('heading', { name: 'Second idea' })).toHaveFocus()
    fireEvent.click(screen.getByRole('button', { name: 'Next part' }))
    expect(screen.getByRole('img')).toBeVisible()
    unmount()
    view()
    expect(screen.getByText('Part 3 of 4')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Next part' }))
    expect(screen.queryByRole('button', { name: 'Next part' })).not.toBeInTheDocument()
  })
})
