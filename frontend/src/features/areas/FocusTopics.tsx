import { Link } from 'react-router-dom'
import { Card } from '../../components/ui/card'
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
    <section aria-labelledby="focus-topics" className="grid gap-3">
      <h2 id="focus-topics" className="text-panel-title font-semibold">
        Your topics
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Card className="h-full">
              <Link className="font-medium underline" to={`/explore?area=${encodeURIComponent(topic.id)}`}>
                {topic.title}
              </Link>
              <p className="text-sm mt-2">{topic.description}</p>
              <p className="text-sm text-muted mt-2">
                <TopicStatus topic={topic} />
              </p>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
