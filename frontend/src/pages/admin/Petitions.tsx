import clsx from 'clsx'
import { AlertOctagon, CheckCircle2, Hourglass, Inbox, Bookmark, BookmarkPlus, ChevronLeft, ChevronRight, Download, Filter, GitMerge, LayoutGrid, List, Plus, RotateCw, Search, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { PetitionCards, PetitionTable, type Sort, type SortKey } from '../../components/petitions/PetitionTable'
import { DemoTag } from '../../components/ui/Badges'
import { Segmented } from '../../components/ui/Segmented'
import { Tabs } from '../../components/ui/Tabs'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useConfirm } from '../../context/ConfirmContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { petitionService } from '../../services/petitionService'
import { exportPetitionsCsv } from '../../utils/csv'
import { DEMO_LOCATIONS } from '../../data/locations'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, STATUSES, URGENCIES, type Petition, type Status } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { STATUS_META, URGENCY_META } from '../../utils/meta'

const PAGE_SIZE = { table: 15, cards: 12 }

function compare(a: Petition, b: Petition, key: SortKey) {
  switch (key) {
    case 'urgency': return URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank
    case 'department': return (officialDepartment(a) ?? 'zz').localeCompare(officialDepartment(b) ?? 'zz')
    case 'status': return STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status)
    case 'confidence': return (a.department_confidence ?? -1) - (b.department_confidence ?? -1)
    default: return a.created_at.localeCompare(b.created_at)
  }
}

export default function Petitions() {
  const { petitions, loading, error, reload, upsert, allPetitions } = usePetitions()
  const { settings } = useSettings()
  const { bookmarks, savedViews, saveView, deleteView } = useWorkspace()
  const toast = useToast()
  const confirm = useConfirm()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [bulkStatus, setBulkStatus] = useState<Status | ''>('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const [viewName, setViewName] = useState<string | null>(null)
  const onSelect = (refs: string[], on: boolean) => setSelected((s) => { const n = new Set(s); refs.forEach((r) => (on ? n.add(r) : n.delete(r))); return n })
  const [params, setParams] = useSearchParams()
  const get = (k: string) => params.get(k) ?? ''
  const set = (patch: Record<string, string | null>, keepPage = false) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (!keepPage) next.delete('page')
    setParams(next, { replace: true })
  }

  const view = (get('view') || 'table') as 'table' | 'cards'
  const sort: Sort = { key: (get('sort') || 'created_at') as SortKey, dir: (get('dir') || (get('sort') === 'urgency' ? 'asc' : 'desc')) as 'asc' | 'desc' }
  const page = Math.max(1, Number(get('page')) || 1)

  const filtered = useMemo(() => {
    const q = get('search').trim().toLowerCase()
    const from = get('from') ? new Date(get('from')).getTime() : null
    const to = get('to') ? new Date(get('to')).getTime() + 86_400_000 : null
    const st = get('status')
    const list = petitions.filter((p) => {
      const t = new Date(p.created_at).getTime()
      return (
        (!get('department') || officialDepartment(p) === get('department')) &&
        (!get('urgency') || officialUrgency(p) === get('urgency')) &&
        (!st || (st === 'open' ? isOpen(p) : p.status === st)) &&
        (!get('duplicates') || (p.duplicate_count ?? 0) > 0) &&
        (!get('mine') || (officialDepartment(p) && settings.myDepartments.includes(officialDepartment(p)!))) &&
        (!get('area') || (p.location_name ?? '').startsWith(get('area'))) &&
        (!get('category') || p.category === get('category')) &&
        (!get('bookmarked') || bookmarks.includes(p.reference_code)) &&
        (from == null || t >= from) && (to == null || t < to) &&
        (!q || [p.reference_code, p.summary, p.text, p.title ?? '', p.location_name ?? '', officialDepartment(p) ?? ''].some((v) => v.toLowerCase().includes(q)))
      )
    })
    return list.sort((a, b) => compare(a, b, sort.key) * (sort.dir === 'asc' ? 1 : -1))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petitions, params, settings.myDepartments, bookmarks])
  const categories = useMemo(() => [...new Set(petitions.map((p) => p.category).filter((c): c is string => !!c))].sort(), [petitions])

  const size = PAGE_SIZE[view]
  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const current = Math.min(page, pages)
  const rows = filtered.slice((current - 1) * size, current * size)
  useEffect(() => {
    if (page > pages) set({ page: String(pages) }, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages])

  const onSort = (k: SortKey) => set({ sort: k, dir: sort.key === k ? (sort.dir === 'asc' ? 'desc' : 'asc') : k === 'urgency' ? 'asc' : 'desc' })
  const activeFilters = ['search', 'department', 'urgency', 'status', 'from', 'to', 'duplicates', 'mine', 'area', 'category', 'bookmarked'].filter((k) => get(k))
  type Quick = 'all' | 'critical' | 'pending' | 'dups' | 'resolved' | 'bookmarked'
  const quickTab: Quick = get('bookmarked') ? 'bookmarked' : get('duplicates') ? 'dups' : get('urgency') === 'Critical' && !get('status') ? 'critical' : get('status') === 'open' && !get('urgency') ? 'pending' : get('status') === 'Resolved' ? 'resolved' : activeFilters.length ? ('custom' as Quick) : 'all'
  const applyQuick = (q: Quick) => {
    const keep = new URLSearchParams(view !== 'table' ? { view } : {})
    if (q === 'critical') keep.set('urgency', 'Critical')
    if (q === 'pending') keep.set('status', 'open')
    if (q === 'dups') keep.set('duplicates', '1')
    if (q === 'resolved') keep.set('status', 'Resolved')
    if (q === 'bookmarked') keep.set('bookmarked', '1')
    setParams(keep, { replace: true })
  }
  const currentQuery = (() => { const q = new URLSearchParams(params); q.delete('page'); return q.toString() })()

  async function applyBulk() {
    if (!bulkStatus || !selected.size) return
    const ok = await confirm({ title: `Update ${selected.size} petition(s)?`, body: `Status will be set to “${bulkStatus}” for every selected petition. This is recorded as your decision.`, confirmLabel: 'Update status' })
    if (!ok) return
    setBulkBusy(true)
    let done = 0
    for (const ref of selected) {
      const p = petitions.find((x) => x.reference_code === ref)
      if (!p || p.status === bulkStatus) continue
      try { const r = await petitionService.review(p, { status: bulkStatus, note: 'Bulk status update' }, settings.name, allPetitions); upsert(r.petition); r.related?.forEach(upsert); done++ } catch { /* reported below */ }
    }
    setBulkBusy(false)
    toast(done ? 'success' : 'warn', `${done} petition(s) updated`, done < selected.size ? 'Some were skipped (already in that status or failed).' : undefined)
    setSelected(new Set())
    setBulkStatus('')
  }

  return (
    <div>
      <PageHeader eyebrow="Grievance Operations Queue" title={`Grievance Operations Queue: Petition Management (${petitions.length})`}
        description={<>Search, filter and open any petition to review the AI analysis. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>}
        actions={
          <>
            <button onClick={reload} className="btn btn-ghost btn-sm" disabled={loading}><RotateCw className={clsx('size-3.5', loading && 'animate-spin')} /> Refresh</button>
            <Link to="/submit" className="btn btn-primary btn-sm"><Plus className="size-3.5" /> New petition</Link>
          </>
        } />

      <div className="mb-4">
        <Tabs label="Quick views" value={quickTab} onChange={applyQuick} tabs={[
          { id: 'all', label: 'All petitions', icon: Inbox, count: petitions.length },
          { id: 'critical', label: 'Critical urgency', icon: AlertOctagon, count: petitions.filter((p) => officialUrgency(p) === 'Critical').length, tone: 'var(--cp-crit)' },
          { id: 'pending', label: 'Pending', icon: Hourglass, count: petitions.filter(isOpen).length, tone: 'var(--cp-med)' },
          { id: 'dups', label: 'With duplicate matches', icon: GitMerge, count: petitions.filter((p) => (p.duplicate_count ?? 0) > 0).length, tone: 'var(--cp-violet)' },
          { id: 'resolved', label: 'Resolved', icon: CheckCircle2, count: petitions.filter((p) => p.status === 'Resolved').length, tone: 'var(--cp-ok)' },
          { id: 'bookmarked', label: 'Bookmarked', icon: Bookmark, count: bookmarks.length, tone: 'var(--cp-gold)' },
        ]} />
      </div>
      <div className="panel overflow-hidden">
        {/* filter bar */}
        <div className="space-y-3 border-b border-line p-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
              <input value={get('search')} onChange={(e) => set({ search: e.target.value })} className="field pl-9" placeholder="Search by reference ID, text or place…" aria-label="Search" />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex">
              <select aria-label="Department" className="field lg:w-40" value={get('department')} onChange={(e) => set({ department: e.target.value })}>
                <option value="">All departments</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
              <select aria-label="Urgency" className="field lg:w-36" value={get('urgency')} onChange={(e) => set({ urgency: e.target.value })}>
                <option value="">All urgency</option>
                {URGENCIES.map((u) => <option key={u}>{u}</option>)}
              </select>
              <select aria-label="Status" className="field lg:w-40" value={get('status')} onChange={(e) => set({ status: e.target.value })}>
                <option value="">All statuses</option>
                <option value="open">Open (not resolved)</option>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label="Area" className="field h-8 w-auto py-0 pr-8 text-xs" value={get('area')} onChange={(e) => set({ area: e.target.value })}>
              <option value="">All areas</option>{DEMO_LOCATIONS.map((l) => <option key={l.name} value={l.name.split(',')[0]}>{l.name.split(',')[0]}</option>)}
            </select>
            {categories.length > 0 && (
              <select aria-label="Complaint type" className="field h-8 w-auto py-0 pr-8 text-xs" value={get('category')} onChange={(e) => set({ category: e.target.value })}>
                <option value="">All complaint types</option>{categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            )}
            <label className="flex items-center gap-2 text-xs text-muted">From <input type="date" className="field h-8 w-auto py-0 text-xs" value={get('from')} onChange={(e) => set({ from: e.target.value })} /></label>
            <label className="flex items-center gap-2 text-xs text-muted">To <input type="date" className="field h-8 w-auto py-0 text-xs" value={get('to')} onChange={(e) => set({ to: e.target.value })} /></label>
            <button onClick={() => set({ duplicates: get('duplicates') ? null : '1' })} aria-pressed={!!get('duplicates')} className={clsx('btn btn-sm', get('duplicates') ? 'border border-cyan/50 bg-cyan/10 text-fg' : 'btn-ghost')}><GitMerge className="size-3.5" /> Has similar</button>
            <button onClick={() => set({ bookmarked: get('bookmarked') ? null : '1' })} aria-pressed={!!get('bookmarked')} className={clsx('btn btn-sm', get('bookmarked') ? 'border border-cyan/50 bg-cyan/10 text-fg' : 'btn-ghost')}><Bookmark className="size-3.5" /> Bookmarked ({bookmarks.length})</button>
            {settings.myDepartments.length > 0 && (
              <button onClick={() => set({ mine: get('mine') ? null : '1' })} aria-pressed={!!get('mine')} className={clsx('btn btn-sm', get('mine') ? 'border border-cyan/50 bg-cyan/10 text-fg' : 'btn-ghost')}><Filter className="size-3.5" /> My departments</button>
            )}
            {activeFilters.length > 0 && <button onClick={() => setParams(new URLSearchParams(view !== 'table' ? { view } : {}), { replace: true })} className="btn btn-quiet btn-sm"><X className="size-3.5" /> Clear filters</button>}
            <div className="ml-auto flex items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted">Sort
                <select className="field h-8 w-auto py-0 pr-8 text-xs" value={`${sort.key}:${sort.dir}`} onChange={(e) => { const [k, d] = e.target.value.split(':'); set({ sort: k, dir: d }) }}>
                  <option value="created_at:desc">Newest first</option>
                  <option value="created_at:asc">Oldest first</option>
                  <option value="urgency:asc">Most urgent first</option>
                  <option value="confidence:desc">Highest confidence</option>
                  <option value="status:asc">Status</option>
                  <option value="department:asc">Department, A to Z</option>
                </select>
              </label>
              <Segmented label="View" value={view} onChange={(v) => set({ view: v === 'table' ? null : v })} options={[{ value: 'table', label: 'Table' }, { value: 'cards', label: 'Cards' }]} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <span className="field-label">Saved views</span>
            {savedViews.map((v) => (
              <span key={v.id} className="inline-flex items-center overflow-hidden rounded-full border border-line-2 text-xs">
                <button onClick={() => setParams(new URLSearchParams(v.query), { replace: true })} className={clsx('px-3 py-1 hover:bg-tint/5', currentQuery === v.query && 'bg-cyan/10 text-fg')}>{v.name}</button>
                <button onClick={() => deleteView(v.id)} className="border-l border-line-2 px-1.5 py-1 text-dim hover:text-crit" aria-label={`Delete view ${v.name}`}><Trash2 className="size-3" /></button>
              </span>
            ))}
            {activeFilters.length > 0 && (viewName == null ? (
              <button onClick={() => setViewName(activeFilters.map((k) => get(k)).join(', ').slice(0, 40))} className="btn btn-quiet btn-sm"><BookmarkPlus className="size-3.5" /> Save current filters</button>
            ) : (
              <form onSubmit={(e) => { e.preventDefault(); if (viewName.trim()) { saveView(viewName.trim(), currentQuery); toast('success', 'View saved', viewName.trim()) } setViewName(null) }} className="flex items-center gap-1.5">
                <input autoFocus aria-label="View name" className="field h-8 w-48 py-0 text-xs" value={viewName} onChange={(e) => setViewName(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setViewName(null)} />
                <button className="btn btn-primary btn-sm">Save</button>
                <button type="button" onClick={() => setViewName(null)} className="btn btn-quiet btn-sm">Cancel</button>
              </form>
            ))}
            {!savedViews.length && !activeFilters.length && <span className="text-xs text-dim">Apply filters, then save them as a view.</span>}
            <button onClick={() => { exportPetitionsCsv(filtered); toast('success', `Exported ${filtered.length} petitions`, 'CSV excludes addresses and evidence.') }} disabled={!filtered.length} className="btn btn-ghost btn-sm ml-auto"><Download className="size-3.5" /> Download CSV ({filtered.length})</button>
          </div>
          {get('status') && get('status') !== 'open' && (
            <p className="text-xs text-dim">Showing status <span style={{ color: STATUS_META[get('status') as keyof typeof STATUS_META]?.color }}>{get('status')}</span></p>
          )}
        </div>

        {loading && !petitions.length ? (
          <div className="space-y-2 p-5">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : error && !petitions.length ? (
          <ErrorState message={error} onRetry={reload} />
        ) : !petitions.length ? (
          <EmptyState title="No petitions yet" hint="Petitions submitted by citizens appear here." action={<Link to="/submit" className="btn btn-primary btn-sm mt-2">Submit the first one</Link>} />
        ) : !filtered.length ? (
          <EmptyState title="No petitions match these filters" action={<button onClick={() => setParams(new URLSearchParams(), { replace: true })} className="btn btn-ghost btn-sm mt-2">Clear filters</button>} />
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-2.5 text-xs text-muted">
              <span>Showing <span className="text-fg">{(current - 1) * size + 1} to {Math.min(current * size, filtered.length)}</span> of {filtered.length}{filtered.length !== petitions.length && ` (filtered from ${petitions.length})`}</span>
              <span className="hidden items-center gap-1 sm:flex">{view === 'table' ? <List className="size-3.5" /> : <LayoutGrid className="size-3.5" />}{view === 'table' ? 'Table view' : 'Card view'}</span>
            </div>
            {selected.size > 0 && (
              <div className="flex flex-wrap items-center gap-3 border-y border-cyan/30 bg-cyan/[0.06] px-4 py-2.5 text-sm" role="region" aria-label="Bulk actions">
                <span className="font-medium">{selected.size} selected</span>
                <select aria-label="Bulk status" className="field h-8 w-auto py-0 pr-8 text-xs" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value as Status)}>
                  <option value="">Set status…</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button onClick={applyBulk} disabled={!bulkStatus || bulkBusy} className="btn btn-primary btn-sm">{bulkBusy ? 'Updating…' : 'Apply'}</button>
                <button onClick={() => exportPetitionsCsv(petitions.filter((p) => selected.has(p.reference_code)), 'civicpulse-selected')} className="btn btn-ghost btn-sm"><Download className="size-3.5" /> Export selected</button>
                <button onClick={() => setSelected(new Set())} className="btn btn-quiet btn-sm ml-auto"><X className="size-3.5" /> Clear selection</button>
              </div>
            )}
            {view === 'table' ? <PetitionTable items={rows} sort={sort} onSort={onSort} compact={settings.density === 'compact'} selected={selected} onSelect={onSelect} /> : <PetitionCards items={rows} />}
            <div className="flex items-center justify-between border-t border-line px-4 py-3">
              <button className="btn btn-ghost btn-sm" disabled={current <= 1} onClick={() => set({ page: String(current - 1) }, true)}><ChevronLeft className="size-3.5" /> Previous</button>
              <div className="flex items-center gap-1">
                {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - current) <= 1).map((n, i, arr) => (
                  <span key={n} className="flex items-center gap-1">
                    {i > 0 && n - arr[i - 1] > 1 && <span className="px-1 text-dim">…</span>}
                    <button onClick={() => set({ page: String(n) }, true)} aria-current={n === current ? 'page' : undefined}
                      className={clsx('grid size-8 place-items-center rounded-lg text-xs', n === current ? 'bg-cyan/15 font-semibold text-fg' : 'text-muted hover:bg-tint/5')}>{n}</button>
                  </span>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm" disabled={current >= pages} onClick={() => set({ page: String(current + 1) }, true)}>Next <ChevronRight className="size-3.5" /></button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
