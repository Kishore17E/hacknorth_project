import clsx from 'clsx'
import { Check, Lightbulb, ShieldQuestion, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Recommendation } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'
import { UrgencyBadge } from '../ui/Badges'

export type RecDecision = 'approved' | 'dismissed' | undefined

export function RecommendationCard({ r, decision, onDecide, compact }: { r: Recommendation; decision?: RecDecision; onDecide?: (d: 'approved' | 'dismissed') => void; compact?: boolean }) {
  const m = DEPT_META[r.department]
  return (
    <article className={clsx('panel-solid relative overflow-hidden p-5', decision === 'dismissed' && 'opacity-55')}>
      <span className="absolute inset-y-0 left-0 w-0.5" style={{ background: m.color }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${m.color}1c`, color: m.color }}><m.icon className="size-3.5" /></span>
        <UrgencyBadge urgency={r.priority} />
        <span className="text-xs text-dim">{r.department}</span>
        <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-dim"><Lightbulb className="size-3" />{r.source === 'backend' ? 'Backend recommendation' : 'Rule-based suggestion'}</span>
      </div>
      <h3 className="mt-3 font-semibold">{r.title}</h3>
      <dl className="mt-3 space-y-2.5 text-sm">
        <div><dt className="kicker">Reason</dt><dd className="mt-0.5 text-muted">{r.reason}</dd></div>
        <div><dt className="kicker">Suggested action</dt><dd className="mt-0.5">{r.action}</dd></div>
        {!compact && (
          <div>
            <dt className="kicker">Related petitions ({r.related.length})</dt>
            <dd className="mt-1 flex flex-wrap gap-1.5">
              {r.related.slice(0, 8).map((ref) => <Link key={ref} to={`/admin/petitions/${ref}`} className="rounded-md border border-line-2 px-1.5 py-0.5 font-mono text-[11px] text-cyan hover:border-cyan/50">{ref}</Link>)}
              {r.related.length > 8 && <span className="text-xs text-dim">+{r.related.length - 8} more</span>}
            </dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <span className={clsx('inline-flex items-center gap-1.5 text-xs', r.requires_approval ? 'text-med' : 'text-muted')}>
          <ShieldQuestion className="size-3.5" />{r.requires_approval ? 'Requires human approval' : 'Informational'}
        </span>
        {onDecide && (
          <div className="ml-auto flex gap-2">
            {decision ? (
              <span className={clsx('inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs', decision === 'approved' ? 'bg-ok/10 text-ok' : 'bg-white/5 text-muted')}>
                {decision === 'approved' ? <><Check className="size-3.5" /> Approved for action</> : <><X className="size-3.5" /> Dismissed</>}
              </span>
            ) : (
              <>
                <button onClick={() => onDecide('dismissed')} className="btn btn-quiet btn-sm">Dismiss</button>
                <button onClick={() => onDecide('approved')} className="btn btn-ghost btn-sm hover:!border-ok/50 hover:!text-ok"><Check className="size-3.5" /> Approve</button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
