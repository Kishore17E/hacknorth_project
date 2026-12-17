import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/common/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../components/common/States'
import { ComplaintFilters } from '../components/complaints/ComplaintFilters'
import { ComplaintTable } from '../components/complaints/ComplaintTable'
import { useAsync } from '../hooks/useAsync'
import { applyFilters, complaintService } from '../services/complaintService'
import type { ComplaintFilters as Filters, ComplaintStatus, Urgency } from '../types/complaint'
import { URGENCY_META } from '../utils/meta'

type Sort = 'newest' | 'urgent'

export default function Complaints() {
  const [params, setParams] = useSearchParams()
  const [sort, setSort] = useState<Sort>('newest')
  const filters: Filters = {
    search: params.get('search') ?? undefined,
    department: params.get('department') ?? undefined,
    urgency: (params.get('urgency') as Urgency) ?? undefined,
    status: (params.get('status') as ComplaintStatus) ?? undefined,
  }
  const setFilters = (f: Filters) => {
    const next = new URLSearchParams()
    Object.entries(f).forEach(([k, v]) => v && next.set(k, v))
    setParams(next, { replace: true })
  }

  // Fetch once and filter in the browser: instant search at hackathon data sizes.
  const { data, loading, error, reload } = useAsync(() => complaintService.list())

  const departments = useMemo(() => [...new Set((data ?? []).map((c) => c.department))].sort(), [data])
  const rows = useMemo(() => {
    const list = applyFilters(data ?? [], filters)
    return list.sort((a, b) =>
      sort === 'urgent'
        ? URGENCY_META[a.urgency].rank - URGENCY_META[b.urgency].rank || b.created_at.localeCompare(a.created_at)
        : b.created_at.localeCompare(a.created_at),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, params, sort])

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Complaints"
        description="Search, filter and open any complaint to review the AI recommendation."
        actions={
          <Link to="/submit" className="btn btn-primary">
            <Plus className="size-4" /> New complaint
          </Link>
        }
      />
      <div className="card overflow-hidden">
        <ComplaintFilters value={filters} onChange={setFilters} departments={departments} />
        {loading && !data ? (
          <LoadingState label="Loading complaints…" />
        ) : error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState title="No complaints yet" hint="Submitted complaints will appear here." action={<Link to="/submit" className="btn btn-primary mt-2">Submit the first one</Link>} />
        ) : !rows.length ? (
          <EmptyState title="No complaints match these filters" action={<button className="btn btn-secondary mt-2" onClick={() => setFilters({})}>Clear filters</button>} />
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs text-ink-500">
              <span>
                Showing <strong className="text-ink-800">{rows.length}</strong> of {data.length}
              </span>
              <label className="flex items-center gap-2">
                Sort
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border border-line bg-white px-2 py-1 text-xs">
                  <option value="newest">Newest first</option>
                  <option value="urgent">Most urgent first</option>
                </select>
              </label>
            </div>
            <ComplaintTable items={rows} />
          </>
        )}
      </div>
    </div>
  )
}
