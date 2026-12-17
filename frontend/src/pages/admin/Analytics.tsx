import clsx from 'clsx'
import { Building2, CheckCircle2, Flame, GitMerge, Info, Lightbulb, MapPinned, Timer, TriangleAlert, TrendingUp } from 'lucide-react'
import { Tabs } from '../../components/ui/Tabs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, ChartTooltip, GRID } from '../../components/charts/ChartKit'
import { DepartmentBars, TrendArea, UrgencyDonut, WorkloadStacked } from '../../components/charts/Charts'
import { PageHeader } from '../../components/layout/PageHeader'
import { DemoTag } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { Segmented } from '../../components/ui/Segmented'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department } from '../../types/petition'
import { applyRange, byDepartment, byUrgency, duplicateStats, hotspots, insights, officialDepartment, overview, resolutionPerformance, timeSeries, workload } from '../../utils/analytics'
import { DEPT_META, URGENCY_META } from '../../utils/meta'

type Range = 7 | 30 | 90 | 0

const TONE = {
  info: { icon: Info, cls: 'border-azure/25 bg-azure/[0.06]', ic: 'text-azure' },
  warn: { icon: TriangleAlert, cls: 'border-med/25 bg-med/[0.06]', ic: 'text-med' },
  good: { icon: CheckCircle2, cls: 'border-ok/25 bg-ok/[0.06]', ic: 'text-ok' },
}

export default function Analytics() {
  const { petitions, loading, error, reload } = usePetitions()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [range, setRange] = useState<Range>(settings.defaultRange)
  const [depts, setDepts] = useState<Department[]>([])
  const [bucket, setBucket] = useState<'day' | 'week' | 'month'>('week')
  const [tab, setTab] = useState<'overview' | 'departments' | 'geography' | 'duplicates'>('overview')

  const ps = useMemo(() => applyRange(petitions, { rangeDays: range || null, departments: depts }), [petitions, range, depts])
  const o = overview(ps)
  const perf = resolutionPerformance(ps)
  const resolvedPs = ps.filter((p) => p.resolved_at)
  const avgDays = resolvedPs.length ? Math.round((resolvedPs.reduce((s, p) => s + (new Date(p.resolved_at!).getTime() - new Date(p.created_at).getTime()), 0) / resolvedPs.length / 86_400_000) * 10) / 10 : null
  const hs = hotspots(ps).slice(0, 8)
  const dup = duplicateStats(ps)
  const facts = insights(ps)
  const days = range || 60
  const areas = (() => { const m = new Map<string, number>(); ps.forEach((p) => { if (p.location_name) { const a = p.location_name.split(',')[0]; m.set(a, (m.get(a) ?? 0) + 1) } }); return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 10) })()
  const cats = (() => { const m = new Map<string, { count: number; dept: string }>(); ps.forEach((p) => { if (p.category) m.set(p.category, { count: (m.get(p.category)?.count ?? 0) + 1, dept: officialDepartment(p) ?? '' }) }); return [...m].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count).slice(0, 10) })()

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>
  const firstLoad = loading && !petitions.length

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Analytics & insights" title="Analytics & triage performance"
        description={<>Patterns across petitions: volume, urgency, repeat problems and how fast they are resolved. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>}
        actions={<Segmented label="Date range" value={range} onChange={setRange} options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 0, label: 'All' }]} />} />

      <div className="flex flex-wrap items-center gap-2">
        <span className="kicker mr-1">Departments</span>
        {DEPARTMENTS.map((d) => {
          const on = depts.includes(d)
          const m = DEPT_META[d]
          return (
            <button key={d} onClick={() => setDepts((x) => (on ? x.filter((y) => y !== d) : [...x, d]))} aria-pressed={on}
              className={clsx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs', on ? 'border-transparent text-[#04121c]' : 'border-line-2 text-muted hover:text-fg')} style={on ? { background: m.color } : undefined}>
              <m.icon className="size-3" />{d}
            </button>
          )
        })}
        {depts.length > 0 && <button onClick={() => setDepts([])} className="text-xs text-cyan hover:underline">All departments</button>}
      </div>

      {firstLoad ? <Skeleton className="h-40 rounded-2xl" /> : !ps.length ? <div className="panel"><EmptyState title="No petitions in this range" hint="Widen the date range or clear department filters." /></div> : (
        <>
          {/* insights */}
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold"><Lightbulb className="size-4 text-med" /> Key insights <span className="text-xs font-normal text-dim">· generated from the data shown below</span></h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {facts.map((f, i) => {
                const t = TONE[f.tone]
                return (
                  <div key={i} className={clsx('flex gap-3 rounded-2xl border p-4 text-sm leading-relaxed', t.cls)}>
                    <t.icon className={clsx('mt-0.5 size-4 shrink-0', t.ic)} /><p>{f.text}</p>
                  </div>
                )
              })}
            </div>
          </section>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <StatCard label="Petitions in range" value={o.total} icon={TrendingUp} color="#579BFF" />
            <StatCard label="Resolution rate (%)" value={o.total ? Math.round((o.resolved / o.total) * 100) : 0} icon={CheckCircle2} color="#3DDC97" hint={`${o.resolved} resolved`} />
            <StatCard label="Avg. days to resolve" value={avgDays ?? 0} icon={Timer} color="#F5C84C" hint={avgDays == null ? 'No resolved petitions' : 'Submission → resolution'} />
            <StatCard label="With similar petitions (%)" value={o.total ? Math.round((dup.withMatches / o.total) * 100) : 0} icon={GitMerge} color="#A78BFA" hint={`${dup.withMatches} petitions`} />
          </div>

          <Tabs label="Analytics sections" value={tab} onChange={setTab} tabs={[
            { id: 'overview', label: 'Overview', icon: TrendingUp },
            { id: 'departments', label: 'Departments & performance', icon: Building2 },
            { id: 'geography', label: 'Geography & hotspots', icon: MapPinned },
            { id: 'duplicates', label: 'Duplicates', icon: GitMerge },
          ]} />
          {tab === 'overview' && (
            <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <Panel title="Petition trends" subtitle="Submitted vs resolved" actions={<Segmented label="Bucket" value={bucket} onChange={setBucket} options={[{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }, { value: 'month', label: 'Monthly' }]} />}>
              <TrendArea data={timeSeries(ps, bucket === 'month' ? Math.max(days, 90) : days, bucket)} height={280} />
            </Panel>
              <Panel title="Urgency distribution"><UrgencyDonut data={byUrgency(ps)} onSelect={(u) => navigate(`/admin/petitions?urgency=${u}`)} height={190} /></Panel>
            </div>
          )}
          {tab === 'departments' && (
            <>
              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Complaint volume by department" subtitle="Click a bar to open those petitions"><DepartmentBars grouped data={byDepartment(ps)} onSelect={(d) => navigate(`/admin/petitions?department=${d}`)} /></Panel>
                <Panel title="Department workload" subtitle="Open petitions, stacked by urgency"><WorkloadStacked data={workload(ps)} /></Panel>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <Panel title="Resolution performance" subtitle="Average days from submission to resolution">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={perf.map((r) => ({ ...r, avg: r.avgDays ?? 0 }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="department" {...AXIS} interval={0} tickFormatter={(v: string) => ({ Electricity: 'Elec.', Sanitation: 'Sanit.' })[v] ?? v} />
                  <YAxis {...AXIS} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
                  <Bar isAnimationActive={false} dataKey="avg" name="Avg. days" radius={[6, 6, 0, 0]} maxBarSize={40}>{perf.map((r) => <Cell key={r.department} fill={DEPT_META[r.department].color} fillOpacity={0.85} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-6">
                {perf.map((r) => <div key={r.department}><p className="text-dim">{r.department}</p><p className="font-medium tabular-nums">{r.rate}% resolved</p></div>)}
              </div>
            </Panel>
                <Panel title="Recurring issue categories" subtitle="Most frequent complaint types">
              {cats.length ? (
                <ResponsiveContainer width="100%" height={Math.max(220, cats.length * 30)}>
                  <BarChart data={cats} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid {...GRID} horizontal={false} vertical />
                    <XAxis type="number" {...AXIS} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...AXIS} width={140} tick={{ fill: 'var(--cp-muted)', fontSize: 11 }} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.08)' }} />
                    <Bar isAnimationActive={false} dataKey="count" name="Petitions" radius={[0, 6, 6, 0]} barSize={14}>{cats.map((c) => <Cell key={c.name} fill={DEPT_META[c.dept as Department]?.color ?? '#92A4B8'} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="py-10 text-center text-sm text-muted">The backend does not provide complaint categories.</p>}
            </Panel>
              </div>
            </>
          )}
          {tab === 'geography' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title="Repeated complaint hotspots" icon={<Flame className="size-4 text-crit" />} subtitle="Localities with 3+ related petitions">
              {hs.length ? (
                <ResponsiveContainer width="100%" height={Math.max(200, hs.length * 40)}>
                  <BarChart data={hs.map((h) => ({ name: `${h.location_name.split(',')[0]} · ${h.department}`, count: h.count, fill: URGENCY_META[h.top_urgency].color }))} layout="vertical" margin={{ left: 8, right: 16 }}>
                    <CartesianGrid {...GRID} horizontal={false} vertical />
                    <XAxis type="number" {...AXIS} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...AXIS} width={170} tick={{ fill: '#92A4B8', fontSize: 11 }} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
                    <Bar isAnimationActive={false} dataKey="count" name="Petitions" radius={[0, 6, 6, 0]} barSize={16}>{hs.map((h) => <Cell key={h.key} fill={URGENCY_META[h.top_urgency].color} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="py-10 text-center text-sm text-muted">No hotspots in this range.</p>}
            </Panel>
              <Panel title="Area-wise complaint density" subtitle="Petitions per locality in this range">
              <ResponsiveContainer width="100%" height={Math.max(220, areas.length * 30)}>
                <BarChart data={areas} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid {...GRID} horizontal={false} vertical />
                  <XAxis type="number" {...AXIS} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" {...AXIS} width={130} tick={{ fill: 'var(--cp-muted)', fontSize: 11 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.08)' }} />
                  <Bar isAnimationActive={false} dataKey="count" name="Petitions" fill="var(--cp-accent)" radius={[0, 6, 6, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            </Panel>
            </div>
          )}
          {tab === 'duplicates' && (
            <>
              <Panel title="Duplicate complaint statistics" icon={<GitMerge className="size-4 text-[#A78BFA]" />} subtitle="Share of each department’s petitions that have at least one similar petition">
            <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dup.byDepartment} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid {...GRID} />
                  <XAxis dataKey="department" {...AXIS} interval={0} tickFormatter={(v: string) => ({ Electricity: 'Elec.', Sanitation: 'Sanit.' })[v] ?? v} />
                  <YAxis {...AXIS} unit="%" />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
                  <Bar isAnimationActive={false} dataKey="share" name="% with similar" radius={[6, 6, 0, 0]} maxBarSize={40}>{dup.byDepartment.map((r) => <Cell key={r.department} fill={DEPT_META[r.department].color} fillOpacity={0.7} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                <div className="rounded-xl border border-line bg-bg-2/60 p-4"><p className="text-xs text-dim">Petitions with similar matches</p><p className="mt-1 font-display text-2xl font-semibold">{dup.withMatches}</p></div>
                <div className="rounded-xl border border-line bg-bg-2/60 p-4"><p className="text-xs text-dim">Duplicates confirmed by officers</p><p className="mt-1 font-display text-2xl font-semibold">{dup.confirmed}</p><p className="mt-1 text-[11px] text-dim">Confirm duplicates on a petition’s detail page.</p></div>
              </div>
            </div>
          </Panel>
            </>
          )}
        </>
      )}
    </div>
  )
}
