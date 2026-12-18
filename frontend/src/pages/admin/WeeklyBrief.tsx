import { ArrowDownRight, ArrowUpRight, Minus, Printer } from 'lucide-react'
import { useMemo } from 'react'
import { DemoTag } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS } from '../../types/petition'
import { hotspots, isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate } from '../../utils/format'
import { DEPT_META, URGENCY_META } from '../../utils/meta'
import { buildRecommendations } from '../../utils/recommendations'
import { escalationOf, fmtRemaining, slaInfo } from '../../utils/sla'

const D = 86_400_000

function Delta({ now, prev, good = 'up' }: { now: number; prev: number; good?: 'up' | 'down' }) {
  const d = now - prev
  if (!d) return <span className="inline-flex items-center text-xs text-dim"><Minus className="size-3" />same</span>
  const better = good === 'up' ? d > 0 : d < 0
  const Icon = d > 0 ? ArrowUpRight : ArrowDownRight
  return <span className={`inline-flex items-center text-xs ${better ? 'text-ok' : 'text-crit'}`}><Icon className="size-3" />{d > 0 ? '+' : ''}{d} vs last week</span>
}

/** One-page weekly summary for officials. Print or save as PDF from the browser. */
export default function WeeklyBrief() {
  const { petitions: ps, loading } = usePetitions()
  const { settings } = useSettings()
  const now = Date.now()
  const b = useMemo(() => {
    const inWeek = (iso: string | null | undefined, w: number) => { if (!iso) return false; const t = new Date(iso).getTime(); return t > now - (w + 1) * 7 * D && t <= now - w * 7 * D }
    const recv = [0, 1].map((w) => ps.filter((p) => inWeek(p.created_at, w)).length)
    const res = [0, 1].map((w) => ps.filter((p) => inWeek(p.resolved_at, w)).length)
    const open = ps.filter(isOpen)
    return {
      recv, res,
      open: open.length,
      overdue: open.filter((p) => slaInfo(p).overdue).length,
      escalated: open.filter((p) => escalationOf(p)).length,
      critical: open.filter((p) => officialUrgency(p) === 'Critical').sort((a, z) => slaInfo(a).remainingH - slaInfo(z).remainingH).slice(0, 8),
      depts: DEPARTMENTS.map((d) => { const l = ps.filter((p) => officialDepartment(p) === d); return { d, recv: l.filter((p) => inWeek(p.created_at, 0)).length, res: l.filter((p) => inWeek(p.resolved_at, 0)).length, open: l.filter(isOpen).length, overdue: l.filter((p) => isOpen(p) && slaInfo(p).overdue).length } }),
      hot: hotspots(ps).slice(0, 5),
      recs: buildRecommendations(ps).slice(0, 5),
    }
  }, [ps, now])

  if (loading && !ps.length) return <Skeleton className="h-[600px] rounded-2xl" />

  return (
    <div className="mx-auto max-w-4xl">
      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <p className="text-sm text-muted">A one-page summary for officials. Use Print and choose “Save as PDF” to share it.</p>
        <button onClick={() => window.print()} className="btn btn-primary btn-sm ml-auto"><Printer className="size-4" /> Print / Save as PDF</button>
      </div>
      <article data-tour="brief" className="print-sheet panel space-y-6 p-6 sm:p-8">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="eyebrow">CivicPulse AI · Weekly brief</p>
            <h1 className="mt-1 text-2xl font-bold">Municipal grievance summary</h1>
            <p className="text-sm text-muted">{fmtDate(new Date(now - 7 * D).toISOString())} – {fmtDate(new Date(now).toISOString())} · prepared for {settings.name}{settings.demoRole === 'officer' && settings.demoDepartment ? ` (${settings.demoDepartment})` : ''}</p>
          </div>
          {IS_MOCK && <DemoTag label="Synthetic demo data" />}
        </header>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { l: 'Received', v: b.recv[0], d: <Delta now={b.recv[0]} prev={b.recv[1]} good="down" /> },
            { l: 'Resolved', v: b.res[0], d: <Delta now={b.res[0]} prev={b.res[1]} /> },
            { l: 'Open now', v: b.open },
            { l: 'Past target', v: b.overdue },
            { l: 'Escalated', v: b.escalated },
          ].map((k) => <div key={k.l} className="rounded-xl border border-line p-3"><p className="text-xs text-dim">{k.l}</p><p className="font-display text-2xl font-bold tabular-nums">{k.v}</p>{k.d}</div>)}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Departments this week</h2>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-[11px] tracking-wider text-dim uppercase"><th className="py-2">Department</th><th>Received</th><th>Resolved</th><th>Open</th><th>Past target</th></tr></thead>
            <tbody className="divide-y divide-line">{b.depts.map((r) => <tr key={r.d}><td className="py-2"><span className="flex items-center gap-2">{(() => { const I = DEPT_META[r.d].icon; return <I className="size-4" style={{ color: DEPT_META[r.d].color }} /> })()}{r.d}</span></td><td className="tabular-nums">{r.recv}</td><td className="tabular-nums">{r.res}</td><td className="tabular-nums">{r.open}</td><td className={`tabular-nums ${r.overdue ? 'font-semibold text-crit' : ''}`}>{r.overdue}</td></tr>)}</tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 font-semibold">Critical petitions needing action</h2>
          {b.critical.length ? <ul className="divide-y divide-line text-sm">{b.critical.map((p) => <li key={p.reference_code} className="flex flex-wrap items-center gap-3 py-2"><span className="size-2 rounded-full" style={{ background: URGENCY_META.Critical.color }} /><span className="font-mono text-xs text-cyan">{p.reference_code}</span><span className="min-w-0 flex-1">{p.summary}</span><span className="text-xs text-dim">{p.location_name?.split(',')[0]}</span><span className={`text-xs ${slaInfo(p).overdue ? 'font-semibold text-crit' : 'text-dim'}`}>{fmtRemaining(slaInfo(p).remainingH)}</span></li>)}</ul> : <p className="text-sm text-muted">No open critical petitions.</p>}
        </section>

        <div className="grid gap-6 sm:grid-cols-2">
          <section>
            <h2 className="mb-2 font-semibold">Repeat-complaint hotspots</h2>
            {b.hot.length ? <ul className="space-y-1.5 text-sm">{b.hot.map((h) => <li key={h.key} className="flex justify-between gap-3"><span>{h.location_name} · {h.department}</span><span className="font-mono text-xs">{h.count}×</span></li>)}</ul> : <p className="text-sm text-muted">None this week.</p>}
          </section>
          <section>
            <h2 className="mb-2 font-semibold">Suggested actions <span className="text-xs font-normal text-dim">(need approval)</span></h2>
            {b.recs.length ? <ul className="list-disc space-y-1.5 pl-5 text-sm">{b.recs.map((r) => <li key={r.id}><span className="font-medium">{r.title}</span>{r.location_name ? ` · ${r.location_name}` : ''}</li>)}</ul> : <p className="text-sm text-muted">No pattern-based suggestions.</p>}
          </section>
        </div>
        <footer className="border-t border-line pt-3 text-[11px] text-dim">Generated by CivicPulse AI from {IS_MOCK ? 'the synthetic demo dataset' : 'live backend data'}. Targets are demo values. Suggested actions are recommendations, not actions taken.</footer>
      </article>
    </div>
  )
}
