import type { ReactNode } from 'react'
import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-react'
import { cn } from '../../lib/utils'

const tones = {
  neutral: { icon: Info, color: 'text-muted', ground: 'py-2' },
  ok: { icon: CircleCheck, color: 'text-ok', ground: 'bg-ok-tint px-3 py-2' },
  warn: { icon: TriangleAlert, color: 'text-warn', ground: 'bg-warn-tint px-3 py-2' },
  danger: { icon: CircleX, color: 'text-danger', ground: 'bg-danger-tint px-3 py-2' },
}

/** One state in words, with at most one action. The icon repeats the meaning; colour never carries it. */
export function StatusLine({
  tone = 'neutral',
  action,
  children,
}: {
  tone?: keyof typeof tones
  action?: ReactNode
  children: ReactNode
}) {
  const { icon: Icon, color, ground } = tones[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex min-w-0 flex-wrap items-center gap-2 rounded-panel text-sm', ground)}
    >
      <Icon size={16} strokeWidth={1.75} className={cn('shrink-0', color)} aria-hidden="true" />
      <span className="min-w-0 flex-1 break-words">{children}</span>
      {action}
    </div>
  )
}
