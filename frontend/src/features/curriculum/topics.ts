import type { Schemas } from '../../lib/api'

type Material = Schemas['KnowledgeMaterialInput']
export type Topic = NonNullable<Material['focus_topic']>

/** Focus topics first, then the technologies that are optional modules. */
export const TOPICS: Record<Topic, string> = {
  'audhs-tutor': 'How this app works',
  ai: 'Artificial intelligence',
  'knowledge-engineering': 'Knowledge representation and engineering',
  'cyborg-psychology': 'Cyborg psychology',
  ethics: 'Ethics and moral judgement',
  'human-flourishing': 'Human flourishing',
  'universal-artist': 'Universal artist',
  elasticsearch: 'Elasticsearch',
  'vector-search': 'Vector search',
  supabase: 'Supabase',
  postgresql: 'PostgreSQL',
  qdrant: 'Qdrant',
  kubernetes: 'Kubernetes',
}

export const isTopic = (value: string | null): value is Topic => value !== null && Object.hasOwn(TOPICS, value)

/** Recorded subject of new material; the topic is what the learner chooses. */
export function topicDomain(topic: Topic | null): NonNullable<Material['domain']> {
  if (topic === 'audhs-tutor' || topic === 'ai' || topic === 'knowledge-engineering' || topic === 'cyborg-psychology') return 'ai_ml'
  if (topic === 'ethics' || topic === 'human-flourishing' || topic === 'universal-artist') return 'meta'
  return 'programming'
}
