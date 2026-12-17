import clsx from 'clsx'
import type { ComplaintStatus, Urgency } from '../../types/complaint'
import { STATUS_META, URGENCY_META } from '../../utils/meta'

const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset'

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const m = URGENCY_META[urgency]
  return (
    <span className={clsx(base, m.badge)}>
      <span className={clsx('size-1.5 rounded-full', m.dot)} />
      {m.label}
    </span>
  )
}

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const m = STATUS_META[status]
  return <span className={clsx(base, m.badge)}>{m.label}</span>
}

export function SampleTag({ className }: { className?: string }) {
  return (
    <span
      title="Sample data written for the demo, not produced by the backend"
      className={clsx('rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-amber-800 uppercase', className)}
    >
      Sample
    </span>
  )
}
