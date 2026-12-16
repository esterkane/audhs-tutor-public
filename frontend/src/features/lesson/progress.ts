import { useQuery } from '@tanstack/react-query'
import { apiFetch, type Schemas } from '../../lib/api'

/** Each ordinary question of a lesson once. No `data` means unknown, not finished. `moment` changes when an answer may have been saved. */
export function useLessonProgress(skillId: string | null, moment = '') {
  return useQuery({
    queryKey: ['lesson-progress', skillId, moment],
    queryFn: ({ signal }) =>
      apiFetch<Schemas['LessonProgress']>(
        `/api/assess/progress?skill_id=${encodeURIComponent(skillId!)}`,
        { signal },
      ),
    enabled: !!skillId,
    // Keep the last count while it refreshes, but never show the count of another lesson.
    placeholderData: (last, query) => (query?.queryKey[1] === skillId ? last : undefined),
    retry: false,
  })
}
