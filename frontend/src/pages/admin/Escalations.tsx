import { ArrowUpRight, BellRing, CheckCheck, Crown, RotateCcw, ShieldAlert, UserCog } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { StatCard } from '../../components/ui/StatCard'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { Tabs } from '../../components/ui/Tabs'
import { usePetitions } from '../../context/PetitionsContext'
import { useQuickActions } from '../../hooks/useQuickActions'
import type { Petition } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEMO_SLA_HOURS, escalationOf, fmtRemaining, type Escalation } from '../../utils/sla'

type Tab = 'pending' | 'head' | 'supervisor' | 'reopened' | 'ack'

export default function Escalations() {
  const { petitions, loading, error, reload } = usePetitions()
  const actions = useQuickActions()
  const [tab, setTab] = useState<Tab>('pending')
  const rows = useMemo(() => petitions.map((p) => ({ p, e: escalationOf(p) })).filter((x): x is { p: Petition; e: Escalation } => !!x.e).sort((a, b) => (a.e.level === b.e.level ? 0 : a.e.level === 'Department head' ? -1 : 1) || b.e.overdueH - a.e.overdueH), [petitions])
  const groups: Record<Tab, typeof rows> = {
    pending: rows.filter((r) => !r.e.acknowledged),
    head: rows.filter((r) => r.e.level === 'Department head'),
    supervisor: rows.filter((r) => r.e.level === 'Supervisor'),
    reopened: rows.filter((r) => (r.p.reopened_count ?? 0) > 0),
    ack: rows.filter((r) => r.e.acknowledged),
  }
  const list = groups[tab]

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Escalation board" title="Overdue & escalated petitions"
        description={<>Open petitions past their target time go to a supervisor; past twice the target, to the department head. Petitions a citizen reopened also escalate. <DemoTag label="Demo escalation rules" className="ml-1 align-middle" /></>} />

      <div data-tour="escalations" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard i={0} label="Needs acknowledgement" value={groups.pending.length} icon={BellRing} color="#DC2626" onClick={() => setTab('pending')} hint="Not yet seen by a supervisor" />
        <StatCard i={1} label="To department head" value={groups.head.length} icon={Crown} color="#B91C1C" onClick={() => setTab('head')} hint="Over 2× the demo target" />
        <StatCard i={2} label="To supervisor" value={groups.supervisor.length} icon={UserCog} color="#EA6A0C" onClick={() => setTab('supervisor')} hint="Past the demo target" />
        <StatCard i={3} label="Reopened by citizen" value={groups.reopened.length} icon={RotateCcw} color="#7C5CD6" onClick={() => setTab('reopened')} hint="Citizen said not fixed" />
        <StatCard i={4} label="Acknowledged" value={groups.ack.length} icon={CheckCheck} color="#16A34A" onClick={() => setTab('ack')} hint="Supervisor has taken it up" />
      </div>

      <Tabs label="Escalation views" value={tab} onChange={setTab} tabs={[
        { id: 'pending', label: 'Needs acknowledgement', icon: BellRing, count: groups.pending.length },
        { id: 'head', label: 'Department head', icon: Crown, count: groups.head.length },
        { id: 'supervisor', label: 'Supervisor', icon: UserCog, count: groups.supervisor.length },
        { id: 'reopened', label: 'Reopened', icon: RotateCcw, count: groups.reopened.length },
        { id: 'ack', label: 'Acknowledged', icon: CheckCheck, count: groups.ack.length },
      ]} />

      {loading && !petitions.length ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div> : list.length ? (
        <ul className="space-y-3">
          {list.map(({ p, e }) => {
            const d = officialDepartment(p)
            return (
              <li key={p.reference_code} className={`panel border-l-4 p-4 ${e.level === 'Department head' ? 'border-l-crit' : 'border-l-high'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/petitions/${p.reference_code}`} className="font-mono text-sm text-cyan hover:underline">{p.reference_code}</Link>
                  <DepartmentBadge department={d} /><UrgencyBadge urgency={officialUrgency(p)} /><StatusBadge status={p.status} />
                  <span className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${e.level === 'Department head' ? 'bg-crit text-white' : 'bg-high/15 text-high ring-1 ring-high/40'}`}><ShieldAlert className="size-3.5" />Escalated to {e.level}</span>
                </div>
                <p className="mt-2 font-medium">{p.summary}</p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-dim">
                  <span>{e.reason}</span>
                  {e.overdueH > 0 && <span className="font-medium text-crit">{fmtRemaining(-e.overdueH)} (target {DEMO_SLA_HOURS[officialUrgency(p)]}h)</span>}
                  <span>{p.location_name?.split(',')[0]}</span>
                  <span>Filed {timeAgo(p.created_at)}</span>
                  <span>{p.assignee ?? <span className="text-high">Unassigned</span>}</span>
                  {e.acknowledged && <span className="text-ok">Acknowledged by {p.review?.escalation_ack_by} · {timeAgo(p.review!.escalation_ack_at!)}</span>}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  {!e.acknowledged && <button onClick={() => actions.acknowledge(p)} disabled={actions.busy === p.reference_code} className="btn btn-primary btn-sm"><CheckCheck className="size-3.5" /> Acknowledge</button>}
                  {d && (
                    <select aria-label={`Assign ${p.reference_code}`} defaultValue="" onChange={(ev) => ev.target.value && actions.assign(p, ev.target.value)} className="field h-8 w-auto py-0 text-xs">
                      <option value="" disabled>{p.assignee ? 'Reassign team…' : 'Assign team…'}</option>
                      {[1, 2, 3, 4, 5].map((z) => <option key={z}>{`${d} field team · Zone ${z}`}</option>)}
                    </select>
                  )}
                  <Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-quiet btn-sm ml-auto">Open <ArrowUpRight className="size-3.5" /></Link>
                </div>
              </li>
            )
          })}
        </ul>
      ) : <div className="panel"><EmptyState title="Nothing here" hint="No petitions match this escalation view." /></div>}
    </div>
  )
}
