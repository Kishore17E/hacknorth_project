import { ChevronRight, Repeat2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Complaint } from '../../types/complaint'
import { formatDate } from '../../utils/format'
import { StatusBadge, UrgencyBadge } from '../common/Badges'

export function ComplaintTable({ items }: { items: Complaint[] }) {
  const navigate = useNavigate()
  const open = (id: string) => navigate(`/complaints/${id}`)

  return (
    <>
      {/* desktop */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface/60 text-left text-xs font-medium tracking-wide text-ink-500 uppercase">
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Summary</th>
              <th className="px-4 py-3">Department</th>
              <th className="px-4 py-3">Urgency</th>
              <th className="px-4 py-3">Locality</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Status</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {items.map((c) => (
              <tr
                key={c.id}
                tabIndex={0}
                onClick={() => open(c.id)}
                onKeyDown={(e) => e.key === 'Enter' && open(c.id)}
                className="group cursor-pointer transition-colors hover:bg-surface focus:bg-surface focus:outline-none"
              >
                <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink-500">{c.id}</td>
                <td className="max-w-md px-4 py-3">
                  <p className="line-clamp-2 font-medium text-ink-900">{c.summary}</p>
                  {!!c.similar_count && (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-red-600">
                      <Repeat2 className="size-3" /> {c.similar_count} similar
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-700">{c.department}</td>
                <td className="px-4 py-3">
                  <UrgencyBadge urgency={c.urgency} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-700">{c.locality}</td>
                <td className="px-4 py-3 whitespace-nowrap text-ink-500">{formatDate(c.created_at)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="pr-3 text-ink-400 group-hover:text-ink-700">
                  <ChevronRight className="size-4" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* mobile */}
      <ul className="divide-y divide-line md:hidden">
        {items.map((c) => (
          <li key={c.id} onClick={() => open(c.id)} className="cursor-pointer space-y-2 p-4 active:bg-surface">
            <div className="flex items-center justify-between text-xs text-ink-500">
              <span className="font-mono">{c.id}</span>
              <span>{formatDate(c.created_at)}</span>
            </div>
            <p className="text-sm font-medium text-ink-900">{c.summary}</p>
            <p className="text-xs text-ink-500">
              {c.department} · {c.locality}
            </p>
            <div className="flex flex-wrap gap-2">
              <UrgencyBadge urgency={c.urgency} />
              <StatusBadge status={c.status} />
              {!!c.similar_count && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                  <Repeat2 className="size-3" /> {c.similar_count} similar
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
