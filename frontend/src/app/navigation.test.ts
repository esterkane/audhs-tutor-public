import { expect, it } from 'vitest'
import { navigationPages, surfaceFor } from './navigation'

it.each([
  ['/', 'learn', 'measure'], ['/session', 'learn', 'measure'], ['/review', 'learn', 'measure'],
  ['/recap', 'learn', 'measure'], ['/ask', 'learn', 'measure'], ['/answers/01ABC', 'learn', 'measure'],
  ['/together', 'learn', 'measure'],
  ['/library', 'workbench', 'page'], ['/answers', 'workbench', 'page'], ['/progress', 'workbench', 'page'],
  ['/explore', 'workbench', 'page'], ['/projects', 'workbench', 'page'], ['/preferences', 'workbench', 'page'],
  ['/vocab', 'workbench', 'page'],
  ['/corpus', 'workbench', 'workbench'], ['/curriculum', 'workbench', 'workbench'],
  ['/areas', 'workbench', 'workbench'], ['/models', 'workbench', 'workbench'],
  ['/experiments', 'workbench', 'workbench'], ['/map', 'workbench', 'workbench'],
  ['/corrections', 'workbench', 'workbench'], ['/task-review', 'workbench', 'workbench'],
  ['/playground', 'workbench', 'workbench'], ['/playground/visual-learning', 'workbench', 'workbench'],
  ['/projects/supabase', 'workbench', 'workbench'],
])('%s is a %s screen at %s width', (path, surface, width) => {
  expect(surfaceFor(path)).toEqual({ surface, width })
})

it('treats an address it does not know as a workbench page', () => {
  expect(surfaceFor('/missing')).toEqual({ surface: 'workbench', width: 'page' })
  expect(surfaceFor('/sessions')).toEqual({ surface: 'workbench', width: 'page' })
  expect(surfaceFor('/constructor')).toEqual({ surface: 'workbench', width: 'page' })
})

it('ignores a trailing slash and upper case, as page titles do', () => {
  expect(surfaceFor('/Session/')).toEqual(surfaceFor('/session'))
  expect(surfaceFor('/answers/')).toEqual(surfaceFor('/answers'))
})

it('gives every page in the menus a surface', () => {
  for (const [path] of navigationPages) expect(surfaceFor(path).surface).toMatch(/learn|workbench/)
})
