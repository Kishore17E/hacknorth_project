import clsx from 'clsx'
import { GitCompareArrows, MapPin, Repeat2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { USE_MOCK } from '../../services/api'
import type { SimilarComplaint } from '../../types/complaint'
import { formatDate } from '../../utils/format'
import { SampleTag, StatusBadge } from '../common/Badges'
import { ErrorState, LoadingState } from '../common/States'

function scoreTone(s: number) {
  if (s >= 0.8) return { bar: 'bg-red-500', text: 'text-red-700', label: 'Likely duplicate' }
  if (s >= 0.65) return { bar: 'bg-amber-500', text: 'text-amber-700', label: 'Closely related' }
  return { bar: 'bg-slate-400', text: 'text-ink-600', label: 'Related' }
}

export function SimilarComplaints({
  items,
  locality,
  loading,
  error,
  onRetry,
}: {
  items: SimilarComplaint[] | null
  locality: string
  loading?: boolean
  error?: string | null
  onRetry?: () => void
}) {
  const sameArea = items?.filter((s) => s.locality.toLowerCase() === locality.toLowerCase()).length ?? 0

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-5 py-3">
        <GitCompareArrows className="size-4 text-ink-500" />
        <h2 className="text-sm font-semibold text-ink-900">Similar previous complaints</h2>
        {USE_MOCK && <SampleTag />}
        {items && items.length > 0 && <span className="ml-auto text-xs text-ink-500">{items.length} found</span>}
      </div>

      {loading ? (
        <LoadingState label="Looking for related complaints…" />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : !items?.length ? (
        <div className="px-5 py-8 text-center text-sm text-ink-500">No similar earlier complaints were returned for this complaint.</div>
      ) : (
        <>
          {sameArea >= 2 && (
            <div className="flex items-start gap-3 border-b border-red-100 bg-red-50 px-5 py-3">
              <Repeat2 className="mt-0.5 size-4 shrink-0 text-red-600" />
              <p className="text-sm text-red-900">
                <strong>Recurring problem in {locality}.</strong> {sameArea} related complaints come from the same locality — this may need a
                root-cause fix rather than a one-off response.
              </p>
            </div>
          )}
          <ul className="divide-y divide-line">
            {items.map((s) => {
              const t = scoreTone(s.similarity)
              const local = s.locality.toLowerCase() === locality.toLowerCase()
              return (
                <li key={s.id}>
                  <Link to={`/complaints/${s.id}`} className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-surface sm:flex-row sm:items-center sm:gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-ink-500">
                        <span className="font-mono">{s.id}</span>
                        <span className={clsx('inline-flex items-center gap-0.5', local && 'font-medium text-red-700')}>
                          <MapPin className="size-3" />
                          {s.locality}
                        </span>
                        {s.created_at && <span>· {formatDate(s.created_at)}</span>}
                      </div>
                      <p className="mt-0.5 text-sm text-ink-900">{s.summary}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {s.status && <StatusBadge status={s.status} />}
                      <div className="w-32">
                        <div className="flex justify-between text-[11px]">
                          <span className={t.text}>{t.label}</span>
                          <span className="font-medium tabular-nums">{Math.round(s.similarity * 100)}%</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full bg-surface">
                          <div className={clsx('h-full rounded-full', t.bar)} style={{ width: `${Math.round(s.similarity * 100)}%` }} />
                        </div>
                      </div>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
