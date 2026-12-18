import clsx from 'clsx'
import { ArrowRight, ArrowUpRight, Bot, CheckCheck, Clock, GitMerge, ImageIcon, MapPin, TriangleAlert, UserPlus } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import type { useQuickActions } from '../../hooks/useQuickActions'
import { STATUSES, type Petition } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { fmtRemaining, slaInfo } from '../../utils/sla'
import { DepartmentBadge, StatusBadge, UrgencyBadge } from '../ui/Badges'

/** Queue card: reference, department, urgency, status, summary, reason, SLA and quick actions. */
export function TriageCard({ p, actions, i = 0, compact }: { p: Petition; actions?: ReturnType<typeof useQuickActions>; i?: number; compact?: boolean }) {
  const u = officialUrgency(p)
  const sla = slaInfo(p)
  const d = officialDepartment(p)
  const busy = actions?.busy === p.reference_code
  const next = STATUSES[Math.min(STATUSES.indexOf(p.status) + 1, STATUSES.length - 1)]
  return (
    <motion.article initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i, 10) * 0.02 }}
      data-overdue={sla.overdue || undefined}
      className="group relative border-b border-line py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/admin/petitions/${p.reference_code}`} className="font-mono text-sm font-semibold underline-offset-4 hover:underline">{p.reference_code}</Link>
        <DepartmentBadge department={d} />
        <UrgencyBadge urgency={u} />
        <span className="ml-auto"><StatusBadge status={p.status} /></span>
      </div>
      <Link to={`/admin/petitions/${p.reference_code}`} className="mt-2.5 block text-[16px] leading-snug font-semibold underline-offset-4 hover:underline" dir="auto">{p.summary}</Link>
      {!compact && <p className="mt-1 line-clamp-2 text-sm text-muted"><span className="text-dim">Reason:</span> {p.urgency_reason}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-dim">
        <span className="inline-flex items-center gap-1"><MapPin className="size-3" />{p.location_name?.split(',')[0]}</span>
        <span className="inline-flex items-center gap-1"><Clock className="size-3" />{timeAgo(p.created_at)}</span>
        <span className={clsx('inline-flex items-center gap-1 font-medium', sla.overdue ? 'font-semibold text-fg' : sla.nearing ? 'text-fg' : 'text-muted')}>{sla.overdue && <TriangleAlert className="size-3" />}SLA {fmtRemaining(sla.remainingH)}</span>
        {(p.duplicate_count ?? 0) > 0 && <span className="inline-flex items-center gap-1 text-muted"><GitMerge className="size-3" />{p.duplicate_count} similar</span>}
        {(p.evidence?.length ?? 0) > 0 && <span className="inline-flex items-center gap-1"><ImageIcon className="size-3" />{p.evidence!.length}</span>}
        {p.language && p.language !== 'en' && <span className="tag tag-out">{p.language}</span>}
        <span className={clsx('inline-flex items-center gap-1', p.assignee ? 'text-muted' : 'font-medium text-fg')}><UserPlus className="size-3" />{p.assignee ?? 'Unassigned'}</span>
      </div>
      {actions && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {p.status === 'Submitted' && p.department && <button disabled={busy} onClick={() => actions.acceptAI(p)} className="btn btn-ghost btn-sm"><Bot className="size-3.5" />Accept AI</button>}
          {!p.assignee && d && (
            <select aria-label={`Assign ${p.reference_code}`} disabled={busy} value="" onChange={(e) => e.target.value && actions.assign(p, e.target.value)} className="field h-8 w-auto py-0 pr-8 text-xs">
              <option value="">Assign team…</option>
              {[1, 2, 3, 4, 5].map((z) => <option key={z}>{`${d} field team, Zone ${z}`}</option>)}
            </select>
          )}
          {u !== 'Critical' && <button disabled={busy} onClick={() => actions.escalate(p)} className="btn btn-quiet btn-sm"><TriangleAlert className="size-3.5" />Escalate</button>}
          {p.status !== 'Closed' && <button disabled={busy} onClick={() => actions.advance(p)} className="btn btn-ghost btn-sm"><CheckCheck className="size-3.5" />{next} <ArrowRight className="size-3" /></button>}
          <Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-quiet btn-sm ml-auto">Open <ArrowUpRight className="size-3.5" /></Link>
        </div>
      )}
    </motion.article>
  )
}
