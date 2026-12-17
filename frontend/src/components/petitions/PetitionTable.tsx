import clsx from 'clsx'
import { ArrowDown, ArrowUp, Bookmark, ChevronRight, GitMerge, UserCheck } from 'lucide-react'
import { useWorkspace } from '../../context/WorkspaceContext'
import { useNavigate } from 'react-router-dom'
import type { Petition } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate, pct, timeAgo } from '../../utils/format'
import { DepartmentBadge, StatusBadge, UrgencyBadge } from '../ui/Badges'
import { Tooltip } from '../ui/Tooltip'

export type SortKey = 'created_at' | 'urgency' | 'department' | 'status' | 'confidence'
export interface Sort { key: SortKey; dir: 'asc' | 'desc' }

function Th({ label, k, sort, onSort, className = '' }: { label: string; k?: SortKey; sort?: Sort; onSort?: (k: SortKey) => void; className?: string }) {
  const active = k && sort?.key === k
  return (
    <th className={clsx('px-4 py-3 font-medium', className)} aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
      {k && onSort ? (
        <button onClick={() => onSort(k)} className={clsx('inline-flex items-center gap-1 hover:text-fg', active && 'text-fg')}>
          {label}{active && (sort!.dir === 'asc' ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
        </button>
      ) : label}
    </th>
  )
}

export function PetitionTable({ items, sort, onSort, compact, showConfidence = true, selected, onSelect }: { items: Petition[]; sort?: Sort; onSort?: (k: SortKey) => void; compact?: boolean; showConfidence?: boolean; selected?: Set<string>; onSelect?: (refs: string[], on: boolean) => void }) {
  const navigate = useNavigate()
  const { isBookmarked, toggleBookmark } = useWorkspace()
  const open = (p: Petition) => navigate(`/admin/petitions/${p.reference_code}`)
  const py = compact ? 'py-2' : 'py-3.5'
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-[11px] tracking-wider text-dim uppercase">
            {onSelect && <th className="w-10 pl-4"><input type="checkbox" aria-label="Select all on this page" className="size-4 accent-[var(--cp-accent)]" checked={items.length > 0 && items.every((p) => selected?.has(p.reference_code))} onChange={(e) => onSelect(items.map((p) => p.reference_code), e.target.checked)} /></th>}
            <Th label="Reference" />
            <Th label="Summary" />
            <Th label="Department" k="department" sort={sort} onSort={onSort} />
            <Th label="Urgency" k="urgency" sort={sort} onSort={onSort} />
            {showConfidence && <Th label="Confidence" k="confidence" sort={sort} onSort={onSort} />}
            <Th label="Status" k="status" sort={sort} onSort={onSort} />
            <Th label="Duplicates" />
            <Th label="Date" k="created_at" sort={sort} onSort={onSort} />
            <th className="px-2 py-3 font-medium">Pin</th>
            <th className="w-8" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {items.map((p) => (
            <tr key={p.reference_code} tabIndex={0} onClick={() => open(p)} onKeyDown={(e) => e.key === 'Enter' && open(p)}
              className={clsx('group cursor-pointer transition-colors hover:bg-tint/[0.03] focus:bg-tint/[0.04] focus:outline-none', selected?.has(p.reference_code) && 'bg-cyan/[0.05]')}>
              {onSelect && <td className="pl-4" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select ${p.reference_code}`} className="size-4 accent-[var(--cp-accent)]" checked={!!selected?.has(p.reference_code)} onChange={(e) => onSelect([p.reference_code], e.target.checked)} /></td>}
              <td className={clsx('px-4 font-mono text-xs whitespace-nowrap text-muted', py)}>{p.reference_code}{p.incident_id && <span title={`Part of incident ${p.incident_id}`} className="ml-1.5 rounded bg-violet/15 px-1 text-[10px] text-violet">INC</span>}{(p.reopened_count ?? 0) > 0 && <span title="Reopened by citizen" className="ml-1 rounded bg-crit/15 px-1 text-[10px] text-crit">REOPENED</span>}</td>
              <td className={clsx('max-w-[380px] px-4', py)}>
                <p className="truncate font-medium" dir="auto">{p.summary}</p>
                <p className="mt-0.5 flex items-center gap-2 text-xs text-dim">
                  <span className="truncate">{p.location_name?.split(',')[0] ?? '—'} · {(p.language ?? 'en').toUpperCase()}</span>
                  {p.category && <span className="hidden truncate xl:inline">· {p.category}</span>}
                  {p.review?.reviewed_at && <Tooltip content="Reviewed by an official"><UserCheck className="size-3 shrink-0 text-ok" /></Tooltip>}
                </p>
              </td>
              <td className={clsx('px-4', py)}><DepartmentBadge department={officialDepartment(p)} /></td>
              <td className={clsx('px-4', py)}><UrgencyBadge urgency={officialUrgency(p)} /></td>
              {showConfidence && <td className={clsx('px-4 text-muted tabular-nums', py)}>{pct(p.department_confidence)}</td>}
              <td className={clsx('px-4', py)}><StatusBadge status={p.status} /></td>
              <td className={clsx('px-4', py)}>{(p.duplicate_count ?? 0) > 0 ? <span className="inline-flex items-center gap-1 rounded-lg bg-violet/15 px-2 py-0.5 font-mono text-xs text-violet ring-1 ring-violet/30"><GitMerge className="size-3" />{p.duplicate_count}</span> : <span className="text-dim">—</span>}</td>
              <td className={clsx('px-4 whitespace-nowrap text-muted', py)} title={fmtDate(p.created_at)}>{timeAgo(p.created_at)}</td>
              <td className="px-2" onClick={(e) => e.stopPropagation()}><button onClick={() => toggleBookmark(p.reference_code)} aria-pressed={isBookmarked(p.reference_code)} aria-label={`Pin ${p.reference_code}`} className={isBookmarked(p.reference_code) ? 'text-gold' : 'text-dim hover:text-fg'}><Bookmark className={clsx('size-4', isBookmarked(p.reference_code) && 'fill-current')} /></button></td>
              <td className="pr-3 text-dim group-hover:text-fg"><ChevronRight className="size-4" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PetitionCards({ items }: { items: Petition[] }) {
  const navigate = useNavigate()
  return (
    <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => (
        <button key={p.reference_code} onClick={() => navigate(`/admin/petitions/${p.reference_code}`)} className="panel-solid group flex flex-col p-4 text-left transition-colors hover:border-cyan/35">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-muted">{p.reference_code}</span>
            <UrgencyBadge urgency={officialUrgency(p)} />
          </div>
          <p className="mt-2.5 line-clamp-2 font-medium">{p.summary}</p>
          <p className="mt-1 text-xs text-dim">{p.location_name} · {timeAgo(p.created_at)}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
            <DepartmentBadge department={officialDepartment(p)} muted />
            <div className="flex items-center gap-2">
              {(p.duplicate_count ?? 0) > 0 && <span className="inline-flex items-center gap-1 text-xs text-cyan"><GitMerge className="size-3" />{p.duplicate_count}</span>}
              <StatusBadge status={p.status} />
            </div>
          </div>
          {p.department_confidence != null && (
            <div className="mt-3 flex items-center gap-2 text-[11px] text-dim">
              <span className="h-1 flex-1 rounded-full bg-tint/5"><span className="block h-full rounded-full bg-cyan/70" style={{ width: pct(p.department_confidence) }} /></span>
              {pct(p.department_confidence)} confidence
            </div>
          )}
        </button>
      ))}
    </div>
  )
}
