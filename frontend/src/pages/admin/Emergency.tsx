import { AlarmClock, ShieldAlert, Siren, TriangleAlert, UserPlus, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { TriageCard } from '../../components/petitions/TriageCard'
import { DemoTag } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { Tabs } from '../../components/ui/Tabs'
import { usePetitions } from '../../context/PetitionsContext'
import { useQuickActions } from '../../hooks/useQuickActions'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { DEPT_META, URGENCY_META } from '../../utils/meta'
import { DEMO_SLA_HOURS, slaInfo } from '../../utils/sla'

type Tab = 'critical' | 'high' | 'overdue' | 'unassigned'

export default function Emergency() {
  const { petitions, loading, error, reload } = usePetitions()
  const actions = useQuickActions()
  const [tab, setTab] = useState<Tab>('critical')

  const groups = useMemo(() => {
    const open = petitions.filter(isOpen)
    const bySla = (a: typeof open[number], b: typeof open[number]) => slaInfo(a).remainingH - slaInfo(b).remainingH
    const urgent = open.filter((p) => ['Critical', 'High'].includes(officialUrgency(p)))
    return {
      critical: open.filter((p) => officialUrgency(p) === 'Critical').sort(bySla),
      high: open.filter((p) => officialUrgency(p) === 'High').sort(bySla),
      overdue: urgent.filter((p) => slaInfo(p).overdue).sort(bySla),
      unassigned: urgent.filter((p) => !p.assignee).sort((a, b) => URGENCY_META[officialUrgency(a)].rank - URGENCY_META[officialUrgency(b)].rank || bySla(a, b)),
      urgent,
    }
  }, [petitions])
  const list = groups[tab]

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-crit/30 p-6 sm:p-8" style={{ background: 'linear-gradient(135deg, color-mix(in srgb, var(--cp-crit) 22%, var(--cp-card)), var(--cp-card) 55%, color-mix(in srgb, var(--cp-high) 14%, var(--cp-card)))' }}>
        <div className="pointer-events-none absolute -top-16 -right-16 size-64 rounded-full bg-crit/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start gap-4">
          <span className="relative grid size-14 place-items-center rounded-2xl bg-crit text-white shadow-lg shadow-crit/40">
            <Siren className="size-7" /><span className="absolute inset-0 animate-pulse-ring rounded-2xl border-2 border-crit" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] tracking-[0.16em] text-crit uppercase">Emergency response desk</p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">Emergency petitions</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted">Open critical and high-urgency petitions, sorted by time left against the demo SLA. Every action here is a recorded officer decision. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</p>
          </div>
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { l: 'Critical open', v: groups.critical.length, i: Zap, c: 'var(--cp-crit)' },
            { l: 'High open', v: groups.high.length, i: TriangleAlert, c: 'var(--cp-high)' },
            { l: 'Past SLA', v: groups.overdue.length, i: AlarmClock, c: 'var(--cp-crit)' },
            { l: 'Unassigned', v: groups.unassigned.length, i: UserPlus, c: 'var(--cp-med)' },
          ].map((s) => (
            <div key={s.l} className="rounded-2xl border border-line bg-bg/40 p-4 backdrop-blur">
              <s.i className="size-4" style={{ color: s.c }} />
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{loading && !petitions.length ? '—' : s.v}</p>
              <p className="text-xs text-muted">{s.l}</p>
            </div>
          ))}
        </div>
      </section>

      <Tabs label="Emergency views" value={tab} onChange={setTab} tabs={[
        { id: 'critical', label: 'Critical', icon: Zap, count: groups.critical.length, tone: 'var(--cp-crit)' },
        { id: 'high', label: 'High', icon: TriangleAlert, count: groups.high.length, tone: 'var(--cp-high)' },
        { id: 'overdue', label: 'Past SLA', icon: AlarmClock, count: groups.overdue.length, tone: 'var(--cp-crit)' },
        { id: 'unassigned', label: 'Unassigned', icon: UserPlus, count: groups.unassigned.length, tone: 'var(--cp-med)' },
      ]} />

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          {loading && !petitions.length ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />) : list.length ? list.slice(0, 30).map((p, i) => <TriageCard key={p.reference_code} p={p} i={i} actions={actions} />) : (
            <div className="panel"><EmptyState icon={<ShieldAlert className="size-5" />} title="Nothing in this view" hint="No open petitions match this emergency filter." /></div>
          )}
          {list.length > 30 && <p className="text-center text-xs text-dim">Showing the 30 most time-critical of {list.length}.</p>}
        </div>
        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Panel title="Emergency map" icon={<Siren className="size-4 text-crit" />} subtitle="Open critical and high petitions" bodyClass="p-0">
            <div className="h-72"><BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={groups.urgent} /></BaseMap></div>
          </Panel>
          <Panel title="By department">
            <ul className="space-y-2.5">
              {DEPARTMENTS.map((d) => {
                const c = groups.critical.filter((p) => officialDepartment(p) === d).length
                const h = groups.high.filter((p) => officialDepartment(p) === d).length
                const max = Math.max(1, ...DEPARTMENTS.map((x) => groups.urgent.filter((p) => officialDepartment(p) === x).length))
                const M = DEPT_META[d]
                return (
                  <li key={d} className="flex items-center gap-3 text-sm">
                    <span className="flex w-28 items-center gap-2"><M.icon className="size-4" style={{ color: M.color }} />{d}</span>
                    <span className="flex h-2.5 flex-1 overflow-hidden rounded-full bg-tint/10">
                      <span className="bg-crit" style={{ width: `${(c / max) * 100}%` }} /><span className="bg-high" style={{ width: `${(h / max) * 100}%` }} />
                    </span>
                    <span className="w-14 text-right font-mono text-xs"><span className="text-crit">{c}</span> / <span className="text-high">{h}</span></span>
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-[11px] text-dim">Red: critical · Orange: high</p>
          </Panel>
          <Panel title="Response protocol" subtitle="Guidance for officers">
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted">
              <li>Confirm the AI urgency against the reason and original text.</li>
              <li>Assign a field team; critical items target {DEMO_SLA_HOURS.Critical}h (demo SLA).</li>
              <li>Check similar petitions. Confirm duplicates so one crew handles them.</li>
              <li>Update the status so the citizen can track progress.</li>
            </ol>
          </Panel>
        </div>
      </div>
    </div>
  )
}
