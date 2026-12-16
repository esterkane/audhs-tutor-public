import { useRef, useState } from 'react'
import { Markdown } from '../../components/Markdown'
import { Button } from '../../components/ui/button'
import { Card } from '../../components/ui/card'
import type { Schemas } from '../../lib/api'
import { ReadAloud } from '../voice/ReadAloud'
import { PercentBars } from './PercentBars'
import { percentTable } from './percentTable'
import { TripleGraph } from './TripleGraph'
import { statedTriples } from './triples'

type Reading = Schemas['KnowledgeReadingOut']
type Part = { title: string; texts: string[]; explain: boolean }

function partsOf(reading: Reading): Part[] {
  return [
    ...(reading.sections ?? []).map((s) => ({ title: s.title, texts: [s.text], explain: true })),
    ...(reading.examples?.length ? [{ title: 'Worked examples', texts: reading.examples, explain: true }] : []),
    ...(reading.exercises?.length ? [{ title: 'Try it yourself', texts: reading.exercises, explain: false }] : []),
  ]
}

/** The reviewed text of a prepared lesson, one short part at a time. Nothing here is generated. */
export function LessonText({ reading, active, questionLabel, onQuestions }: {
  reading: Reading
  active: boolean
  questionLabel: string
  onQuestions: () => void
}) {
  const parts = partsOf(reading)
  const key = `lesson-text:v1:${reading.draft_id}:${reading.learning_object_version}`
  const [index, setIndex] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(key))
      return Number.isInteger(saved) && saved > 0 && saved < parts.length ? saved : 0
    } catch {
      return 0
    }
  })
  const heading = useRef<HTMLHeadingElement>(null)
  const part = parts[index]
  const last = index === parts.length - 1
  function open(next: number) {
    setIndex(next)
    try {
      localStorage.setItem(key, String(next))
    } catch {
      // The place in the text is a convenience; reading continues without it.
    }
    heading.current?.focus()
  }
  return (
    <Card role="region" aria-label="Lesson text">
      <p className="text-sm text-muted">Part {index + 1} of {parts.length}</p>
      <h2 ref={heading} tabIndex={-1} className="text-lg font-semibold mb-2">{part.title}</h2>
      {part.texts.map((text, i) => {
        const table = percentTable(text)
        return (
        <div key={i} className="mb-3">
          <Markdown headingLevel={3} text={text} />
          <TripleGraph triples={statedTriples(text)} explain={part.explain} />
          {table && <PercentBars table={table} />}
        </div>
        )
      })}
      {active && <ReadAloud key={index} text={part.texts.join('\n\n')} label="Listen" quiet />}
      <nav aria-label="Lesson parts" className="flex flex-wrap gap-2 mt-4">
        {index > 0 && <Button onClick={() => open(index - 1)}>Back</Button>}
        {!last && <Button variant="primary" onClick={() => open(index + 1)}>Next part</Button>}
        <Button variant={last ? 'primary' : 'ghost'} onClick={onQuestions}>{questionLabel}</Button>
      </nav>
    </Card>
  )
}
