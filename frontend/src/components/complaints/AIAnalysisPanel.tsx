import { Building2, Gauge, Sparkles } from 'lucide-react'
import type { Complaint } from '../../types/complaint'
import { pct } from '../../utils/format'
import { UrgencyBadge } from '../common/Badges'

/** Shows what the backend's models suggested. Always framed as a recommendation. */
export function AIAnalysisPanel({ complaint }: { complaint: Complaint }) {
  const unassigned = complaint.department === 'Unassigned'
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line bg-brand-50/60 px-5 py-3">
        <Sparkles className="size-4 text-brand-600" />
        <h2 className="text-sm font-semibold text-ink-900">AI recommendation</h2>
        <span className="ml-auto text-[11px] text-ink-500">For officer review, not a final decision</span>
      </div>
      <div className="space-y-5 p-5">
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-500 uppercase">Summary</p>
          <p className="mt-1 text-[15px] font-medium text-ink-900">{complaint.summary}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-line p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              <Building2 className="size-3.5" /> Predicted department
            </p>
            <p className={unassigned ? 'mt-1 font-semibold text-ink-400' : 'mt-1 font-semibold'}>{complaint.department}</p>
            {complaint.department_confidence != null && (
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 rounded-full bg-surface">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: pct(complaint.department_confidence) }} />
                </div>
                <span className="text-xs text-ink-500 tabular-nums">{pct(complaint.department_confidence)} confidence</span>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-line p-3.5">
            <p className="flex items-center gap-1.5 text-xs text-ink-500">
              <Gauge className="size-3.5" /> Urgency
            </p>
            <div className="mt-1.5">
              <UrgencyBadge urgency={complaint.urgency} />
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs font-medium tracking-wide text-ink-500 uppercase">Why this urgency</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">{complaint.urgency_reason}</p>
        </div>
      </div>
    </section>
  )
}
