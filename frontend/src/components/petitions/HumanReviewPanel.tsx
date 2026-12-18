import clsx from 'clsx'
import { ArrowRight, Bot, CheckCheck, Loader2, ShieldCheck, StickyNote, UserCheck } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useConfirm } from '../../context/ConfirmContext'
import { DEPARTMENTS, STATUSES, URGENCIES, type Department, type Petition, type ReviewInput, type Status, type Urgency } from '../../types/petition'
import { fmtDateTime } from '../../utils/format'
import { DepartmentBadge, StatusBadge, UrgencyBadge } from '../ui/Badges'

function Row({ label, ai, children, changed }: { label: string; ai: ReactNode; children: ReactNode; changed: boolean }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-3 border-b border-line py-3 last:border-0 sm:grid-cols-[84px_minmax(0,1fr)_auto_minmax(0,1.35fr)]">
      <span className="text-xs text-dim">{label}</span>
      <span className="flex items-center gap-2 text-sm"><Bot className="size-3.5 shrink-0 text-dim sm:hidden" />{ai}</span>
      <ArrowRight className="hidden size-3.5 text-dim sm:block" />
      <div className={clsx('col-span-2 rounded-xl sm:col-span-1', changed && 'ring-1 ring-cyan/40')}>{children}</div>
    </div>
  )
}

/**
 * Human-in-the-loop controls. The AI column is read-only; the official column is what
 * the officer decides. Nothing changes until the officer confirms.
 */
export function HumanReviewPanel({ p, onSave, saving }: { p: Petition; onSave: (input: ReviewInput, summary: string) => Promise<void>; saving: boolean }) {
  const confirm = useConfirm()
  const [dept, setDept] = useState<Department | ''>(p.review?.department ?? p.department ?? '')
  const [urg, setUrg] = useState<Urgency>(p.review?.urgency ?? p.urgency)
  const [status, setStatus] = useState<Status>(p.status)
  const [assignee, setAssignee] = useState(p.assignee ?? '')
  const [note, setNote] = useState('')

  useEffect(() => {
    setDept(p.review?.department ?? p.department ?? '')
    setUrg(p.review?.urgency ?? p.urgency)
    setStatus(p.status)
    setAssignee(p.assignee ?? '')
  }, [p])

  const officialDept = p.review?.department ?? p.department
  const officialUrg = p.review?.urgency ?? p.urgency
  const changes: string[] = []
  const input: ReviewInput = {}
  if (dept && dept !== officialDept) { input.department = dept; changes.push(`Department → ${dept}`) }
  if (urg !== officialUrg) { input.urgency = urg; changes.push(`Urgency → ${urg}`) }
  if (assignee && assignee !== (p.assignee ?? '')) { input.assignee = assignee; changes.push(`Assign → ${assignee}`); if (status === p.status && ['Submitted', 'Under Review'].includes(p.status)) input.status = 'Assigned' }
  if (status !== p.status) { input.status = status; changes.push(`Status → ${status}`) }
  if (note.trim()) { input.note = note.trim(); changes.push('Add internal note') }

  async function save() {
    if (!changes.length) return
    const ok = await confirm({
      title: 'Record official decision?',
      body: <><p>The following will be saved as your decision. The AI suggestion stays on record unchanged.</p><ul className="mt-3 list-disc space-y-1 pl-5 text-fg">{changes.map((c) => <li key={c}>{c}</li>)}</ul></>,
      confirmLabel: 'Save decision',
    })
    if (!ok) return
    await onSave(input, changes.join(', '))
    setNote('')
  }

  async function acceptAI() {
    const ok = await confirm({ title: 'Accept the AI suggestion?', body: `Department ${p.department ?? '—'} and urgency ${p.urgency} will be recorded as the official decision.`, confirmLabel: 'Accept suggestion' })
    if (!ok) return
    await onSave({ department: p.department ?? undefined, urgency: p.urgency, status: p.status === 'Submitted' ? 'Under Review' : undefined, note: 'AI suggestion accepted by officer.' }, 'AI suggestion accepted')
  }


  return (
    <section className="panel overflow-hidden">
      <header className="flex items-center gap-2 border-b border-line bg-gradient-to-r from-cyan/[0.08] to-transparent px-5 py-3.5">
        <ShieldCheck className="size-4 text-cyan" />
        <h2 className="text-[15px] font-semibold">Officer review</h2>
        {p.review?.reviewed_at ? <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-ok"><UserCheck className="size-3.5" /> Reviewed {fmtDateTime(p.review.reviewed_at)}</span> : <span className="ml-auto text-[11px] text-med">Awaiting review</span>}
      </header>
      <div className="p-5">
        <div className="mb-1 hidden grid-cols-[100px_1fr_auto_1fr] gap-3 text-[10px] tracking-wider text-dim uppercase sm:grid">
          <span /><span className="flex items-center gap-1"><Bot className="size-3" /> AI suggestion</span><span /><span className="flex items-center gap-1"><UserCheck className="size-3" /> Official decision</span>
        </div>
        <Row label="Department" ai={<DepartmentBadge department={p.department} muted />} changed={!!dept && dept !== officialDept}>
          <select aria-label="Official department" className="field py-2" value={dept} onChange={(e) => setDept(e.target.value as Department)}>
            {!dept && <option value="">Choose…</option>}
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </Row>
        <Row label="Urgency" ai={<UrgencyBadge urgency={p.urgency} />} changed={urg !== officialUrg}>
          <select aria-label="Official urgency" className="field py-2" value={urg} onChange={(e) => setUrg(e.target.value as Urgency)}>
            {URGENCIES.map((u) => <option key={u} disabled={u === 'Unassessed'}>{u}</option>)}
          </select>
        </Row>
        <Row label="Status" ai={<StatusBadge status={p.status} />} changed={status !== p.status}>
          <select aria-label="Status" className="field py-2" value={status} onChange={(e) => setStatus(e.target.value as Status)}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Row>

        <div className="grid grid-cols-[88px_1fr] items-center gap-3 border-b border-line py-3 sm:grid-cols-[84px_minmax(0,1fr)]">
          <span className="text-xs text-dim">Assign to</span>
          <select aria-label="Assign to team" className={clsx('field py-2', assignee !== (p.assignee ?? '') && 'ring-1 ring-cyan/40')} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
            <option value="">Unassigned</option>
            {(dept ? [dept] : DEPARTMENTS).flatMap((d) => [1, 2, 3, 4, 5].map((z) => `${d} field team · Zone ${z}`)).concat(p.assignee && !p.assignee.startsWith(dept || '#') ? [p.assignee] : []).map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>

        <label htmlFor="note" className="label mt-4 flex items-center gap-1.5"><StickyNote className="size-3.5" /> Internal note <span className="font-normal text-dim">(synthetic demo only, accessible via API)</span></label>
        <textarea id="note" rows={3} className="field resize-none" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Forwarded to Zone 3 water engineer; site visit tomorrow." />

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button onClick={save} disabled={!changes.length || saving} className="btn btn-primary flex-1">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <CheckCheck className="size-4" />}
            {changes.length ? `Save decision (${changes.length})` : 'No changes to save'}
          </button>
          {!p.review?.reviewed_at && p.department && <button onClick={acceptAI} disabled={saving} className="btn btn-ghost">Accept AI suggestion</button>}
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-dim">AI assists; it never closes, assigns or dismisses a petition on its own. Every change here is a human decision.</p>

        {(p.notes?.length ?? 0) > 0 && (
          <div className="mt-5 border-t border-line pt-4">
            <p className="kicker mb-2">Internal notes</p>
            <ul className="space-y-2.5">
              {[...p.notes!].reverse().map((n, i) => (
                <li key={i} className="rounded-xl bg-bg-2/60 p-3 text-sm">
                  <p>{n.text}</p>
                  <p className="mt-1 text-[11px] text-dim">{n.author} · {fmtDateTime(n.at)}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
