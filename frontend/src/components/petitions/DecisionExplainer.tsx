import { Fragment } from 'react'
import { Highlighter, Info } from 'lucide-react'
import type { Petition } from '../../types/petition'
import { officialUrgency } from '../../utils/analytics'
import { explainDecision } from '../../utils/explain'
import { DEPT_META, URGENCY_META } from '../../utils/meta'
import { UrgencyBadge } from '../ui/Badges'

/** "Why this decision": the words in the petition that support its department and urgency. */
export function DecisionExplainer({ p }: { p: Petition }) {
  const x = explainDecision(p)
  const conf = p.department_confidence
  const dept = p.department
  const top = x.departments[0]
  const segments: { text: string; mark?: (typeof x.marks)[number] }[] = []
  let i = 0
  for (const m of x.marks) {
    if (m.start > i) segments.push({ text: x.text.slice(i, m.start) })
    segments.push({ text: x.text.slice(m.start, m.end), mark: m })
    i = m.end
  }
  if (i < x.text.length) segments.push({ text: x.text.slice(i) })

  return (
    <section className="panel overflow-hidden" data-tour="explain">
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
        <Highlighter className="size-4 text-fg" />
        <h2 className="text-[15px] font-semibold">Why this decision</h2>
        <span className="ml-auto text-[12px] text-dim">{p.simulated ? 'Exact words used by the demo rules' : 'Supporting words, browser keyword check'}</span>
      </header>
      <div className="space-y-5 p-5">
        <div>
          <p className="field-label mb-2">{x.usedTranslation ? 'English translation, with key words highlighted' : 'Petition text, with key words highlighted'}</p>
          <p className="rounded-xl border border-line bg-bg-2/50 p-4 leading-relaxed" dir="auto">
            {segments.map((s, k) => s.mark ? (
              <mark key={k} title={s.mark.kind === 'urgency' ? `${s.mark.level} urgency signal` : `${s.mark.department} keyword`}
                className="rounded px-0.5 font-medium text-fg"
                style={{ background: `color-mix(in srgb, ${s.mark.kind === 'urgency' ? URGENCY_META[s.mark.level].color : DEPT_META[s.mark.department].color} 26%, transparent)`, boxShadow: `inset 0 -2px 0 ${s.mark.kind === 'urgency' ? URGENCY_META[s.mark.level].color : DEPT_META[s.mark.department].color}` }}>{s.text}</mark>
            ) : <Fragment key={k}>{s.text}</Fragment>)}
          </p>
          {!x.marks.length && <p className="mt-2 text-xs text-dim">No department or urgency keywords found{p.language && p.language !== 'en' && !p.translated_text ? ' (no English translation available to check)' : ''}. The decision rests on the officer's review or on signals this check does not see.</p>}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <p className="field-label">Department</p>
            {dept ? (
              <>
                <div className="mt-2 flex items-center justify-between text-sm"><span className="flex items-center gap-1.5 font-semibold" style={{ color: DEPT_META[dept].color }}>{(() => { const I = DEPT_META[dept].icon; return <I className="size-4" /> })()}{dept}</span><span className="tabular-nums text-xs">{conf != null ? `${Math.round(conf * 100)}%` : 'no score'}</span></div>
                <div className="mt-1.5 h-2 rounded-full bg-tint/10"><div className="h-full rounded-full" style={{ width: `${(conf ?? 0) * 100}%`, background: DEPT_META[dept].color }} /></div>
                <p className="mt-2 text-xs text-muted">{x.departments.find((d) => d.department === dept)?.hits.length ? <>Supported by: {x.departments.find((d) => d.department === dept)!.hits.map((h) => <span key={h} className="mr-1 rounded bg-tint/[0.07] px-1.5 py-0.5 tabular-nums text-[12px]">{h.trim()}</span>)}</> : 'No matching keywords for this department in the text.'}</p>
                <p className="mt-2 text-xs text-dim">Runner-up: {x.runnerUp ? <span style={{ color: DEPT_META[x.runnerUp].color }}>{x.runnerUp} ({x.departments.find((d) => d.department === x.runnerUp)!.hits.length} keyword{x.departments.find((d) => d.department === x.runnerUp)!.hits.length > 1 ? 's' : ''})</span> : 'none: no other department matched'}</p>
                {top && top.department !== dept && <p className="mt-2 flex items-start gap-1.5 text-xs text-med"><Info className="mt-0.5 size-3.5 shrink-0" />More keywords point to {top.department}. Worth a second look before confirming.</p>}
              </>
            ) : <p className="mt-2 text-sm text-muted">Not classified. An officer must choose the department.</p>}
          </div>
          <div className="rounded-xl border border-line p-4">
            <p className="field-label">Urgency</p>
            <div className="mt-2"><UrgencyBadge urgency={officialUrgency(p)} /></div>
            {x.urgencyHits.length ? (
              <ul className="mt-2 space-y-1 text-xs text-muted">
                {x.urgencyHits.map((u) => <li key={u.level}><span className="font-medium" style={{ color: URGENCY_META[u.level].color }}>{u.level} signals:</span> {u.words.map((w) => <span key={w} className="mr-1 rounded bg-tint/[0.07] px-1.5 py-0.5 tabular-nums text-[12px]">{w.trim()}</span>)}</li>)}
              </ul>
            ) : <p className="mt-2 text-xs text-muted">No urgency trigger words. The level comes from the reason below or an officer's decision.</p>}
            <p className="mt-2 text-xs text-dim">Reason given: {p.urgency_reason}</p>
          </div>
        </div>
        <p className="text-[12px] text-dim">This check highlights words that support the suggestion so officers can verify it quickly. {p.simulated ? 'In demo mode these keyword rules are the whole classifier.' : 'The backend model may also use signals not shown here.'} Officers make the final decision.</p>
      </div>
    </section>
  )
}
