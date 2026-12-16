/** Optional subject modules are off by default; existing journeys cover them switched on. */
export default async function switchOnOptionalModules() {
  const api = `http://127.0.0.1:${process.env.SANDBOX_API_PORT ?? '8010'}`
  for (const key of [
    'modules.supabase',
    'modules.elasticsearch',
    'modules.vector_search',
    'modules.postgresql',
    'modules.qdrant',
    'modules.kubernetes',
  ]) {
    const response = await fetch(`${api}/api/preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value: true }),
    })
    if (!response.ok) throw new Error(`${key}: ${response.status} ${await response.text()}`)
  }
}
