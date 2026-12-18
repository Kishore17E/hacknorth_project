import { Activity, AlarmClock, AlertOctagon, ArrowUpRight, CheckCircle2, Clock, Download, FileText, GitMerge, Map as MapIcon, RotateCw, Sparkles, Timer, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DepartmentBars, TrendArea, UrgencyDonut } from '../../components/charts/Charts'
import { PageHeader } from '../../components/layout/PageHeader'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { PetitionTable } from '../../components/petitions/PetitionTable'
import { RepeatReports } from '../../components/petitions/RepeatReports'
import { TriageCard } from '../../components/petitions/TriageCard'
import { useQuickActions } from '../../hooks/useQuickActions'
import { STATUS_META } from '../../utils/meta'
import { DemoTag } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { Segmented } from '../../components/ui/Segmented'
import { StatCard } from '../../components/ui/StatCard'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department } from '../../types/petition'
import { applyRange, byDepartment, byStatus, byUrgency, isOpen, officialDepartment, officialUrgency, overview, resolutionPerformance, timeSeries } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { slaInfo } from '../../utils/sla'
import { exportPetitionsCsv } from '../../utils/csv'
import { useToast } from '../../context/ToastContext'
import { DEPT_META, URGENCY_META } from '../../utils/meta'

type Range = 7 | 30 | 90 | 0

export default function Dashboard() {
  const { petitions, loading, error, reload, loadedAt, scopedDepartment } = usePetitions()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [range, setRange] = useState<Range>(settings.defaultRange)
  const [depts, setDepts] = useState<Department[]>(settings.myDepartments)

  const ps = useMemo(() => applyRange(petitions, { rangeDays: range || null, departments: depts }), [petitions, range, depts])
  const filters = new URLSearchParams({ days: String(range) })
  for (const d of scopedDepartment ? [scopedDepartment] : depts) filters.append('departments', d)
  const scopeVisible = !scopedDepartment || !depts.length || depts.includes(scopedDepartment)
  const o = useMemo(() => overview(ps), [ps])
  const urgent = useMemo(
    () => ps.filter((p) => isOpen(p) && ['Critical', 'High'].includes(officialUrgency(p))).sort((a, b) => (b.reopened_count ?? 0) - (a.reopened_count ?? 0) || URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank || slaInfo(a).remainingH - slaInfo(b).remainingH).slice(0, 7),
    [ps],
  )
  const attention = useMemo(() => {
    const open = ps.filter(isOpen)
    return {
      overdue: open.filter((p) => slaInfo(p).overdue),
      unassigned: open.filter((p) => !p.assignee && ['Critical', 'High'].includes(officialUrgency(p))),
      nearing: open.filter((p) => slaInfo(p).nearing),
    }
  }, [ps])
  const activity = useMemo(
    () => ps.flatMap((p) => (p.timeline ?? []).map((e) => ({ ...e, p }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
    [ps],
  )
  const perf = useMemo(() => resolutionPerformance(ps), [ps])
  const actions = useQuickActions()
  const statusCounts = useMemo(() => byStatus(ps), [ps])
  const deptRows = useMemo(() => byDepartment(ps), [ps])
  const days = range || 60
  const go = (q: string) => navigate(`/admin/petitions?${q}`)
  const [queueDept, setQueueDept] = useState<Department | null>(null)
  const toast = useToast()
  const toggleDept = (d: Department) => setDepts((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))
  const [view, setView] = useState('Overview')

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  const firstLoad = loading && !petitions.length

  const queueRows = queueDept ? ps.filter((p) => officialDepartment(p) === queueDept) : ps
  const submittedCount = ps.filter((p) => p.status === 'Submitted').length
  const assignedCount = ps.filter((p) => p.status === 'Assigned' || p.status === 'In Progress').length

  return (
    <div className="space-y-6">
      <PageHeader
        title={scopedDepartment ? `Triage overview · ${scopedDepartment}` : "Triage overview"}
        description={IS_MOCK && <DemoTag />}
        actions={
          <>
            <Segmented label="Date range" value={range} onChange={setRange} options={[{ value: 7, label: '7d' }, { value: 30, label: '30d' }, { value: 90, label: '90d' }, { value: 0, label: 'All' }]} />
            <button onClick={reload} className="btn btn-ghost btn-sm" disabled={loading}><RotateCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          </>
        }
      />


      <div className="desk-tabs">
        {['Overview', 'Workload', 'Performance'].map(name =>
          <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>
        )}
        {loadedAt && <span className="ml-auto text-[11px] text-dim">Data loaded {timeAgo(loadedAt.toISOString())}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="kicker mr-1">Departments</span>
        {DEPARTMENTS.map((d) => {
          const on = depts.includes(d)
          const m = DEPT_META[d]
          return (
            <button key={d} onClick={() => toggleDept(d)} aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${on ? 'border-transparent text-white' : 'border-line-2 text-muted hover:text-fg'}`}
              style={on ? { background: m.color } : undefined}>
              <m.icon className="size-3" />{d}
            </button>
          )
        })}
        {depts.length > 0 && <button onClick={() => setDepts([])} className="text-xs text-cyan hover:underline">Clear</button>}
      </div>

      {/* KPIs */}
      <div data-tour="kpis" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {firstLoad ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[112px] rounded-2xl" />) : (
          <>
            <StatCard i={0} label="Total petitions" value={o.total} icon={FileText} color="var(--cp-accent)" onClick={() => go('')} hint={IS_MOCK ? 'Synthetic demo dataset' : range ? `Last ${range} days` : 'All time'} />
            <StatCard i={1} label="New" value={submittedCount} icon={Sparkles} color="#D97706" onClick={() => go('status=Submitted')} hint="Awaiting initial review" />
            <StatCard i={2} label="Critical" value={o.critical} icon={AlertOctagon} color="#DC2626" onClick={() => go('urgency=Critical&status=open')} hint={`${o.high} high priority active`} />
            <StatCard i={3} label="Open" value={o.pending} icon={Clock} color="#CA8A04" onClick={() => go('status=open')} hint={`${assignedCount} assigned or in progress`} />
            <StatCard i={4} label="Resolved" value={o.resolved} icon={CheckCircle2} color="#16A34A" onClick={() => go('status=Resolved')} hint={o.total ? `${Math.round((o.resolved / o.total) * 100)}% completion` : undefined} />
            <StatCard i={5} label="Linked" value={o.duplicates} icon={GitMerge} color="#7C5CD6" onClick={() => go('duplicates=1')} hint="Flagged for clerk review" />
          </>
        )}
      </div>


      <div className="desk-view space-y-5" key={view}>
      {view === 'Overview' && <>
      {/* urgent triage queue + department workload */}
      <div data-tour="urgent" className="grid gap-6 xl:grid-cols-2">
        <Panel title="Urgent queue" icon={<AlertOctagon className="size-4 text-crit" />} bodyClass="divide-y divide-line"
          actions={<Link to="/admin/emergency" className="btn btn-quiet btn-sm">View critical <ArrowUpRight className="size-3.5" /></Link>}>
          {firstLoad ? <Skeleton className="h-36" /> : urgent.length ? urgent.slice(0, 5).map(p =>
            <details key={p.reference_code} className="desk-row">
              <summary>
                <span className={`float-right ml-2 text-xs font-semibold ${officialUrgency(p) === 'Critical' ? 'text-crit' : 'text-high'}`}>{officialUrgency(p)}</span>
                <strong>{p.reference_code}</strong> · {officialDepartment(p) ?? 'Awaiting routing'}{p.location_name && ' · ' + p.location_name.split(',')[0]}
                <span className="mt-1 block truncate text-muted" dir="auto">{p.summary}</span>
              </summary>
              <TriageCard p={p} actions={actions} compact />
            </details>
          ) : <p className="p-6 text-center text-sm text-muted">No open critical or high-urgency petitions.</p>}
        </Panel>
      {!IS_MOCK && !firstLoad && scopeVisible && (
        <RepeatReports key={filters.toString() + ':' + loadedAt?.getTime()} query={filters.toString()} />
      )}
      </div>
      {/* volume */}
      <Panel title="Petition Volume Over Time" subtitle={`Submitted vs resolved, ${range ? `last ${range} days` : 'last 60 days'}`}>
        {firstLoad ? <Skeleton className="h-[280px]" /> : <TrendArea data={timeSeries(ps, days, days > 45 ? 'week' : 'day')} />}
      </Panel>

      </>}
      {view === 'Workload' && <>
      {/* needs attention */}
      {!firstLoad && (attention.overdue.length + attention.unassigned.length + attention.nearing.length > 0) && (
        <section className="grid gap-3 md:grid-cols-3" aria-label="Needs attention">
          {[
            { icon: AlarmClock, n: attention.overdue.length, t: 'past the demo SLA', cta: 'Review overdue', q: 'status=open&sort=urgency', tone: 'text-crit bg-crit/10 border-crit/30' },
            { icon: UserPlus, n: attention.unassigned.length, t: 'unassigned high-priority', cta: 'Assign now', q: 'status=open&urgency=Critical', tone: 'text-high bg-high/10 border-high/30' },
            { icon: Timer, n: attention.nearing.length, t: 'nearing SLA breach', cta: 'Review now', q: 'status=open&sort=urgency', tone: 'text-med bg-med/10 border-med/30' },
          ].map((c) => (
            <div key={c.t} className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${c.tone}`}>
              <c.icon className="size-5 shrink-0" />
              <p className="min-w-0 flex-1 text-sm text-fg"><span className="font-display text-lg font-bold tabular-nums">{c.n}</span> {c.t}</p>
              <button onClick={() => go(c.q)} disabled={!c.n} className="btn btn-ghost btn-sm">{c.cta}</button>
            </div>
          ))}
        </section>
      )}

      {/* pipeline + activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Resolution Pipeline" subtitle="Where petitions are in the lifecycle">
          <ul className="space-y-3.5">
            {statusCounts.map((s) => (
              <li key={s.status}>
                <button onClick={() => go(`status=${encodeURIComponent(s.status)}`)} className="w-full text-left">
                  <div className="flex justify-between text-sm"><span className="text-muted">{s.status}</span><span className="font-mono text-xs">{s.count} <span className="text-dim">({o.total ? Math.round((s.count / o.total) * 100) : 0}%)</span></span></div>
                  <div className="mt-1.5 h-2 rounded-full bg-tint/10"><div className="h-full rounded-full" style={{ width: `${o.total ? (s.count / o.total) * 100 : 0}%`, background: STATUS_META[s.status].color }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Latest Triage Activity" icon={<Activity className="size-4 text-cyan" />} bodyClass="max-h-[300px] space-y-2 overflow-auto p-4">
          {activity.slice(0, 8).map((a, i) => (
            <Link key={i} to={`/admin/petitions/${a.p.reference_code}`} className="flex items-start gap-3 rounded-xl border border-line bg-bg-2/50 px-3 py-2.5 text-sm transition hover:border-cyan/40">
              <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: STATUS_META[a.status].color }} />
              <span className="min-w-0 flex-1">
                <span className="block">{a.status === 'Submitted' ? `New ${officialDepartment(a.p) ?? ''} petition in ${a.p.location_name?.split(',')[0]}` : a.status === 'Assigned' ? `${a.p.reference_code} assigned${a.p.assignee ? ` to ${a.p.assignee}` : ''}` : `${a.p.reference_code} moved to ${a.status}`}{(a.p.duplicate_count ?? 0) > 1 && a.status === 'Submitted' ? ` · ${a.p.duplicate_count} similar linked` : ''}</span>
                <span className="mt-0.5 block text-[11px] text-dim">{timeAgo(a.at)}</span>
              </span>
            </Link>
          ))}
        </Panel>
      </div>
      {/* operations queue */}
      <Panel title="Grievance Operations Queue" subtitle="Most recent petitions. Open a row for full petition details." bodyClass="p-0"
        actions={<>
          <button onClick={() => { exportPetitionsCsv(queueRows); toast('success', `Downloaded ${queueRows.length} petitions`, 'CSV excludes addresses and evidence.') }} className="btn btn-ghost btn-sm"><Download className="size-3.5" /> Download CSV</button>
          <Link to="/admin/petitions" className="btn btn-quiet btn-sm">Petition management <ArrowUpRight className="size-3.5" /></Link>
        </>}>
        <div className="flex flex-wrap gap-1.5 border-b border-line px-5 py-3">
          {([null, ...DEPARTMENTS] as (Department | null)[]).map((d) => (
            <button key={d ?? 'all'} onClick={() => setQueueDept(d)} aria-pressed={queueDept === d} className={`rounded-lg px-3 py-1 text-xs font-medium transition ${queueDept === d ? 'bg-cyan text-on-accent' : 'border border-line text-muted hover:text-fg'}`}>{d ?? 'All'}</button>
          ))}
        </div>
        {firstLoad ? <div className="space-y-2 p-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}</div> : <PetitionTable items={queueRows.slice(0, 10)} compact={settings.density === 'compact'} />}
      </Panel>

      </>}
      {view === 'Performance' && <>
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Department Workload vs Resolved" subtitle="Distribution across the 6 municipal departments">
            {firstLoad ? <Skeleton className="h-[280px]" /> : <DepartmentBars grouped data={deptRows} onSelect={(d) => go(`department=${d}`)} height={280} />}
          </Panel>
          <Panel title="Urgency breakdown" subtitle="Click a level to filter petitions">
            {firstLoad ? <Skeleton className="h-[200px]" /> : <UrgencyDonut data={byUrgency(ps)} onSelect={(u) => go(`urgency=${u}`)} height={180} />}
          </Panel>
        </div>
      {/* geography + performance */}
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Panel title="Geographic overview" icon={<MapIcon className="size-4 text-cyan" />} subtitle="Open petitions on the city map" className="flex flex-col" bodyClass="relative flex-1 min-h-[340px] p-0"
          actions={<Link to="/admin/map" className="btn btn-quiet btn-sm">Hotspot map <ArrowUpRight className="size-3.5" /></Link>}>
          <div className="absolute inset-0">
            <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={ps.filter(isOpen)} /></BaseMap>
          </div>
        </Panel>
        <Panel title="Department performance" subtitle="Computed from petitions in the selected range" bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead><tr className="border-b border-line text-left text-[11px] tracking-wider text-dim uppercase"><th className="px-5 py-3 font-medium">Department</th><th className="px-3 py-3 font-medium">Total</th><th className="px-3 py-3 font-medium">Open</th><th className="px-3 py-3 font-medium">Resolved</th><th className="px-5 py-3 font-medium">Avg. days</th></tr></thead>
              <tbody className="divide-y divide-line">
                {perf.map((r) => {
                  const m = DEPT_META[r.department]
                  return (
                    <tr key={r.department} className="cursor-pointer hover:bg-tint/[0.03]" onClick={() => go(`department=${r.department}`)}>
                      <td className="px-5 py-3"><span className="flex items-center gap-2"><m.icon className="size-4" style={{ color: m.color }} />{r.department}</span></td>
                      <td className="px-3 py-3 tabular-nums">{r.total}</td>
                      <td className="px-3 py-3 tabular-nums">{r.total - r.resolved}</td>
                      <td className="px-3 py-3"><span className="flex items-center gap-2"><span className="h-1.5 w-16 rounded-full bg-tint/10"><span className="block h-full rounded-full" style={{ width: `${r.rate}%`, background: m.color }} /></span><span className="tabular-nums">{r.rate}%</span></span></td>
                      <td className="px-5 py-3 text-muted tabular-nums">{r.avgDays == null ? '—' : r.avgDays}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      </>}
      </div>
    </div>
  )
}
