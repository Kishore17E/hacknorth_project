import { ChevronDown } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { TourButton } from '../../components/tour/DemoTour'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Petition } from '../../types/petition'
import { byDepartment, hotspots, isOpen, officialDepartment, officialUrgency, overview, timeSeries } from '../../utils/analytics'
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

/** One question and its answer: the question set as the head, the answer beneath, the evidence beside or below. */
function Question({ q, a, children, wide, band }: { q: string; a: ReactNode; children: ReactNode; wide?: boolean; band?: 'well' | 'ink' }) {
  return (
    <section className={band === 'ink' ? 'band-ink' : band === 'well' ? 'bg-bg-2' : ''}>
      <div className={`container py-[var(--section-gap-s)] ${wide ? '' : 'grid gap-x-[var(--gap-columns)] gap-y-10 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]'}`}>
        <div className={wide ? 'grid gap-6 border-t-2 border-current pt-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]' : 'border-t-2 border-current pt-6'}>
          <h2 className="text-[clamp(28px,2.6vw,42px)] leading-[1.08]" style={band === 'ink' ? { color: 'inherit' } : undefined}>{q}</h2>
          <div className={`text-[17px] leading-[1.55] ${wide ? 'lg:pt-1' : 'mt-5'} ${band === 'ink' ? 'opacity-80' : 'text-muted'}`}>{a}</div>
        </div>
        <div className={wide ? 'mt-10' : 'min-w-0'}>{children}</div>
      </div>
    </section>
  )
}

/** Counter hero: the desk is the visual. Track by reference, or start a report. */
function Desk({ samples }: { samples: string[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [ref, setRef] = useState('')
  const go = (e: FormEvent) => {
    e.preventDefault()
    const v = ref.trim().toUpperCase()
    navigate(v ? `/track/${encodeURIComponent(v)}` : '/track')
  }
  return (
    <div className="sheet px-7 py-8 sm:px-10 sm:py-10">
      <h2 className="text-[26px]">{t('track.title')}</h2>
      <p className="mt-2 max-w-[48ch] text-[16px] text-muted">{t('track.lead')}</p>
      <form onSubmit={go} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="desk-ref">{t('track.placeholder')}</label>
        <input id="desk-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t('track.placeholder')}
          className="field min-h-14 flex-1 font-mono text-[20px]" autoComplete="off" spellCheck={false} />
        <button type="submit" className="btn btn-ghost min-h-14 px-6 text-[16px]">{t('track.button')}</button>
      </form>
      {samples.length > 0 && (
        <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[15px] text-dim">
          {t('track.tryDemo')}
          {samples.map((s) => <Link key={s} to={`/track/${s}`} className="link font-mono text-[14px]">{s}</Link>)}
        </p>
      )}
      <div className="mt-8 border-t-2 border-[var(--color-rule-2)] pt-7">
        <h3 className="text-[22px]">{t('landing.ctaTitle')}</h3>
        <p className="mt-2 max-w-[52ch] text-[16px] text-muted">{t('landing.ctaText')}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to="/submit" className="btn btn-primary min-h-12 px-6 text-[16px]">{t('landing.ctaReport')}</Link>
          <TourButton className="btn btn-quiet" label={t('landing.tour')} />
        </div>
      </div>
    </div>
  )
}

/**
 * Signature: one real petition's record, set as an almanac page. A dated head over a firm rule,
 * every event a row with its time in mono, the row where the petition stands now in magenta.
 */
function RecordSheet({ p }: { p: Petition }) {
  const { t } = useTranslation()
  const d = officialDepartment(p)
  const events = (p.timeline?.length ? p.timeline : [{ status: p.status, at: p.created_at }]).slice(0, 7)
  const last = events.length - 1
  return (
    <figure className="sheet px-6 pt-6 pb-5 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-[22px]" dir="auto">{p.summary}</h3>
        <Link to={`/track/${p.reference_code}`} className="link font-mono text-[15px]">{p.reference_code}</Link>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-b-2 border-[var(--color-rule-2)] pb-4 text-[15px] sm:grid-cols-4">
        <div><dt className="text-[13px] text-dim">{t('track.location')}</dt><dd>{p.location_name?.split(',')[0] ?? 'Not given'}</dd></div>
        <div><dt className="text-[13px] text-dim">{t('track.department')}</dt><dd>{d ? t(`dept.${d}`) : t('dept.unknown')}</dd></div>
        <div><dt className="text-[13px] text-dim">{t('track.urgency')}</dt><dd className="mt-0.5"><UrgencyBadge urgency={officialUrgency(p)} /></dd></div>
        <div><dt className="text-[13px] text-dim">{t('track.submitted')}</dt><dd className="font-mono text-[14px]">{fmtDate(p.created_at)}</dd></div>
      </dl>
      <table className="mt-1 w-full text-[15px]">
        <caption className="sr-only">Record of {p.reference_code}</caption>
        <thead><tr><th scope="col" className="py-2.5 text-left">When</th><th scope="col" className="py-2.5 text-left">Event</th><th scope="col" className="hidden py-2.5 text-left sm:table-cell">Note</th></tr></thead>
        <tbody>
          {events.map((e, i) => (
            <tr key={`${e.status}-${e.at}`} className="border-t border-[var(--color-rule)]" style={i === last ? { color: 'var(--color-accent)' } : undefined}>
              <td className="py-2.5 pr-4 font-mono text-[14px] whitespace-nowrap tabular-nums">{fmtDateTime(e.at)}</td>
              <td className="py-2.5 pr-4 font-medium">{t(`status.${e.status}`)}</td>
              <td className="hidden py-2.5 text-muted sm:table-cell" style={i === last ? { color: 'inherit' } : undefined}>{e.note ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[var(--color-rule)] pt-3 text-[14px] text-dim">
        <span>{t('landing.recordCaption')}</span>
        {IS_MOCK && <span>A synthetic demo petition</span>}
      </figcaption>
    </figure>
  )
}

/** One chart, set large: petitions received each day for 30 days, the one series in magenta, turning points labelled in mono. */
function DailyChart({ rows }: { rows: { label: string; submitted: number }[] }) {
  const W = 1200, Hh = 320, P = { l: 44, r: 24, t: 28, b: 40 }
  const max = Math.max(1, ...rows.map((r) => r.submitted))
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / Math.max(1, rows.length - 1)
  const y = (v: number) => P.t + (1 - v / max) * (Hh - P.t - P.b)
  const pts = rows.map((r, i) => `${x(i).toFixed(1)},${y(r.submitted).toFixed(1)}`).join(' ')
  const peak = rows.reduce((b, r, i) => (r.submitted > rows[b].submitted ? i : b), 0)
  const lastI = rows.length - 1
  const ticks = [0, Math.round(max / 2), max]
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} className="h-auto w-full" role="img" aria-label={`Petitions received per day, peak ${rows[peak]?.submitted} on ${rows[peak]?.label}`}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 0.7 : 0.18} strokeWidth={v === 0 ? 1.5 : 1} />
          <text x={P.l - 10} y={y(v) + 4} textAnchor="end" fontSize="13" fill="currentColor" opacity={0.7} fontFamily="var(--font-outlier)">{v}</text>
        </g>
      ))}
      {rows.map((r, i) => ((i % 7 === 0 && lastI - i > 3) || i === lastI) && (
        <text key={r.label} x={x(i)} y={Hh - 12} textAnchor={i === lastI ? 'end' : i === 0 ? 'start' : 'middle'} fontSize="13" fill="currentColor" opacity={0.7} fontFamily="var(--font-outlier)">{r.label}</text>
      ))}
      <polyline points={pts} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {[...new Set([peak, lastI])].map((i) => {
        const nearEnd = x(i) > W - 220
        const below = i === lastI && i !== peak && lastI - peak < 6
        return (
          <g key={i}>
            <circle cx={x(i)} cy={y(rows[i].submitted)} r="4.5" fill="var(--color-accent)" />
            <text x={x(i) + (nearEnd ? -12 : 12)} y={y(rows[i].submitted) + (below ? 24 : -12)} textAnchor={nearEnd ? 'end' : 'start'} fontSize="14" fill="currentColor" fontFamily="var(--font-outlier)">{rows[i].submitted} on {rows[i].label}</text>
          </g>
        )
      })}
    </svg>
  )
}

export default function Landing() {
  const { t, i18n } = useTranslation()
  const { allPetitions: petitions, loading } = usePetitions()
  const first = loading && !petitions.length
  const o = useMemo(() => overview(petitions), [petitions])
  const hs = useMemo(() => hotspots(petitions).length, [petitions])
  const depts = useMemo(() => byDepartment(petitions), [petitions])
  const daily = useMemo(() => timeSeries(petitions, 30, 'day'), [petitions])
  const recent = useMemo(() => petitions.slice(0, 8), [petitions])
  const openPs = useMemo(() => petitions.filter(isOpen), [petitions])
  // The record shows one real petition that has travelled furthest: several events, linked reports, a team assigned.
  const routed = useMemo(() => {
    const score = (p: Petition) => (p.timeline?.length ?? 0) + (p.duplicate_count ? 2 : 0) + (p.assignee ? 2 : 0)
    return [...petitions].sort((a, b) => score(b) - score(a))[0]
  }, [petitions])
  const samples = useMemo(() => petitions.slice(0, 3).map((p) => p.reference_code), [petitions])
  const figures = [
    { label: t('landing.stat1'), value: o.total },
    { label: t('landing.stat2'), value: petitions.filter((p) => p.urgency === 'Critical').length },
    { label: t('landing.stat3'), value: o.duplicates },
    { label: t('landing.stat4'), value: hs },
  ]

  return (
    <div className="overflow-x-clip">
      {/* Counter hero: a short head beside the desk, which is the action. */}
      <section className="container grid items-center gap-x-[var(--space-3xl)] gap-y-10 pt-[clamp(48px,8vh,96px)] pb-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" data-tour="hero">
        <div>
          <h1 className="text-[clamp(44px,5.4vw,84px)] leading-[0.95] tracking-[-0.035em]">{t('landing.h1a')} {t('landing.h1b')}</h1>
          <p className="mt-6 max-w-[34ch] text-[clamp(18px,1.5vw,22px)] leading-[1.45] text-muted">{t('landing.eyebrow')}.</p>
          <div className="mt-8 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-[15px]">
            <span className="text-dim">{t('common.language')}</span>
            {LANGUAGES.slice(0, 6).map((l) => (
              <button key={l.code} onClick={() => void setLanguage(l.code)} aria-pressed={i18n.language === l.code} lang={l.code}
                className={`min-h-9 transition-colors ${i18n.language === l.code ? 'link font-medium' : 'text-muted hover:text-fg'}`}>{l.native}</button>
            ))}
            <span className="text-dim">+{LANGUAGES.length - 6}</span>
          </div>
        </div>
        <Desk samples={samples} />
      </section>

      <Question q={t('landing.askRoute')} a={<p>{t('landing.lead')}</p>}>
        {first || !routed ? <Skeleton className="h-80 w-full" /> : <RecordSheet p={routed} />}
      </Question>

      <Question q={t('landing.askDept')} a={<><p>{t('landing.deptTitle')}.</p>{IS_MOCK && <p className="mt-3"><DemoTag label="Counts: demo dataset" /></p>}</>} band="well">
        <div className="sheet overflow-x-auto px-6 pb-3 sm:px-8">
          <table className="w-full min-w-[560px] text-[15px]">
            <caption className="sr-only">{t('landing.deptTitle')}</caption>
            <thead><tr>
              <th scope="col" className="py-3 text-left">{t('track.department')}</th>
              <th scope="col" className="hidden py-3 text-left md:table-cell">Covers</th>
              <th scope="col" className="py-3 text-right">Received</th>
              <th scope="col" className="py-3 text-right">Open</th>
              <th scope="col" className="py-3 text-right">Resolved</th>
            </tr></thead>
            <tbody>
              {DEPARTMENTS.map((d) => {
                const r = depts.find((x) => x.department === d)
                const M = DEPT_META[d]
                return (
                  <tr key={d} className="border-t border-[var(--color-rule)]">
                    <th scope="row" className="py-3 pr-4 text-left font-medium text-fg"><Link to="/submit" className="inline-flex items-center gap-2 hover:underline"><M.icon className="size-4" aria-hidden />{t(`dept.${d}`)}</Link></th>
                    <td className="hidden py-3 pr-4 text-muted md:table-cell">{t(`deptBlurb.${d}`)}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{r?.total ?? 0}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{r?.open ?? 0}</td>
                    <td className="py-3 text-right font-mono tabular-nums">{r?.resolved ?? 0}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Question>

      <Question wide band="ink" q={t('landing.askPace')} a={<p>{IS_MOCK ? t('landing.statsNote') : t('landing.statsLive')}</p>}>
        <div className="grid grid-cols-2 gap-x-8 gap-y-8 border-b border-current/30 pb-10 md:grid-cols-4">
          {figures.map((f) => (
            <div key={f.label}>
              <p className="font-mono text-[clamp(36px,4vw,56px)] leading-none font-medium tracking-[-0.04em] tabular-nums">{first ? '—' : f.value}</p>
              <p className="mt-3 text-[15px] opacity-80">{f.label}</p>
            </div>
          ))}
        </div>
        <figure className="mt-10">
          {first ? <Skeleton className="h-72 w-full" /> : <DailyChart rows={daily} />}
          <figcaption className="mt-3 text-[14px] opacity-75">{t('landing.chartCaption')}</figcaption>
        </figure>
      </Question>

      <Question wide q={t('landing.askWhere')} a={<p>{t('landing.mapCaption')}.</p>}>
        <div className="relative h-[min(560px,70vh)] border-t-2 border-[var(--color-rule-2)]">
          {first ? <Skeleton className="size-full" /> : <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={openPs} popups={false} /></BaseMap>}
          {IS_MOCK && <div className="absolute right-3 bottom-7 z-[500]"><DemoTag label="Synthetic, approximate locations" /></div>}
        </div>
      </Question>

      <Question q={t('landing.askRecent')} a={<p>{t('landing.recentNote')}</p>} band="well">
        {first ? <Skeleton className="h-80 w-full" /> : (
          <div className="sheet overflow-x-auto px-6 pb-3 sm:px-8">
            <table className="w-full min-w-[620px] text-[15px]">
              <caption className="sr-only">{t('landing.recentTitle')}</caption>
              <thead><tr>
                <th scope="col" className="py-3 text-left">Petition</th>
                <th scope="col" className="py-3 text-left">Where</th>
                <th scope="col" className="py-3 text-right">Reported</th>
                <th scope="col" className="py-3 text-right">Status</th>
              </tr></thead>
              <tbody>
                {recent.map((p) => {
                  const d = officialDepartment(p)
                  return (
                    <tr key={p.reference_code} className="border-t border-[var(--color-rule)] align-top">
                      <td className="py-3 pr-4"><span className="block font-medium text-fg" dir="auto">{p.summary}</span><span className="text-[14px] text-dim">{d ? t(`dept.${d}`) : t('dept.unknown')}{p.category ? `, ${p.category}` : ''}</span></td>
                      <td className="py-3 pr-4 text-muted">{p.location_name?.split(',')[0]}</td>
                      <td className="py-3 text-right font-mono text-[14px] whitespace-nowrap tabular-nums">{timeAgo(p.created_at)}</td>
                      <td className="py-3 pl-4 text-right"><StatusBadge status={p.status} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Question>

      <Question q={t('landing.askMore')} a={<><p>{t('landing.a11yText')}</p><p className="mt-4"><Link to="/help" className="link font-medium">{t('nav.help')}</Link></p></>}>
        <div className="border-t-2 border-[var(--color-rule-2)]">
          {[1, 2, 3, 4, 5].map((n) => (
            <details key={n} className="group border-b border-[var(--color-rule)] [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-4 font-display text-[19px] font-medium text-fg">{t(`landing.q${n}`)}<ChevronDown className="size-4 shrink-0 text-dim transition-transform group-open:rotate-180" /></summary>
              <p className="max-w-[62ch] pb-6 text-[17px] text-muted">{t(`landing.a${n}`)}</p>
            </details>
          ))}
        </div>
      </Question>

      {/* Close: the action, once more. */}
      <section className="border-t-2 border-[var(--color-rule-2)]">
        <div className="container flex flex-col items-start justify-between gap-6 py-[var(--section-gap-s)] md:flex-row md:items-end">
          <div>
            <h2 className="max-w-[20ch] text-[clamp(28px,2.6vw,42px)]">{t('landing.ctaTitle')}</h2>
            <p className="mt-3 max-w-[52ch] text-[17px] text-muted">{t('landing.ctaText')}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/submit" className="btn btn-primary min-h-12 px-6 text-[16px]">{t('landing.ctaReport')}</Link>
            <Link to="/track" className="btn btn-ghost min-h-12 px-6 text-[16px]">{t('landing.ctaTrack')}</Link>
          </div>
        </div>
      </section>
    </div>
  )
}
