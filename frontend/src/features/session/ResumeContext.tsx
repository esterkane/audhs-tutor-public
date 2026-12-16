import type { SessionOut } from '../../lib/api'
import { BLOCK_LABELS } from '../plan/api'

const DAY = 86_400_000

/** "today", "yesterday" or "2 days ago", by calendar day. Nothing when the time is unknown. */
function savedWhen(value: string | null | undefined, now = new Date()) {
  const saved = value ? new Date(value) : null
  if (!saved || Number.isNaN(saved.getTime())) return null
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const days = Math.max(0, Math.round((midnight(now) - midnight(saved)) / DAY))
  return days === 0 ? 'saved today' : days === 1 ? 'saved yesterday' : `saved ${days} days ago`
}

/** Where the saved session stands. A checkpoint says where to return, not which work was completed. */
export function ResumeContext({ session }: { session: SessionOut }) {
  const { state, plan } = session
  const index = state?.block_index
  const block = !state?.plan_complete && state?.block_status === 'running' && index != null ? plan?.[index] : null
  const parts = [
    block && index != null && `Block ${index + 1} of ${plan.length}`,
    block && typeof block.type === 'string' && (BLOCK_LABELS[block.type] ?? 'Learning block'),
    savedWhen(session.saved_at),
  ].filter(Boolean)
  if (!parts.length) return null
  const text = parts.join(' · ')
  return <p className="text-sm text-muted">{text[0].toUpperCase() + text.slice(1)}</p>
}
