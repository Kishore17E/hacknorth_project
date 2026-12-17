import clsx from 'clsx'
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { getErrorMessage } from '../../services/api'
import { complaintService } from '../../services/complaintService'
import type { Complaint, ComplaintStatus } from '../../types/complaint'
import { STATUSES, STATUS_META } from '../../utils/meta'
import { formatDateTime } from '../../utils/format'
import { StatusBadge } from '../common/Badges'

export function OfficerReviewPanel({ complaint, onUpdated }: { complaint: Complaint; onUpdated: (c: Complaint) => void }) {
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const changed = status !== complaint.status

  async function save() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const updated = await complaintService.updateStatus(complaint.id, { status, note: note.trim() || undefined })
      onUpdated(updated)
      setNote('')
      setSaved(true)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line bg-ink-900 px-5 py-3 text-white">
        <ShieldCheck className="size-4 text-brand-500" />
        <h2 className="text-sm font-semibold">Officer review</h2>
      </div>
      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-500">Current status</span>
          <StatusBadge status={complaint.status} />
        </div>
        {complaint.updated_at && <p className="-mt-2 text-right text-xs text-ink-400">Updated {formatDateTime(complaint.updated_at)}</p>}

        <fieldset>
          <legend className="label">Set status</legend>
          <div className="grid grid-cols-2 gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatus(s)
                  setSaved(false)
                }}
                className={clsx(
                  'rounded-lg border px-3 py-2 text-left text-sm transition-colors',
                  status === s ? 'border-brand-600 bg-brand-50 font-medium text-brand-700' : 'border-line text-ink-700 hover:bg-surface',
                )}
              >
                {STATUS_META[s].label}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="note" className="label">
            Officer note <span className="font-normal text-ink-400">(optional)</span>
          </label>
          <textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} className="input resize-none" placeholder="e.g. Forwarded to Zone 13 water engineer." />
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {saved && (
          <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            <CheckCircle2 className="size-4" /> Status updated.
          </p>
        )}

        <button onClick={save} disabled={!changed || saving} className="btn btn-primary w-full">
          {saving && <Loader2 className="size-4 animate-spin" />}
          {changed ? `Update to “${STATUS_META[status].label}”` : 'Choose a new status'}
        </button>
        <p className="text-xs leading-relaxed text-ink-500">
          The AI recommendation is advisory. You confirm the department, priority and outcome.
        </p>
      </div>
    </section>
  )
}
