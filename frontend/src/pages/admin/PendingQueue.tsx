import { ArrowDownWideNarrow, ClipboardList, Hammer, Hourglass, Inbox, Search, UserCheck, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { TriageCard } from '../../components/petitions/TriageCard'
import { DemoTag } from '../../components/ui/Badges'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { Tabs } from '../../components/ui/Tabs'
import { usePetitions } from '../../context/PetitionsContext'
import { useQuickActions } from '../../hooks/useQuickActions'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, STATUSES, type Status } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { STATUS_META, URGENCY_META } from '../../utils/meta'

type Tab = 'Reopened' | 'Submitted' | 'Under Review' | 'Assigned' | 'In Progress'

export default function PendingQueue() {
  const { petitions, loading, error, reload } = usePetitions()
  const actions = useQuickActions()
  const reopened = useMemo(() => petitions.filter((p) => (p.reopened_count ?? 0) > 0 && p.status !== 'Resolved' && p.status !== 'Closed'), [petitions])
  const [tab, setTab] = useState<Tab>(() => 'Submitted')
  useEffect(() => { if (reopened.length && tab === 'Submitted') setTab('Reopened') }, [reopened.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sort, setSort] = useState<'oldest' | 'urgent'>('urgent')
  const [dept, setDept] = useState('')
  const [q, setQ] = useState('')

  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s, petitions.filter((p) => p.status === s).length])) as Record<Status, number>, [petitions])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return petitions
      .filter((p) => (tab === 'Reopened' ? (p.reopened_count ?? 0) > 0 && p.status !== 'Resolved' && p.status !== 'Closed' : p.status === tab) && (!dept || officialDepartment(p) === dept) && (!s || [p.reference_code, p.summary, p.location_name ?? ''].some((v) => v.toLowerCase().includes(s))))
      .sort((a, b) => (b.reopened_count ?? 0) - (a.reopened_count ?? 0) || (sort === 'oldest' ? a.created_at.localeCompare(b.created_at) : URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank || a.created_at.localeCompare(b.created_at)))
  }, [petitions, tab, sort, dept, q])
  const total = petitions.length || 1

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Grievance operations queue" title="Pending petitions" description={<>Everything not yet resolved, by stage. Accept the AI suggestion, assign a team or move a petition forward. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>} />

      <section className="panel p-5" aria-label="Resolution status pipeline">
        <h2 className="mb-4 text-sm font-semibold">Resolution status pipeline</h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATUSES.map((s) => (
            <button key={s} onClick={() => ['Submitted', 'Under Review', 'Assigned', 'In Progress'].includes(s) && setTab(s as Tab)} className="text-left">
              <div className="flex justify-between text-xs"><span className="text-muted">{s}</span><span className="font-mono">{counts[s] ?? 0} <span className="text-dim">({Math.round(((counts[s] ?? 0) / total) * 100)}%)</span></span></div>
              <div className="mt-1.5 h-2 rounded-full bg-tint/10"><div className="h-full rounded-full" style={{ width: `${((counts[s] ?? 0) / total) * 100}%`, background: `linear-gradient(90deg, ${STATUS_META[s].color}, color-mix(in srgb, ${STATUS_META[s].color} 50%, var(--cp-accent)))` }} /></div>
            </button>
          ))}
        </div>
      </section>

      <Tabs label="Queue stages" value={tab} onChange={setTab} tabs={[
        ...(reopened.length ? [{ id: 'Reopened' as const, label: 'Reopened by citizen', icon: RotateCcw, count: reopened.length, tone: '#DC2626' }] : []),
        { id: 'Submitted', label: 'Awaiting triage', icon: Inbox, count: counts.Submitted, tone: '#92A4B8' },
        { id: 'Under Review', label: 'Under review', icon: ClipboardList, count: counts['Under Review'], tone: '#D08A2C' },
        { id: 'Assigned', label: 'Assigned', icon: UserCheck, count: counts.Assigned, tone: '#A78BFA' },
        { id: 'In Progress', label: 'In progress', icon: Hammer, count: counts['In Progress'], tone: '#FFC857' },
      ]} />

      <div className="panel flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" /><input value={q} onChange={(e) => setQ(e.target.value)} className="field h-9 py-0 pl-9" placeholder="Search reference, summary or area…" aria-label="Search queue" /></div>
        <select aria-label="Department" className="field h-9 py-0 md:w-48" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
        <span className="flex items-center gap-2 text-xs text-muted"><ArrowDownWideNarrow className="size-4" /><Segmented label="Sort" value={sort} onChange={setSort} options={[{ value: 'urgent', label: 'Most urgent' }, { value: 'oldest', label: 'Oldest first' }]} /></span>
      </div>

      {loading && !petitions.length ? (
        <div className="grid gap-3 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-[10px]" />)}</div>
      ) : list.length ? (
        <div className="grid gap-3 lg:grid-cols-2">{list.slice(0, 40).map((p, i) => <TriageCard key={p.reference_code} p={p} i={i} actions={actions} />)}</div>
      ) : <div className="panel"><EmptyState icon={<Hourglass className="size-5" />} title="This stage is empty" hint="No petitions match the current stage and filters." /></div>}
      {list.length > 40 && <p className="text-center text-xs text-dim">Showing 40 of {list.length}. Use search or department to narrow down.</p>}
    </div>
  )
}
