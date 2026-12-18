import { BarChart3, CheckCircle2, Clock, ShieldCheck, Star, Timer } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendArea } from '../../components/charts/Charts'
import { DemoTag } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Petition } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency, timeSeries } from '../../utils/analytics'
import { DEPT_META } from '../../utils/meta'
import { DEMO_SLA_HOURS } from '../../utils/sla'

const H = 3_600_000
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const daysToResolve = (p: Petition) => (new Date(p.resolved_at!).getTime() - new Date(p.created_at).getTime()) / H / 24
const onTime = (p: Petition) => {
  const urgency = officialUrgency(p)
  return urgency !== 'Unassessed' && daysToResolve(p) * 24 <= DEMO_SLA_HOURS[urgency]
}

/** Public, aggregate-only view of how petitions are handled. No names, addresses or petition text. */
export default function Transparency() {
  const { t } = useTranslation()
  const { allPetitions: ps, loading } = usePetitions()
  const s = useMemo(() => {
    const done = ps.filter((p) => !isOpen(p) && p.resolved_at)
    const crit = done.filter((p) => officialUrgency(p) === 'Critical')
    const rated = ps.filter((p) => p.feedback?.rating != null)
    const depts = DEPARTMENTS.map((d) => {
      const list = ps.filter((p) => officialDepartment(p) === d)
      const fin = list.filter((p) => !isOpen(p) && p.resolved_at)
      const assessed = fin.filter((p) => officialUrgency(p) !== 'Unassessed')
      return { d, total: list.length, resolvedPct: list.length ? Math.round((fin.length / list.length) * 100) : 0, median: median(fin.map(daysToResolve)), onTimePct: assessed.length ? Math.round((assessed.filter(onTime).length / assessed.length) * 100) : null }
    })
    const cats = new Map<string, number>()
    ps.forEach((p) => p.category && cats.set(p.category, (cats.get(p.category) ?? 0) + 1))
    const areas = new Map<string, { n: number; done: number }>()
    ps.forEach((p) => { const a = p.location_name?.split(',')[0]; if (!a) return; const x = areas.get(a) ?? { n: 0, done: 0 }; x.n++; if (!isOpen(p)) x.done++; areas.set(a, x) })
    return {
      total: ps.length,
      resolvedPct: ps.length ? Math.round((done.length / ps.length) * 100) : 0,
      median: median(done.map(daysToResolve)),
      critOnTime: crit.length ? Math.round((crit.filter(onTime).length / crit.length) * 100) : null,
      rating: rated.length ? rated.reduce((n, p) => n + p.feedback!.rating!, 0) / rated.length : null,
      rated: rated.length,
      depts,
      cats: [...cats].sort((a, b) => b[1] - a[1]).slice(0, 8),
      areas: [...areas].sort((a, b) => b[1].n - a[1].n).slice(0, 8),
    }
  }, [ps])
  const fmtD = (v: number | null) => (v == null ? '—' : `${Math.round(v * 10) / 10} ${t('transparency.days')}`)

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6">
      <p className="eyebrow">{t('nav.transparency')}</p>
      <h1 className="mt-1.5 text-3xl font-semibold sm:text-4xl">{t('transparency.title')}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t('transparency.lead')}</p>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-dim"><ShieldCheck className="size-4 text-ok" />{t('transparency.privacy')} {IS_MOCK && <DemoTag label={t('transparency.demo')} />}</p>

      {loading && !ps.length ? <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-[10px]" />)}</div> : (
        <>
          <div data-tour="transparency" className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              { icon: BarChart3, label: t('transparency.received'), value: String(s.total) },
              { icon: CheckCircle2, label: t('transparency.resolved'), value: `${s.resolvedPct}%` },
              { icon: Clock, label: t('transparency.median'), value: fmtD(s.median) },
              { icon: Timer, label: t('transparency.critOnTime'), value: s.critOnTime == null ? '—' : `${s.critOnTime}%` },
              { icon: Star, label: t('transparency.rating'), value: s.rating == null ? '—' : `${s.rating.toFixed(1)} / 5`, hint: s.rating == null ? t('transparency.noRatings') : t('transparency.ratings', { n: s.rated }) },
            ].map((k) => (
              <div key={k.label} className="panel p-4">
                <div className="flex items-start justify-between gap-2"><span className="text-[13px] font-medium text-muted">{k.label}</span><k.icon className="size-[18px] text-cyan" /></div>
                <p className="mt-2 font-display text-[28px] leading-none font-bold">{k.value}</p>
                {k.hint && <p className="mt-2 text-xs text-dim">{k.hint}</p>}
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-semibold">{t('transparency.byDept')}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {s.depts.map((x) => { const M = DEPT_META[x.d]; return (
              <div key={x.d} className="panel p-4">
                <p className="flex items-center gap-2 font-semibold" style={{ color: M.color }}><M.icon className="size-4" />{t(`dept.${x.d}`, x.d)}</p>
                <div className="mt-3 h-2 rounded-full bg-tint/10"><div className="h-full rounded-full" style={{ width: `${x.resolvedPct}%`, background: M.color }} /></div>
                <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-sm">
                  <dt className="text-dim">{t('transparency.received')}</dt><dd className="text-right font-medium tabular-nums">{x.total}</dd>
                  <dt className="text-dim">{t('transparency.resolved')}</dt><dd className="text-right font-medium tabular-nums">{x.resolvedPct}%</dd>
                  <dt className="text-dim">{t('transparency.median')}</dt><dd className="text-right font-medium tabular-nums">{fmtD(x.median)}</dd>
                  <dt className="text-dim">{t('transparency.onTime')}</dt><dd className="text-right font-medium tabular-nums">{x.onTimePct == null ? '—' : `${x.onTimePct}%`}</dd>
                </dl>
              </div>
            ) })}
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <div className="panel p-5">
              <h2 className="font-semibold">{t('transparency.trend')}</h2>
              <p className="mb-3 text-xs text-dim">{t('transparency.trendHint')}</p>
              <TrendArea data={timeSeries(ps, 90, 'week')} />
            </div>
            <div className="panel p-5">
              <h2 className="font-semibold">{t('transparency.topIssues')}</h2>
              <ul className="mt-3 space-y-2">
                {s.cats.map(([c, n]) => <li key={c} className="flex items-center gap-3 text-sm"><span className="w-40 truncate text-muted">{c}</span><span className="h-2 flex-1 rounded-full bg-tint/10"><span className="block h-full rounded-full bg-cyan" style={{ width: `${(n / (s.cats[0]?.[1] || 1)) * 100}%` }} /></span><span className="w-6 text-right tabular-nums">{n}</span></li>)}
              </ul>
              <h2 className="mt-6 font-semibold">{t('transparency.areas')}</h2>
              <ul className="mt-3 space-y-1.5 text-sm">
                {s.areas.map(([a, v]) => <li key={a} className="flex justify-between gap-3"><span className="text-muted">{a}</span><span className="tabular-nums">{v.n}, <span className="text-ok">{Math.round((v.done / v.n) * 100)}% {t('transparency.resolvedShort')}</span></span></li>)}
              </ul>
            </div>
          </div>
          <p className="mt-6 text-xs text-dim">{t('transparency.note', { c: DEMO_SLA_HOURS.Critical })}</p>
        </>
      )}
    </div>
  )
}
