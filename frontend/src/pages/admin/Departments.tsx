import clsx from 'clsx'
import { AlarmClock, ArrowLeft, ArrowUpRight, CheckCircle2, Clock, Siren, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, ChartTooltip, GRID } from '../../components/charts/ChartKit'
import { TrendArea } from '../../components/charts/Charts'
import { PageHeader } from '../../components/layout/PageHeader'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { StatCard } from '../../components/ui/StatCard'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import { DEPARTMENTS, type Department, type Petition } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency, resolutionPerformance, timeSeries } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEPT_META, URGENCY_META } from '../../utils/meta'
import { DEMO_SLA_HOURS, fmtRemaining, slaInfo } from '../../utils/sla'

function QuickAssign({ p, dept }: { p: Petition; dept: Department }) {
  const { upsert, allPetitions } = usePetitions()
  const { settings } = useSettings()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const assign = async (team: string) => {
    if (!team) return
    setBusy(true)
    try {
      const r = await petitionService.review(p, { assignee: team, status: ['Submitted', 'Under Review'].includes(p.status) ? 'Assigned' : undefined, note: `Assigned to ${team}` }, settings.name, allPetitions)
      upsert(r.petition); r.related?.forEach(upsert)
      toast(r.persisted ? 'success' : 'warn', `Assigned to ${team}`, r.persisted ? p.reference_code : 'Saved for this session only.')
    } catch (e) {
      toast('error', 'Could not assign', getErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <select aria-label={`Assign ${p.reference_code}`} disabled={busy} value={p.assignee ?? ''} onChange={(e) => assign(e.target.value)} onClick={(e) => e.stopPropagation()}
      className={clsx('field h-8 w-40 py-0 pr-7 text-xs', !p.assignee && 'border-high/50 text-high')}>
      <option value="">{busy ? 'Assigning…' : 'Unassigned'}</option>
      {[1, 2, 3, 4, 5].map((z) => <option key={z}>{`${dept} field team · Zone ${z}`}</option>)}
      {p.assignee && !p.assignee.startsWith(dept) && <option>{p.assignee}</option>}
    </select>
  )
}

function Overview({ petitions }: { petitions: Petition[] }) {
  const perf = resolutionPerformance(petitions)
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Department workspaces" title="Departments" description={<>Workload, overdue cases and resolution for each department. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DEPARTMENTS.map((d) => {
          const m = DEPT_META[d]
          const ps = petitions.filter((p) => officialDepartment(p) === d)
          const open = ps.filter(isOpen)
          const overdue = open.filter((p) => slaInfo(p).overdue).length
          const crit = open.filter((p) => officialUrgency(p) === 'Critical').length
          const unassigned = open.filter((p) => !p.assignee).length
          const r = perf.find((x) => x.department === d)!
          return (
            <Link key={d} to={`/admin/departments/${d}`} className="panel group relative overflow-hidden p-5 transition-colors hover:border-cyan/40">
              <span className="absolute inset-x-0 top-0 h-1" style={{ background: m.color }} />
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl" style={{ background: `${m.color}1c`, color: m.color }}><m.icon className="size-5" /></span>
                <div><h2 className="font-semibold">{d}</h2><p className="text-xs text-muted">{open.length} open · {ps.length} total</p></div>
                <ArrowUpRight className="ml-auto size-4 text-dim transition-colors group-hover:text-cyan" />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                {[{ l: 'Critical', v: crit, c: 'text-crit' }, { l: 'Overdue', v: overdue, c: 'text-high' }, { l: 'Unassigned', v: unassigned, c: 'text-med' }, { l: 'Resolved', v: `${r.rate}%`, c: 'text-ok' }].map((x) => (
                  <div key={x.l} className="rounded-lg bg-bg-2/60 py-2"><p className={clsx('font-display text-lg font-semibold tabular-nums', x.c)}>{x.v}</p><p className="text-[10px] text-dim">{x.l}</p></div>
                ))}
              </div>
            </Link>
          )
        })}
      </div>
      <p className="text-xs text-dim">Overdue uses the demo SLA policy: {Object.entries(DEMO_SLA_HOURS).map(([u, h]) => `${u} ${h < 48 ? `${h}h` : `${h / 24}d`}`).join(', ')}. These are illustrative targets, not an official policy.</p>
    </div>
  )
}

export default function Departments() {
  const { dept } = useParams()
  const navigate = useNavigate()
  const { petitions, loading, error, reload } = usePetitions()
  const d = DEPARTMENTS.find((x) => x === dept) as Department | undefined

  const data = useMemo(() => {
    if (!d) return null
    const ps = petitions.filter((p) => officialDepartment(p) === d)
    const open = ps.filter(isOpen)
    const queue = [...open].sort((a, b) => URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank || slaInfo(a).remainingH - slaInfo(b).remainingH)
    const cats = new Map<string, number>()
    ps.forEach((p) => p.category && cats.set(p.category, (cats.get(p.category) ?? 0) + 1))
    const teams = new Map<string, number>()
    open.forEach((p) => teams.set(p.assignee ?? 'Unassigned', (teams.get(p.assignee ?? 'Unassigned') ?? 0) + 1))
    return {
      ps, open, queue,
      overdue: open.filter((p) => slaInfo(p).overdue).length,
      crit: open.filter((p) => officialUrgency(p) === 'Critical').length,
      resolved: ps.length - open.length,
      unassigned: open.filter((p) => !p.assignee).length,
      cats: [...cats].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
      teams: [...teams].sort((a, b) => b[1] - a[1]),
    }
  }, [petitions, d])

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>
  if (loading && !petitions.length) return <Skeleton className="h-96 rounded-2xl" />
  if (!d || !data) return <Overview petitions={petitions} />
  const m = DEPT_META[d]

  return (
    <div className="space-y-6">
      <Link to="/admin/departments" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> All departments</Link>
      <div className="flex flex-wrap items-center gap-4">
        <span className="grid size-14 place-items-center rounded-2xl" style={{ background: `${m.color}1f`, color: m.color }}><m.icon className="size-7" /></span>
        <div>
          <p className="eyebrow">Department workspace</p>
          <h1 className="text-2xl font-semibold sm:text-[28px]">{d}</h1>
        </div>
        <div className="ml-auto flex flex-wrap gap-1.5">
          {DEPARTMENTS.map((x) => <button key={x} onClick={() => navigate(`/admin/departments/${x}`)} aria-pressed={x === d} className={clsx('rounded-full border px-3 py-1 text-xs', x === d ? 'border-transparent text-white' : 'border-line-2 text-muted hover:text-fg')} style={x === d ? { background: DEPT_META[x].color } : undefined}>{x}</button>)}
        </div>
      </div>

      {data.overdue + data.unassigned > 0 && (
        <div className="grid gap-3 rounded-2xl border border-high/30 bg-high/[0.07] p-4 md:grid-cols-2">
          <p className="flex items-center gap-2 text-sm"><AlarmClock className="size-4 text-high" /><span><span className="font-semibold">{data.overdue} past the demo SLA.</span> <span className="text-muted">Sorted to the top of the queue below.</span></span></p>
          <p className="flex items-center gap-2 text-sm"><UserPlus className="size-4 text-med" /><span><span className="font-semibold">{data.unassigned} unassigned.</span> <span className="text-muted">Assign a field team from the queue.</span></span></p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Open" value={data.open.length} icon={Clock} color={m.color} />
        <StatCard label="Critical open" value={data.crit} icon={Siren} color="#FF5D6C" />
        <StatCard label="Past demo SLA" value={data.overdue} icon={AlarmClock} color="#FF9A4D" />
        <StatCard label="Resolved / closed" value={data.resolved} icon={CheckCircle2} color="#3DDC97" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel title="Priority queue" subtitle="Open petitions by urgency, then time left against the demo SLA" bodyClass="p-0">
          <div className="max-h-[520px] overflow-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="sticky top-0 bg-card"><tr className="border-b border-line text-left text-[11px] tracking-wider text-dim uppercase"><th className="px-4 py-2.5 font-medium">Petition</th><th className="px-4 py-2.5 font-medium">Urgency</th><th className="px-4 py-2.5 font-medium">SLA</th><th className="px-4 py-2.5 font-medium">Status</th><th className="px-4 py-2.5 font-medium">Assign</th></tr></thead>
              <tbody className="divide-y divide-line">
                {data.queue.map((p) => {
                  const s = slaInfo(p)
                  return (
                    <tr key={p.reference_code} className="cursor-pointer hover:bg-tint/[0.03]" onClick={() => navigate(`/admin/petitions/${p.reference_code}`)}>
                      <td className="max-w-[280px] px-4 py-2.5"><p className="truncate font-medium">{p.summary}</p><p className="text-[11px] text-dim">{p.reference_code} · {p.location_name?.split(',')[0]} · {timeAgo(p.created_at)}</p></td>
                      <td className="px-4 py-2.5"><UrgencyBadge urgency={officialUrgency(p)} /></td>
                      <td className={clsx('px-4 py-2.5 text-xs whitespace-nowrap tabular-nums', s.overdue ? 'font-medium text-crit' : s.nearing ? 'text-high' : 'text-muted')}>{fmtRemaining(s.remainingH)}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={p.status} /></td>
                      <td className="px-4 py-2.5"><QuickAssign p={p} dept={d} /></td>
                    </tr>
                  )
                })}
                {!data.queue.length && <tr><td colSpan={5} className="p-8 text-center text-muted">No open petitions.</td></tr>}
              </tbody>
            </table>
          </div>
        </Panel>
        <div className="space-y-6">
          <Panel title="Where it’s happening" bodyClass="p-0"><div className="h-64"><BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={data.open} /></BaseMap></div></Panel>
          <Panel title="Team workload" icon={<Users className="size-4 text-muted" />}>
            <ul className="space-y-2">
              {data.teams.map(([t, n]) => (
                <li key={t} className="flex items-center gap-3 text-sm"><span className={clsx('w-44 truncate', t === 'Unassigned' ? 'text-high' : 'text-muted')}>{t}</span><span className="h-1.5 flex-1 rounded-full bg-tint/10"><span className="block h-full rounded-full" style={{ width: `${(n / (data.teams[0]?.[1] || 1)) * 100}%`, background: t === 'Unassigned' ? 'var(--cp-high)' : m.color }} /></span><span className="w-6 text-right tabular-nums">{n}</span></li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Petitions over time" subtitle="Last 60 days"><TrendArea data={timeSeries(data.ps, 60, 'week')} height={240} /></Panel>
        <Panel title="Recurring complaint types">
          <ResponsiveContainer width="100%" height={Math.max(200, data.cats.length * 34)}>
            <BarChart data={data.cats} layout="vertical" margin={{ left: 8, right: 16 }}>
              <CartesianGrid {...GRID} horizontal={false} vertical />
              <XAxis type="number" {...AXIS} allowDecimals={false} />
              <YAxis type="category" dataKey="name" {...AXIS} width={140} tick={{ fill: 'var(--cp-muted)', fontSize: 11 }} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.08)' }} />
              <Bar isAnimationActive={false} dataKey="count" name="Petitions" fill={m.color} radius={[0, 6, 6, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  )
}
