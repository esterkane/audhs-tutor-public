export const primaryPages = [
  ['/', 'Home'], ['/library', 'Library'], ['/progress', 'Progress'], ['/projects', 'Projects'], ['/ask', 'Ask'], ['/preferences', 'Settings'],
] as const
export const toolPages = [
  ['/areas', 'Learning areas'], ['/corpus', 'Materials'], ['/models', 'Models'], ['/experiments', 'Experiments'],
  ['/curriculum', 'Knowledge material'], ['/answers', 'Saved answers'], ['/playground', 'Playground'],
  ['/vocab', 'Vocabulary'], ['/together', 'Quiet space'],
  ['/explore', 'Explore'],
  ['/map', 'Skill map'], ['/review', 'Review'], ['/corrections', 'Correction drafts'],
] as const

/** One palette entry per destination. Its name is also the page's h1 and browser title. */
export const navigationPages = [...primaryPages, ...toolPages]

export type Surface = { surface: 'learn' | 'workbench'; width: 'measure' | 'page' | 'workbench' }

const learn: Surface = { surface: 'learn', width: 'measure' }
const page: Surface = { surface: 'workbench', width: 'page' }
const workbench: Surface = { surface: 'workbench', width: 'workbench' }

/** The design system's route map. A path that is not listed is a workbench page. */
const surfaces: Record<string, Surface> = {
  '/': learn, '/session': learn, '/review': learn, '/recap': learn, '/ask': learn, '/together': learn,
  '/library': page, '/answers': page, '/progress': page, '/explore': page,
  '/projects': page, '/preferences': page, '/vocab': page,
  '/corpus': workbench, '/curriculum': workbench, '/areas': workbench, '/models': workbench,
  '/experiments': workbench, '/map': workbench, '/corrections': workbench, '/task-review': workbench,
}

export function surfaceFor(pathname: string): Surface {
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  if (path.startsWith('/answers/')) return learn
  if (path === '/playground' || path.startsWith('/playground/') || path.startsWith('/projects/')) return workbench
  return surfaces[path] ?? page
}
