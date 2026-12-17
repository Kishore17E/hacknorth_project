import clsx from 'clsx'
import { Check, ChevronDown, Eye, Lightbulb, MapPin, ShieldQuestion, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Petition, Recommendation } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'
import { StatusBadge, UrgencyBadge } from '../ui/Badges'

export type RecDecision = 'approved' | 'dismissed' | 'reviewed' | undefined

export function RecommendationCard({ r, decision, onDecide, compact, petitions }: { r: Recommendation; decision?: RecDecision; onDecide?: (d: 'approved' | 'dismissed' | 'reviewed') => void; compact?: boolean; petitions?: Petition[] }) {
  const m = DEPT_META[r.department]
  const support = petitions ? r.related.map((ref) => petitions.find((p) => p.reference_code === ref)).filter((p): p is Petition => !!p) : []
  return (
    <article className={clsx('panel-solid relative overflow-hidden p-5', decision === 'dismissed' && 'opacity-55')}>
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: m.color }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${m.color}1c`, color: m.color }}><m.icon className="size-3.5" /></span>
        <UrgencyBadge urgency={r.priority} />
        <span className="text-xs text-muted">Suggested: {r.department}</span>
        <span className={clsx('ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase', r.source === 'backend' ? 'bg-cyan/10 text-cyan' : 'bg-violet/10 text-violet')}>
          <Lightbulb className="size-3" />{r.source === 'backend' ? 'Backend model' : 'Rule-based'}
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <h3 className="font-semibold">{r.title}</h3>
        {onDecide && <span className={clsx('shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase', !decision ? 'border-line-2 text-muted' : decision === 'approved' ? 'border-ok/40 text-ok' : decision === 'reviewed' ? 'border-azure/40 text-azure' : 'border-line text-dim')}>Status: {decision ?? 'pending'}</span>}
      </div>
      {r.location_name && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><MapPin className="size-3" />{r.location_name}</p>}
      <dl className="mt-3 space-y-2.5 text-sm">
        <div><dt className="kicker">Why</dt><dd className="mt-0.5 text-muted">{r.reason}</dd></div>
        <div><dt className="kicker">Recommended human action</dt><dd className="mt-0.5">{r.action}</dd></div>
        {r.rule && <div><dt className="kicker">Rule</dt><dd className="mt-0.5 text-xs text-muted">{r.rule}</dd></div>}
        {!compact && (
          <div>
            <dt className="kicker">Supporting petitions ({r.related.length})</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {r.related.slice(0, 8).map((ref) => <Link key={ref} to={`/admin/petitions/${ref}`} className="rounded-md border border-line-2 px-1.5 py-0.5 font-mono text-[11px] text-cyan hover:border-cyan/50">{ref}</Link>)}
              {r.related.length > 8 && <span className="text-xs text-dim">+{r.related.length - 8} more</span>}
            </dd>
          </div>
        )}
      </dl>
      {!compact && support.length > 0 && (
        <details className="group mt-3 rounded-xl border border-line">
          <summary className="flex cursor-pointer items-center justify-between px-3 py-2 text-xs font-medium text-muted">Evidence behind this recommendation<ChevronDown className="size-3.5 transition-transform group-open:rotate-180" /></summary>
          <ul className="divide-y divide-line border-t border-line">
            {support.slice(0, 6).map((p) => (
              <li key={p.reference_code} className="flex items-center gap-2 px-3 py-2 text-xs">
                <span className="font-mono text-dim">{p.reference_code}</span>
                <span className="min-w-0 flex-1 truncate">{p.summary}</span>
                {(p.evidence?.length ?? 0) > 0 && <span className="text-dim">{p.evidence!.length} img</span>}
                <StatusBadge status={p.status} />
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-med"><ShieldQuestion className="size-3.5" />{r.requires_approval ? 'Requires human approval' : 'Informational'}</span>
        {onDecide && (
          <div className="ml-auto flex flex-wrap gap-2">
            {decision ? (
              <span className={clsx('inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs', decision === 'approved' ? 'bg-ok/10 text-ok' : decision === 'reviewed' ? 'bg-azure/10 text-azure' : 'bg-tint/5 text-muted')}>
                {decision === 'approved' ? <><Check className="size-3.5" /> Approved for action</> : decision === 'reviewed' ? <><Eye className="size-3.5" /> Reviewed</> : <><X className="size-3.5" /> Dismissed</>}
              </span>
            ) : (
              <>
                <button onClick={() => onDecide('dismissed')} className="btn btn-quiet btn-sm">Dismiss</button>
                <button onClick={() => onDecide('reviewed')} className="btn btn-ghost btn-sm"><Eye className="size-3.5" /> Mark reviewed</button>
                <button onClick={() => onDecide('approved')} className="btn btn-ghost btn-sm hover:!border-ok/50 hover:!text-ok"><Check className="size-3.5" /> Approve plan</button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
