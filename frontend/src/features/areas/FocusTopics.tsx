import { Link } from 'react-router-dom'
import { useAreas, type Area } from './api'

/** Activated is not the same as startable (prerequisites), and saved notes are not yet a lesson. */
function TopicStatus({ topic }: { topic: Area }) {
  if (topic.active_lessons > 0)
    return `${topic.active_lessons} active ${topic.active_lessons === 1 ? 'lesson' : 'lessons'}`
  const lesson = topic.lesson_draft_ids?.[0]
  const draft = lesson ?? topic.draft_ids[0]
  if (!draft) return 'No lesson yet'
  return (
    <Link className="underline" to={`/curriculum?draft=${encodeURIComponent(draft)}`}>
      {lesson ? 'Lesson waiting for your review' : 'Continue your saved material'}
    </Link>
  )
}

/** The learner's current focus topics, each with its real state. */
export function FocusTopics() {
  const topics = useAreas().data?.areas?.filter((area) => area.focus) ?? []
  if (!topics.length) return null
  return (
    <section aria-labelledby="focus-topics" className="grid gap-1">
      <h2 id="focus-topics" className="text-sm font-semibold">
        Your topics
      </h2>
      <ul className="divide-y divide-line">
        {topics.map((topic) => (
          <li key={topic.id} className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 py-2 text-sm">
            <Link className="min-w-0 underline" to={`/explore?area=${encodeURIComponent(topic.id)}`}>
              {topic.title}
            </Link>
            <span className="text-muted">
              <TopicStatus topic={topic} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
