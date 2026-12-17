import { Repeat2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Complaint } from '../../types/complaint'
import { timeAgo } from '../../utils/format'
import { StatusBadge, UrgencyBadge } from '../common/Badges'
import { EmptyState } from '../common/States'

export function RecentComplaints({ items }: { items: Complaint[] }) {
  if (!items.length) return <EmptyState title="No complaints yet" />
  return (
    <ul className="divide-y divide-line">
      {items.map((c) => (
        <li key={c.id}>
          <Link to={`/complaints/${c.id}`} className="flex flex-col gap-1.5 px-5 py-3.5 transition-colors hover:bg-surface sm:flex-row sm:items-center sm:gap-4">
            <span className="w-20 shrink-0 font-mono text-xs text-ink-500">{c.id}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-900">{c.summary}</p>
              <p className="text-xs text-ink-500">
                {c.department} · {c.locality} · {timeAgo(c.created_at)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!!c.similar_count && (
                <span title={`${c.similar_count} similar complaints`} className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                  <Repeat2 className="size-3.5" />
                  {c.similar_count}
                </span>
              )}
              <UrgencyBadge urgency={c.urgency} />
              <StatusBadge status={c.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}
