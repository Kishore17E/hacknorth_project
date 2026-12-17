import { MapPin, Repeat2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { RepeatHotspot } from '../../types/complaint'
import { EmptyState } from '../common/States'

export function RepeatHotspots({ data }: { data: RepeatHotspot[] }) {
  if (!data.length) return <EmptyState title="No recurring problems detected" hint="Hotspots appear when 3 or more related complaints come from one locality." />
  return (
    <ul className="divide-y divide-line">
      {data.map((h) => (
        <li key={`${h.locality}-${h.department}`}>
          <Link
            to={`/complaints?department=${encodeURIComponent(h.department)}&search=${encodeURIComponent(h.locality)}`}
            className="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-surface"
          >
            <div className="mt-0.5 rounded-lg bg-red-50 p-2 text-red-600">
              <Repeat2 className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink-900">
                {h.department} <span className="font-normal text-ink-500">·</span>{' '}
                <span className="inline-flex items-center gap-1 font-normal text-ink-600">
                  <MapPin className="size-3" />
                  {h.locality}
                </span>
              </p>
              <p className="truncate text-xs text-ink-500">Latest: {h.latest_summary}</p>
            </div>
            <span className="shrink-0 rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white tabular-nums">{h.count}×</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
