import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Repeat2 } from 'lucide-react'
import { getErrorMessage } from '../../services/config'
import { loadRepeatGroups, type RepeatGroup } from '../../services/dashboard'
import { timeAgo } from '../../utils/format'
import { Panel } from '../ui/Panel'

export function RepeatReports({ query }: { query: string }) {
  const [groups, setGroups] = useState<RepeatGroup[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    loadRepeatGroups(query, controller.signal)
      .then(data => { if (!controller.signal.aborted) setGroups(data) })
      .catch(e => { if (!controller.signal.aborted) setError(getErrorMessage(e)) })
    return () => controller.abort()
  }, [query])

  return <Panel title="Repeat reports by locality" icon={<Repeat2 className="size-4 text-cyan" />}
    subtitle="Two or more related reports in the selected period. Review the evidence before treating them as one incident."
    bodyClass="divide-y divide-line">
    {error ? <p className="px-5 py-4 text-sm text-crit">Could not load repeat reports. {error}</p>
      : !groups ? <p className="px-5 py-4 text-sm text-muted">Checking earlier reports…</p>
      : !groups.length ? <p className="px-5 py-4 text-sm text-muted">No matching reports in this view.</p>
      : groups.map(g => <details key={g.references[0]} className="px-5 py-4">
        <summary className="cursor-pointer text-sm">
          <strong>{g.locality}</strong> · {g.department ?? 'Awaiting routing'}
          <span className="ml-3 font-medium">{g.report_count} reports · {g.open_count} open</span>
          {g.reported_after_resolution && <span className="ml-3 text-crit">Reported again after resolution</span>}
          <span className="mt-1 block break-words text-muted">{g.summary}</span>
          <span className="text-xs text-dim">Latest report {timeAgo(g.latest_at)}</span>
        </summary>
        <div className="mt-3 flex flex-wrap gap-2">
          {g.references.map(ref => <Link key={ref} className="btn btn-quiet btn-sm"
            to={`/admin/petitions/${ref}?tab=duplicates`}>{ref}</Link>)}
        </div>
      </details>)}
  </Panel>
}
