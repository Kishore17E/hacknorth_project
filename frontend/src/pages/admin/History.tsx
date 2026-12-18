import clsx from 'clsx'
import { Archive, ArrowUpRight, CheckCircle2, ChevronDown, Download, ImageIcon, Lock, MapPin, Search, Timer, Trophy, UserCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TrendArea } from '../../components/charts/Charts'
import { PageHeader } from '../../components/layout/PageHeader'
import { StatusTimeline } from '../../components/petitions/StatusTimeline'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { Tabs } from '../../components/ui/Tabs'
import { usePetitions } from '../../context/PetitionsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department, type Petition } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency, resolutionPerformance, timeSeries } from '../../utils/analytics'
import { exportPetitionsCsv } from '../../utils/csv'
import { fmtDate, fmtDateTime } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

type Tab = 'all' | 'Resolved' | 'Closed'
const days = (p: Petition) => (p.resolved_at ? (new Date(p.resolved_at).getTime() - new Date(p.created_at).getTime()) / 86_400_000 : null)

function Row({ p, maxDays }: { p: Petition; maxDays: number }) {
  const [open, setOpen] = useState(false)
  const d = days(p)
  return (
    <li className="border-b border-line last:border-0">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full flex-col gap-3 px-5 py-4 text-left hover:bg-tint/[0.03] lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs text-cyan">{p.reference_code}</span><DepartmentBadge department={officialDepartment(p)} /><UrgencyBadge urgency={officialUrgency(p)} /><StatusBadge status={p.status} /></div>
          <p className="mt-1.5 truncate font-medium" dir="auto">{p.summary}</p>
          <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-dim"><span className="inline-flex items-center gap-1"><MapPin className="size-3" />{p.location_name?.split(',')[0]}</span><span>Filed {fmtDate(p.created_at)}</span>{p.assignee && <span className="inline-flex items-center gap-1"><UserCheck className="size-3" />{p.assignee}</span>}{(p.evidence?.length ?? 0) > 0 && <span className="inline-flex items-center gap-1"><ImageIcon className="size-3" />{p.evidence!.length}</span>}</p>
        </div>
        <div className="w-full shrink-0 lg:w-56">
          <div className="flex justify-between text-xs"><span className="text-muted">Time to resolve</span><span className="font-mono font-medium">{d == null ? '—' : `${d.toFixed(1)} d`}</span></div>
          <div className="mt-1.5 h-2 rounded-full bg-tint/10"><div className="h-full rounded-full" style={{ width: `${d == null ? 0 : Math.min(100, (d / maxDays) * 100)}%`, background: d != null && d <= 3 ? 'var(--cp-ok)' : d != null && d <= 7 ? 'var(--cp-med)' : 'var(--cp-high)' }} /></div>
        </div>
        <ChevronDown className={clsx('hidden size-4 shrink-0 text-dim transition-transform lg:block', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid gap-6 bg-bg-2/40 px-5 pt-2 pb-5 md:grid-cols-[1fr_1.2fr]">
          <StatusTimeline p={p} />
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-ok/30 bg-ok/[0.07] p-3"><p className="kicker text-ok">Resolution</p><p className="mt-1">{p.resolution_note ?? '—'}</p><p className="mt-1 text-xs text-dim">{fmtDateTime(p.resolved_at)}</p></div>
            <p className="rounded-lg border border-line bg-card p-3 text-muted" dir="auto">{p.translated_text ?? p.text}</p>
            {(p.notes?.length ?? 0) > 0 && <ul className="space-y-1.5">{p.notes!.map((n, i) => <li key={i} className="rounded-lg bg-card p-2 text-xs"><span className="text-muted">{n.author}:</span> {n.text}</li>)}</ul>}
            <Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-ghost btn-sm">Open full record <ArrowUpRight className="size-3.5" /></Link>
          </div>
        </div>
      )}
    </li>
  )
}

export default function History() {
  const { petitions, loading, error, reload } = usePetitions()
  const [tab, setTab] = useState<Tab>('all')
  const [dept, setDept] = useState<Department | ''>('')
  const [q, setQ] = useState('')
  const done = useMemo(() => petitions.filter((p) => !isOpen(p)), [petitions])
  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return done.filter((p) => (tab === 'all' || p.status === tab) && (!dept || officialDepartment(p) === dept) && (!s || [p.reference_code, p.summary, p.location_name ?? '', p.assignee ?? ''].some((v) => v.toLowerCase().includes(s))))
      .sort((a, b) => (b.resolved_at ?? '').localeCompare(a.resolved_at ?? ''))
  }, [done, tab, dept, q])
  const ds = done.map(days).filter((x): x is number => x != null)
  const avg = ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : 0
  const perf = resolutionPerformance(petitions).filter((r) => r.avgDays != null).sort((a, b) => a.avgDays! - b.avgDays!)
  const maxDays = Math.max(7, ...ds)

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Previous petitions" title="Resolution history" description={<>Resolved and closed petitions with their full lifecycle, resolution notes and time to resolve. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>}
        actions={<button onClick={() => exportPetitionsCsv(list, 'civicpulse-history')} disabled={!list.length} className="btn btn-ghost btn-sm"><Download className="size-3.5" /> Export CSV</button>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {loading && !petitions.length ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28 rounded-[10px]" />) : (
          <>
            <StatCard label="Resolved / closed" value={done.length} icon={CheckCircle2} color="#3DDC97" hint={`${Math.round((done.length / (petitions.length || 1)) * 100)}% of all petitions`} />
            <StatCard label="Avg. days to resolve" value={Math.round(avg * 10) / 10} icon={Timer} color="#D08A2C" hint="Submission → resolution" />
            <StatCard label="Closed (confirmed)" value={done.filter((p) => p.status === 'Closed').length} icon={Lock} color="#A78BFA" hint="Petitioner confirmed the fix" />
            <StatCard label={`Fastest: ${perf[0]?.department ?? '—'}`} value={perf[0]?.avgDays ?? 0} icon={Trophy} color="#FFC857" hint="Average days to resolve" />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Resolutions over time" subtitle="Last 90 days, weekly"><TrendArea data={timeSeries(petitions, 90, 'week')} height={220} /></Panel>
        <Panel title="Average days to resolve, by department">
          <ul className="space-y-2.5">
            {perf.map((r) => { const M = DEPT_META[r.department]; return (
              <li key={r.department} className="flex items-center gap-3 text-sm">
                <span className="flex w-28 items-center gap-2"><M.icon className="size-4" style={{ color: M.color }} />{r.department}</span>
                <span className="h-2.5 flex-1 rounded-full bg-tint/10"><span className="block h-full rounded-full" style={{ width: `${(r.avgDays! / (perf[perf.length - 1]?.avgDays || 1)) * 100}%`, background: M.color }} /></span>
                <span className="w-14 text-right font-mono text-xs">{r.avgDays} d</span>
              </li>
            ) })}
          </ul>
        </Panel>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Tabs label="History filter" value={tab} onChange={setTab} tabs={[
          { id: 'all', label: 'All previous', icon: Archive, count: done.length },
          { id: 'Resolved', label: 'Resolved', icon: CheckCircle2, count: done.filter((p) => p.status === 'Resolved').length, tone: 'var(--cp-ok)' },
          { id: 'Closed', label: 'Closed', icon: Lock, count: done.filter((p) => p.status === 'Closed').length },
        ]} />
        <div className="flex flex-1 gap-2 lg:justify-end">
          <div className="relative flex-1 lg:max-w-xs"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" /><input value={q} onChange={(e) => setQ(e.target.value)} className="field h-9 py-0 pl-9" placeholder="Search history…" aria-label="Search history" /></div>
          <select aria-label="Department" className="field h-9 w-auto py-0 pr-8" value={dept} onChange={(e) => setDept(e.target.value as Department | '')}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
        </div>
      </div>

      <section className="panel overflow-hidden">
        {loading && !petitions.length ? <div className="space-y-2 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div> : list.length ? (
          <ul>{list.slice(0, 50).map((p) => <Row key={p.reference_code} p={p} maxDays={maxDays} />)}</ul>
        ) : <EmptyState icon={<Archive className="size-5" />} title="No previous petitions match" />}
        {list.length > 50 && <p className="border-t border-line p-3 text-center text-xs text-dim">Showing the 50 most recent of {list.length}.</p>}
      </section>
    </div>
  )
}
