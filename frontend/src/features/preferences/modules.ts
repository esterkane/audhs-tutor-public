import { usePreferences } from './api'

const optionalTopics = {
  supabase: 'Supabase',
  elasticsearch: 'Elasticsearch',
  'vector-search': 'Vector search',
  postgresql: 'PostgreSQL',
  qdrant: 'Qdrant',
  kubernetes: 'Kubernetes',
} as const

/** Optional subject modules that are switched off; empty until preferences are known. */
export function useModulesOff() {
  const values = usePreferences().data?.values
  if (!values) return []
  return Object.entries(optionalTopics)
    .filter(([topic]) => values['modules.' + topic.replace('-', '_')] !== true)
    .map(([topic, title]) => ({ topic, title }))
}
