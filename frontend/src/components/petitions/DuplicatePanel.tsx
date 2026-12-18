import clsx from 'clsx'
import { motion } from 'framer-motion'
import { Check, GitMerge, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
import type { DuplicateDecision, DuplicateMatch, Petition } from '../../types/petition'
import { fmtDate } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'
import { DemoTag, DepartmentBadge, StatusBadge } from '../ui/Badges'
import { ErrorState, Skeleton } from '../ui/States'

function tone(s: number) {
  if (s >= 0.8) return { color: '#FF5D6C', label: 'Likely same incident' }
  if (s >= 0.6) return { color: '#F5C84C', label: 'Closely related' }
  return { color: '#7F92A8', label: 'Related' }
}

/** Radial relationship graph: the current petition in the centre, matches around it. */
function RelationGraph({ p, matches, decisions }: { p: Petition; matches: DuplicateMatch[]; decisions: Record<string, DuplicateDecision> }) {
  const navigate = useNavigate()
  const W = 520, H = 280, cx = W / 2, cy = H / 2 + 6
  const n = matches.length
  const nodes = matches.map((m, i) => {
    const a = (-Math.PI / 2) + (i / n) * Math.PI * 2 + (n === 1 ? Math.PI / 2 : 0)
    const dist = 70 + (1 - m.similarity) * 120
    return { m, x: cx + Math.cos(a) * dist * 1.7, y: cy + Math.sin(a) * dist * 0.8 }
  })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${n} similar petitions connected to ${p.reference_code}`}>
      {nodes.map(({ m, x, y }, i) => {
        const t = tone(m.similarity)
        const rejected = decisions[m.reference_code] === 'rejected'
        return (
          <g key={m.reference_code}>
            <motion.line x1={cx} y1={cy} x2={x} y2={y} stroke={t.color} strokeOpacity={rejected ? 0.15 : 0.35 + m.similarity * 0.5} strokeWidth={1 + m.similarity * 3}
              strokeDasharray={rejected ? '4 5' : undefined} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.1 + i * 0.08, duration: 0.5 }} />
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 + i * 0.08 }}>
              <rect x={(cx + x) / 2 - 18} y={(cy + y) / 2 - 9} width="36" height="18" rx="9" className="fill-bg" stroke={t.color} strokeOpacity=".5" />
              <text x={(cx + x) / 2} y={(cy + y) / 2 + 4} textAnchor="middle" fill={t.color} fontSize="10" fontFamily="JetBrains Mono">{Math.round(m.similarity * 100)}%</text>
            </motion.g>
            <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: rejected ? 0.4 : 1 }} transition={{ delay: 0.2 + i * 0.08, type: 'spring' }} style={{ originX: `${x}px`, originY: `${y}px` }}
              className="cursor-pointer" onClick={() => navigate(`/admin/petitions/${m.reference_code}`)}>
              <circle cx={x} cy={y} r="18" className="fill-card" stroke={m.department ? DEPT_META[m.department].color : '#5F748C'} strokeWidth="1.5" />
              {decisions[m.reference_code] === 'confirmed' && <circle cx={x} cy={y} r="22" fill="none" stroke="#3DDC97" strokeWidth="1.5" strokeDasharray="3 3" />}
              <text x={x} y={y < cy - 10 ? y - 25 : y + 32} textAnchor="middle" className="fill-muted" fontSize="9.5" fontFamily="JetBrains Mono">{m.reference_code}</text>
              <text x={x} y={y + 3.5} textAnchor="middle" className="fill-fg" fontSize="10" fontWeight="600">{i + 1}</text>
            </motion.g>
          </g>
        )
      })}
      <circle cx={cx} cy={cy} r="34" fill="url(#dup-glow)" />
      <defs><radialGradient id="dup-glow"><stop offset="0" stopColor="#2E9E75" stopOpacity=".35" /><stop offset="1" stopColor="#2E9E75" stopOpacity="0" /></radialGradient></defs>
      <circle cx={cx} cy={cy} r="24" className="fill-bg-2 stroke-cyan" strokeWidth="2" />
      <text x={cx} y={cy + 4} textAnchor="middle" className="fill-cyan" fontSize="10" fontWeight="600">THIS</text>
    </svg>
  )
}

export function DuplicatePanel({ p, matches, loading, error, onRetry, onDecide, busy, showBanner = true }: {
  p: Petition; matches: DuplicateMatch[] | null; loading: boolean; error: string | null; onRetry: () => void
  onDecide: (m: DuplicateMatch, d: DuplicateDecision) => void; busy: string | null; showBanner?: boolean
}) {
  const decisions = p.review?.duplicate_decisions ?? {}
  const strong = matches?.filter((m) => m.similarity >= 0.8 && decisions[m.reference_code] !== 'rejected').length ?? 0
  return (
    <section className="panel overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
        <GitMerge className="size-4 text-cyan" />
        <h2 className="text-[15px] font-semibold">Similar & duplicate petitions</h2>
        {IS_MOCK ? <DemoTag label="Demo similarity" title="Demo mode uses keyword overlap and distance." /> : <span className="text-xs text-muted">{p.matching_method === 'minilm' ? 'Multilingual MiniLM' : p.matching_method === 'tfidf' ? 'Local TF-IDF' : 'Similarity'} matches for review</span>}
        {matches && <span className="ml-auto text-xs text-muted">{matches.length} match{matches.length === 1 ? '' : 'es'}</span>}
      </header>
      {loading ? (
        <div className="space-y-3 p-5"><Skeleton className="h-48" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} compact />
      ) : !matches?.length ? (
        <p className="px-5 py-10 text-center text-sm text-muted">No similar petitions were found. This appears to be a new issue.</p>
      ) : (
        <>
          {showBanner && strong > 0 && (
            <div className="flex items-start gap-3 border-b border-crit/20 bg-crit/[0.07] px-5 py-3 text-sm">
              <GitMerge className="mt-0.5 size-4 shrink-0 text-crit" />
              <p><span className="font-medium text-fg">These complaints may describe the same incident.</span> <span className="text-muted">{strong} petition{strong > 1 ? 's have' : ' has'} ≥80% similarity. Confirm to group them, or mark them as not duplicates.</span></p>
            </div>
          )}
          <div className="border-b border-line bg-bg-2/40 px-3 py-2"><RelationGraph p={p} matches={matches} decisions={decisions} /></div>
          <ul className="divide-y divide-line">
            {matches.map((m, i) => {
              const t = tone(m.similarity)
              const d = decisions[m.reference_code]
              return (
                <li key={m.reference_code} className={clsx('px-5 py-4', d === 'rejected' && 'opacity-60')}>
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                          <span className="grid size-5 place-items-center rounded-full bg-tint/5 font-mono text-[10px]">{i + 1}</span>
                          <Link to={`/admin/petitions/${m.reference_code}`} className="font-mono text-cyan hover:underline">{m.reference_code}</Link>
                          {m.location_name && <span className="text-dim">{m.location_name}</span>}
                          {m.created_at && <span className="text-dim">· {fmtDate(m.created_at)}</span>}
                        </div>
                        <p className="mt-1 text-sm font-medium">{m.summary}</p>
                      </div>
                      <div className="w-full shrink-0 sm:w-36">
                        <div className="flex justify-between text-[11px]"><span style={{ color: t.color }}>{t.label}</span><span className="font-mono font-medium">{Math.round(m.similarity * 100)}%</span></div>
                        <div className="mt-1 h-1.5 rounded-full bg-tint/5"><motion.div initial={{ width: 0 }} animate={{ width: `${m.similarity * 100}%` }} transition={{ duration: 0.6 }} className="h-full rounded-full" style={{ background: t.color }} /></div>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <DepartmentBadge department={m.department} muted />
                      {m.status && <StatusBadge status={m.status} />}
                      <div className="ml-auto flex gap-2">
                        {d === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-ok/30 bg-ok/10 px-2.5 py-1.5 text-xs text-ok"><Check className="size-3.5" /> Confirmed duplicate</span>
                        ) : d === 'rejected' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line-2 px-2.5 py-1.5 text-xs text-muted"><X className="size-3.5" /> Not a duplicate</span>
                        ) : (
                          <>
                            <button disabled={!!busy} onClick={() => onDecide(m, 'rejected')} className="btn btn-quiet btn-sm"><X className="size-3.5" /> Not duplicate</button>
                            <button disabled={!!busy} onClick={() => onDecide(m, 'confirmed')} className="btn btn-ghost btn-sm hover:!border-ok/50 hover:!text-ok"><Check className="size-3.5" /> Confirm duplicate</button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
