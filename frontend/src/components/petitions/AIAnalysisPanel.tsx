import { motion } from 'framer-motion'
import { Building2, Gauge, MessageSquareQuote, Sparkles } from 'lucide-react'
import { IS_MOCK } from '../../services/config'
import type { Petition } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'
import { DemoTag, UrgencyBadge } from '../ui/Badges'
import { Skeleton } from '../ui/States'

function ConfidenceRing({ value, color }: { value: number; color: string }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 64 64" className="size-16 -rotate-90">
      <circle cx="32" cy="32" r={r} fill="none" stroke="rgba(146,164,184,0.12)" strokeWidth="6" />
      <motion.circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value) }} transition={{ duration: 0.9, ease: 'easeOut' }} />
      <text x="32" y="36" textAnchor="middle" transform="rotate(90 32 32)" className="fill-fg" fontSize="14" fontWeight="600" fontFamily="Space Grotesk">{Math.round(value * 100)}%</text>
    </svg>
  )
}

/** The AI's suggestions, always presented as suggestions (never as official decisions). */
export function AIAnalysisPanel({ p, loading, nextAction }: { p: Petition | null; loading?: boolean; nextAction?: { text: string; source: string } | null }) {
  const source = !p ? null : p.simulated ? { label: 'Demo simulation · rule-based', tip: 'Keyword rules in the browser (demo mode), not the CivicPulse AI model.' } : IS_MOCK ? { label: 'Synthetic record', tip: 'Hand-written demo data, not model output.' } : null
  return (
    <section className="panel relative overflow-hidden">
      <div className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-cyan/10 blur-3xl" />
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
        <Sparkles className="size-4 text-cyan" />
        <h2 className="text-[15px] font-semibold">AI analysis</h2>
        <span className="rounded-md bg-cyan/10 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-cyan uppercase">Suggestion</span>
        {source ? <DemoTag label={source.label} title={source.tip} /> : p && <span className="rounded-md bg-ok/10 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-ok uppercase">Backend analysis</span>}
        <span className="ml-auto text-[11px] text-dim">Requires officer confirmation</span>
      </header>
      {loading || !p ? (
        <div className="space-y-4 p-5"><Skeleton className="h-5 w-3/4" /><div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-24" /><Skeleton className="h-24" /></div><Skeleton className="h-12" /></div>
      ) : (
        <div className="relative space-y-5 p-5">
          <div>
            <p className="kicker flex items-center gap-1.5"><MessageSquareQuote className="size-3" /> One-line summary</p>
            <p className="mt-1.5 text-lg leading-snug font-medium">{p.summary}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-4 rounded-xl border border-line bg-bg-2/60 p-4">
              {p.department && p.department_confidence != null ? <ConfidenceRing value={p.department_confidence} color={DEPT_META[p.department].color} /> : <div className="grid size-16 place-items-center rounded-full border border-dashed border-line-2 text-xs text-dim">n/a</div>}
              <div>
                <p className="kicker flex items-center gap-1.5"><Building2 className="size-3" /> Predicted department</p>
                <p className="mt-1 flex items-center gap-2 font-display text-xl font-semibold" style={{ color: p.department ? DEPT_META[p.department].color : undefined }}>
                  {p.department ? <>{(() => { const I = DEPT_META[p.department].icon; return <I className="size-5" /> })()}{p.department}</> : <span className="text-dim">Unclassified</span>}
                </p>
                <p className="text-xs text-dim">{p.department_confidence != null ? 'Classifier confidence' : p.analysis_method === 'tfidf_logistic' ? 'TF-IDF + logistic regression' : p.analysis_method === 'manual_review' ? 'Officer routing required' : p.analysis_method ? 'Rule-based routing' : 'No confidence score provided'}</p>
              </div>
            </div>
            <div className="rounded-xl border border-line bg-bg-2/60 p-4">
              <p className="kicker flex items-center gap-1.5"><Gauge className="size-3" /> Urgency level</p>
              <div className="mt-2"><UrgencyBadge urgency={p.urgency} size="lg" /></div>
              <p className="mt-2 text-xs text-dim">Critical → High → Medium → Low</p>
            </div>
          </div>
          <div className="rounded-xl border-l-2 border-cyan/60 bg-cyan/[0.04] py-3 pr-4 pl-4">
            <p className="kicker">Why this urgency · rules</p>
            <p className="mt-1 text-sm leading-relaxed text-fg/90">{p.urgency_reason || 'Unavailable: no explanation was provided by the backend.'}</p>
          </div>
          <div className="rounded-xl border border-line bg-bg-2/60 p-4">
            <p className="kicker">Suggested next action</p>
            {nextAction ? <><p className="mt-1 text-sm">{nextAction.text}</p><p className="mt-1 text-[11px] text-dim">Source: {nextAction.source}</p></> : <p className="mt-1 text-sm text-muted">Unavailable for this petition.</p>}
          </div>
        </div>
      )}
    </section>
  )
}
