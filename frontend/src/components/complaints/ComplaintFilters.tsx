import { Search, X } from 'lucide-react'
import type { ComplaintFilters as Filters, ComplaintStatus, Urgency } from '../../types/complaint'
import { STATUSES, STATUS_META, URGENCIES, URGENCY_META } from '../../utils/meta'

export function ComplaintFilters({ value, onChange, departments }: { value: Filters; onChange: (f: Filters) => void; departments: string[] }) {
  const active = Boolean(value.search || value.department || value.urgency || value.status)
  const set = (patch: Partial<Filters>) => onChange({ ...value, ...patch })

  return (
    <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
        <input
          value={value.search ?? ''}
          onChange={(e) => set({ search: e.target.value })}
          placeholder="Search by ID, text, locality…"
          className="input pl-9"
          aria-label="Search complaints"
        />
      </div>
      <div className="grid grid-cols-3 gap-2 lg:flex">
        <select aria-label="Department" className="input lg:w-44" value={value.department ?? ''} onChange={(e) => set({ department: e.target.value || undefined })}>
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select aria-label="Urgency" className="input lg:w-36" value={value.urgency ?? ''} onChange={(e) => set({ urgency: (e.target.value || undefined) as Urgency | undefined })}>
          <option value="">All urgency</option>
          {URGENCIES.map((u) => (
            <option key={u} value={u}>
              {URGENCY_META[u].label}
            </option>
          ))}
        </select>
        <select aria-label="Status" className="input lg:w-36" value={value.status ?? ''} onChange={(e) => set({ status: (e.target.value || undefined) as ComplaintStatus | undefined })}>
          <option value="">All status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
      </div>
      {active && (
        <button onClick={() => onChange({})} className="btn btn-secondary shrink-0 px-3">
          <X className="size-4" /> Clear
        </button>
      )}
    </div>
  )
}
