import { Activity, AlertOctagon, ArrowUpRight, CheckCircle2, Clock, FileText, GitMerge, Map as MapIcon, RotateCw, Siren, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DepartmentBars, StatusBars, TrendArea, UrgencyDonut, WorkloadStacked } from '../../components/charts/Charts'
import { PageHeader } from '../../components/layout/PageHeader'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { PetitionTable } from '../../components/petitions/PetitionTable'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { Segmented } from '../../components/ui/Segmented'
import { StatCard } from '../../components/ui/StatCard'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department } from '../../types/petition'
import { applyRange, byDepartment, byStatus, byUrgency, isOpen, officialDepartment, officialUrgency, overview, resolutionPerformance, timeSeries, workload } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEPT_META, URGENCY_META } from '../../utils/meta'

type Range = 7 | 30 | 90 | 0

export default function Dashboard() {
  const { petitions, loading, error, reload, loadedAt } = usePetitions()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [range, setRange] = useState<Range>(settings.defaultRange)
  const [depts, setDepts] = useState<Department[]>(settings.myDepartments)

  const ps = useMemo(() => applyRange(petitions, { rangeDays: range || null, departments: depts }), [petitions, range, depts])
  const o = useMemo(() => overview(ps), [ps])
  const urgent = useMemo(
    () => ps.filter((p) => isOpen(p) && ['Critical', 'High'].includes(officialUrgency(p))).sort((a, b) => URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank || b.created_at.localeCompare(a.created_at)).slice(0, 6),
    [ps],
  )
  const activity = useMemo(
    () => ps.flatMap((p) => (p.timeline ?? []).map((e) => ({ ...e, p }))).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
    [ps],
  )
  const perf = useMemo(() => resolutionPerformance(ps), [ps])
  const days = range || 60
  const go = (q: string) => navigate(`/admin/petitions?${q}`)
  const toggleDept = (d: Department) => setDepts((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  const firstLoad = loading && !petitions.length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Civic intelligence command centre"
        title="Government Intelligence Dashboard"
        description={<>What needs attention right now, across six departments. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>}
        actions={
          <>
            <Segmented label="Date range" value={range} onChange={setRange} options={[{ value: 7, label: '7d' }, { value: 30, label: '30d' }, { value: 90, label: '90d' }, { value: 0, label: 'All' }]} />
            <button onClick={reload} className="btn btn-ghost btn-sm" disabled={loading}><RotateCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh</button>
          </>
        }
      />

      {/* quick filters */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="kicker mr-1">Quick filters</span>
        {DEPARTMENTS.map((d) => {
          const on = depts.includes(d)
          const m = DEPT_META[d]
          return (
            <button key={d} onClick={() => toggleDept(d)} aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${on ? 'border-transparent text-[#04121c]' : 'border-line-2 text-muted hover:text-fg'}`}
              style={on ? { background: m.color } : undefined}>
              <m.icon className="size-3" />{d}
            </button>
          )
        })}
        {depts.length > 0 && <button onClick={() => setDepts([])} className="text-xs text-cyan hover:underline">Clear</button>}
        {loadedAt && <span className="ml-auto text-[11px] text-dim">Data loaded {timeAgo(loadedAt.toISOString())}</span>}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {firstLoad ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[104px] rounded-2xl" />) : (
          <>
            <StatCard i={0} label="Total petitions" value={o.total} icon={FileText} color="#579BFF" onClick={() => go('')} hint={range ? `Last ${range} days` : 'All time'} />
            <StatCard i={1} label="New (24h)" value={o.fresh} icon={Sparkles} color="#53E0D0" onClick={() => go('sort=created_at')} hint="Submitted in the last day" />
            <StatCard i={2} label="Critical open" value={o.critical} icon={AlertOctagon} color="#FF5D6C" onClick={() => go('urgency=Critical&status=open')} hint="Needs immediate action" />
            <StatCard i={3} label="Resolved" value={o.resolved} icon={CheckCircle2} color="#3DDC97" onClick={() => go('status=Resolved')} hint={o.total ? `${Math.round((o.resolved / o.total) * 100)}% of total` : undefined} />
            <StatCard i={4} label="Pending" value={o.pending} icon={Clock} color="#F5C84C" onClick={() => go('status=open')} hint="Not yet resolved" />
            <StatCard i={5} label="Duplicates detected" value={o.duplicates} icon={GitMerge} color="#A78BFA" onClick={() => go('duplicates=1')} hint="Linked to similar petitions" />
          </>
        )}
      </div>

      {/* map + alerts */}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Geographic overview" icon={<MapIcon className="size-4 text-cyan" />} subtitle="Open petitions; clusters show nearby reports" className="flex flex-col" bodyClass="relative flex-1 min-h-[360px] p-0"
          actions={<Link to="/admin/map" className="btn btn-quiet btn-sm">Full map <ArrowUpRight className="size-3.5" /></Link>}>
          <div className="absolute inset-0">
            <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={ps.filter(isOpen)} /></BaseMap>
          </div>
        </Panel>
        <Panel title="Priority alerts" icon={<Siren className="size-4 text-crit" />} subtitle="Open critical and high-urgency petitions" bodyClass="p-0"
          actions={<button onClick={() => go('urgency=Critical&status=open')} className="btn btn-quiet btn-sm">View all</button>}>
          {firstLoad ? <div className="space-y-3 p-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14" />)}</div> : urgent.length ? (
            <ul className="divide-y divide-line">
              {urgent.map((p) => (
                <li key={p.reference_code}>
                  <Link to={`/admin/petitions/${p.reference_code}`} className="flex items-start gap-3 px-5 py-3 transition-colors hover:bg-white/[0.03]">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: URGENCY_META[officialUrgency(p)].color, boxShadow: `0 0 10px ${URGENCY_META[officialUrgency(p)].color}` }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.summary}</span>
                      <span className="text-xs text-dim">{officialDepartment(p) ?? 'Unclassified'} · {p.location_name} · {timeAgo(p.created_at)}</span>
                    </span>
                    <UrgencyBadge urgency={officialUrgency(p)} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="p-6 text-center text-sm text-muted">No open critical or high-urgency petitions.</p>}
        </Panel>
      </div>

      {/* charts */}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Petitions over time" subtitle={`Submitted vs resolved, ${range ? `last ${range} days` : 'last 60 days'}`}>
          {firstLoad ? <Skeleton className="h-[260px]" /> : <TrendArea data={timeSeries(ps, days, days > 45 ? 'week' : 'day')} />}
        </Panel>
        <Panel title="Urgency distribution" subtitle="Click a level to filter petitions">
          {firstLoad ? <Skeleton className="h-[220px]" /> : <UrgencyDonut data={byUrgency(ps)} onSelect={(u) => go(`urgency=${u}`)} height={190} />}
        </Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Panel title="Petitions by department" subtitle="Click a bar to filter">
          {firstLoad ? <Skeleton className="h-[240px]" /> : <DepartmentBars data={byDepartment(ps)} onSelect={(d) => go(`department=${d}`)} height={240} />}
        </Panel>
        <Panel title="Resolution status" subtitle="Where petitions are in the lifecycle">
          {firstLoad ? <Skeleton className="h-[240px]" /> : <StatusBars data={byStatus(ps)} onSelect={(s) => go(`status=${encodeURIComponent(s)}`)} height={240} />}
        </Panel>
        <Panel title="Department workload" subtitle="Open petitions by urgency" className="lg:col-span-2 xl:col-span-1">
          {firstLoad ? <Skeleton className="h-[240px]" /> : <WorkloadStacked data={workload(ps)} height={240} />}
        </Panel>
      </div>

      {/* recent petitions */}
      <Panel title="Recent petitions" bodyClass="p-0" actions={<Link to="/admin/petitions" className="btn btn-quiet btn-sm">Manage <ArrowUpRight className="size-3.5" /></Link>}>
          {firstLoad ? <div className="space-y-2 p-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10" />)}</div> : <PetitionTable items={ps.slice(0, 7)} compact={settings.density === 'compact'} />}
      </Panel>

      {/* performance + activity */}
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Department performance" subtitle="Computed from petitions in the selected range" bodyClass="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead><tr className="border-b border-line text-left text-[11px] tracking-wider text-dim uppercase"><th className="px-5 py-3 font-medium">Department</th><th className="px-5 py-3 font-medium">Petitions</th><th className="px-5 py-3 font-medium">Open</th><th className="px-5 py-3 font-medium">Resolution rate</th><th className="px-5 py-3 font-medium">Avg. time to resolve</th></tr></thead>
              <tbody className="divide-y divide-line">
                {perf.map((r) => {
                  const m = DEPT_META[r.department]
                  return (
                    <tr key={r.department} className="cursor-pointer hover:bg-white/[0.03]" onClick={() => go(`department=${r.department}`)}>
                      <td className="px-5 py-3"><span className="flex items-center gap-2"><m.icon className="size-4" style={{ color: m.color }} />{r.department}</span></td>
                      <td className="px-5 py-3 tabular-nums">{r.total}</td>
                      <td className="px-5 py-3 tabular-nums">{r.total - r.resolved}</td>
                      <td className="px-5 py-3">
                        <span className="flex items-center gap-3"><span className="h-1.5 w-28 rounded-full bg-white/5"><span className="block h-full rounded-full" style={{ width: `${r.rate}%`, background: m.color }} /></span><span className="tabular-nums">{r.rate}%</span></span>
                      </td>
                      <td className="px-5 py-3 text-muted tabular-nums">{r.avgDays == null ? '—' : `${r.avgDays} days`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Latest activity" icon={<Activity className="size-4 text-cyan" />} bodyClass="p-0">
          <ul className="divide-y divide-line">
            {activity.map((a, i) => (
              <li key={i}>
                <Link to={`/admin/petitions/${a.p.reference_code}`} className="flex items-start gap-3 px-5 py-3 hover:bg-white/[0.03]">
                  <StatusBadge status={a.status} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{a.p.summary}</span>
                    <span className="text-xs text-dim">{a.p.reference_code} · {timeAgo(a.at)}</span>
                  </span>
                </Link>
              </li>
            ))}
            {!activity.length && <li className="p-6 text-center text-sm text-muted">No activity in this range.</li>}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
