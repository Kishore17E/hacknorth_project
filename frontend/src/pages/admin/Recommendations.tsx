import { CheckCircle2, Eye, Lightbulb, ShieldQuestion, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { RecommendationCard, type RecDecision } from '../../components/petitions/RecommendationCard'
import { DemoTag } from '../../components/ui/Badges'
import { Segmented } from '../../components/ui/Segmented'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useToast } from '../../context/ToastContext'
import { IS_MOCK } from '../../services/config'
import { recommendationService } from '../../services/recommendationService'
import { DEPARTMENTS, URGENCIES, type Department, type Urgency } from '../../types/petition'

export default function Recommendations() {
  const { petitions, loading, error, reload } = usePetitions()
  const toast = useToast()
  const [dept, setDept] = useState<Department | ''>('')
  const [prio, setPrio] = useState<Urgency | ''>('')
  const [show, setShow] = useState<'pending' | 'all'>('pending')
  const [decisions, setDecisions] = useState<Record<string, RecDecision>>({})

  const all = useMemo(() => recommendationService.all(petitions), [petitions])
  const list = all.filter((r) => (!dept || r.department === dept) && (!prio || r.priority === prio) && (show === 'all' || !decisions[r.id]))
  const approved = Object.values(decisions).filter((d) => d === 'approved').length
  const dismissed = Object.values(decisions).filter((d) => d === 'dismissed').length

  const decide = (id: string, d: 'approved' | 'dismissed' | 'reviewed') => {
    setDecisions((x) => ({ ...x, [id]: d }))
    toast(d === 'approved' ? 'success' : 'info', d === 'approved' ? 'Recommendation approved' : d === 'reviewed' ? 'Marked as reviewed' : 'Recommendation dismissed', 'Recorded for this session only. No government action has been taken or dispatched by CivicPulse.')
  }
  const reviewed = Object.values(decisions).filter((d) => d === 'reviewed').length

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Decision support" title="AI Insights & Recommendations"
        description={<>Suggested actions based on related complaint patterns and critical cases. These are recommendations for officials, never automatic government actions. {IS_MOCK && <DemoTag className="ml-1 align-middle" />}</>} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          { label: 'Active recommendations', value: all.length, icon: Lightbulb, color: 'text-med' },
          { label: 'Critical priority', value: all.filter((r) => r.priority === 'Critical').length, icon: ShieldQuestion, color: 'text-crit' },
          { label: 'Approved this session', value: approved, icon: CheckCircle2, color: 'text-ok' },
          { label: 'Reviewed this session', value: reviewed, icon: Eye, color: 'text-info' },
          { label: 'Dismissed this session', value: dismissed, icon: XCircle, color: 'text-muted' },
        ].map((s) => (
          <div key={s.label} className="panel flex items-center gap-3 p-4">
            <s.icon className={`size-5 ${s.color}`} />
            <div><p className="font-display text-2xl font-semibold tabular-nums">{s.value}</p><p className="text-xs text-muted">{s.label}</p></div>
          </div>
        ))}
      </div>

      <div className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <select aria-label="Department" className="field sm:w-48" value={dept} onChange={(e) => setDept(e.target.value as Department | '')}>
          <option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select aria-label="Priority" className="field sm:w-44" value={prio} onChange={(e) => setPrio(e.target.value as Urgency | '')}>
          <option value="">All priorities</option>{URGENCIES.map((u) => <option key={u}>{u}</option>)}
        </select>
        <div className="sm:ml-auto"><Segmented label="Show" value={show} onChange={setShow} options={[{ value: 'pending', label: 'Awaiting decision' }, { value: 'all', label: 'All' }]} /></div>
      </div>

      <div className="rounded-lg border border-line bg-bg-2/50 px-4 py-3 text-xs leading-relaxed text-muted">
        <span className="font-medium text-fg">How these are produced:</span> transparent rules over department, urgency and petition history: critical electricity → immediate safety inspection; 2+ water complaints in one area → inspect shared pipeline; repeated road/pothole complaints → prioritise road inspection; 2+ sanitation complaints → area-level cleaning; similar health complaints → public health assessment; other critical complaints → faster human review. Backend recommendations, when available, are labelled “Backend model”.
      </div>

      {loading && !petitions.length ? (
        <div className="grid gap-4 lg:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-64 rounded-[10px]" />)}</div>
      ) : !list.length ? (
        <div className="panel"><EmptyState title={all.length ? 'No recommendations match these filters' : 'No recommendations right now'} hint={all.length ? undefined : 'Recommendations appear when related open petitions cluster or a critical petition is open.'} /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((r) => <RecommendationCard key={r.id} r={r} decision={decisions[r.id]} onDecide={(d) => decide(r.id, d)} petitions={petitions} />)}
        </div>
      )}
    </div>
  )
}
