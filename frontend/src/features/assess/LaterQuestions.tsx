import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Button } from '../../components/ui/button'
import { Disclosure } from '../../components/ui/disclosure'
import { apiFetch, type LaterQuestionList, type LaterQuestions as Lesson } from '../../lib/api'

const count = (n: number) => `${n} later ${n === 1 ? 'question' : 'questions'}`
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** Optional information: while loading or after a failed read, nothing is shown. */
function useLaterQuestions(skillId?: string | null, moment = '') {
  return useQuery({
    queryKey: ['later-questions', skillId ?? 'ready', moment],
    queryFn: ({ signal }) =>
      apiFetch<LaterQuestionList>(
        `/api/assess/later${skillId ? `?skill_id=${encodeURIComponent(skillId)}` : ''}`,
        { signal },
      ),
    enabled: skillId !== null,
  }).data?.lessons
}

function lessonText(lesson: Lesson) {
  const parts: string[] = []
  if (lesson.ready > 0) parts.push(`${count(lesson.ready)} open now.`)
  if (lesson.opens_at) {
    const date = new Date(lesson.opens_at).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })
    parts.push(
      lesson.waiting === 1
        ? `1 later question opens on ${date}.`
        : `${count(lesson.waiting)} waiting; the first opens on ${date}.`,
    )
  } else if (lesson.waiting > 0) {
    parts.push(
      `${count(lesson.waiting)} will open ${days(lesson.wait_days)} after you have answered each other question in this lesson once. ${lesson.unanswered} left to answer.`,
    )
  }
  return parts.join(' ')
}

/** Below the feedback on an answer. `answered` changes with each result, so the count stays current. */
export function LaterQuestionsNote({ skillId, answered }: { skillId: string | null; answered: string }) {
  const lesson = useLaterQuestions(skillId, answered)?.[0]
  if (!lesson) return null
  return (
    <p className="text-sm text-muted">
      {lessonText(lesson)} Optional. Home shows a link when a later question is open.
    </p>
  )
}

/** On the lesson, so a memory check does not require reading the explanation again first. */
export function AnswerLaterQuestion({ skillId, onAnswer }: { skillId: string | null; onAnswer: () => void }) {
  const ready = useLaterQuestions(skillId, 'lesson')?.[0]?.ready ?? 0
  if (!ready) return null
  return (
    <section aria-label="Later questions" className="mb-4 grid justify-items-start gap-2">
      <p className="text-sm">
        {count(ready)} open (optional). To check what you remember, answer before reading the lesson again.
      </p>
      <Button onClick={onAnswer}>Answer a later question</Button>
    </section>
  )
}

function ReadyLink({ lesson }: { lesson: Lesson }) {
  return (
    <p className="min-w-0 break-words">
      {count(lesson.ready)} open (optional):{' '}
      <Link className="underline" to={`/?lesson=${encodeURIComponent(lesson.skill_id)}`}>
        {lesson.title}
      </Link>
    </p>
  )
}

/** One quiet line on Home; further lessons stay collapsed. Opening the link starts nothing. */
export function ReadyLaterQuestions() {
  const [first, ...more] = useLaterQuestions() ?? []
  if (!first) return null
  return (
    <section aria-label="Later questions" className="grid gap-2 text-sm">
      <ReadyLink lesson={first} />
      {more.length > 0 && (
        <Disclosure label={`Later questions in ${more.length} more ${more.length === 1 ? 'lesson' : 'lessons'}`}>
          {more.map((lesson) => (
            <ReadyLink key={lesson.skill_id} lesson={lesson} />
          ))}
        </Disclosure>
      )}
    </section>
  )
}
