import { ChevronDown, Languages } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { TourButton } from '../../components/tour/DemoTour'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Petition } from '../../types/petition'
import { byDepartment, hotspots, isOpen, officialDepartment, officialUrgency, overview } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

/** A page section: a left-aligned heading, an optional note on the right, then the body. */
function Section({ title, aside, children, id, well }: { title: string; aside?: ReactNode; children: ReactNode; id?: string; well?: boolean }) {
  return (
    <section id={id} className={well ? 'border-y border-line bg-bg-2' : ''}>
      <div className="container py-[var(--section-gap)]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2 className="max-w-[22ch]">{title}</h2>
          {aside}
        </div>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  )
}

/**
 * Signature: the route one real petition took through the system, drawn as a line with four stops.
 * Every value on it is read from that petition; nothing here is illustrative.
 */
function PetitionRoute({ p }: { p: Petition }) {
  const { t } = useTranslation()
  const d = officialDepartment(p)
  const u = officialUrgency(p)
  const linked = p.duplicate_count ?? 0
  const stops: { k: string; body: ReactNode; reached: boolean }[] = [
    { k: 's1', reached: true, body: <><span className="block">{p.location_name?.split(',')[0] ?? '—'}</span><span className="text-dim">{timeAgo(p.created_at)}</span></> },
    { k: 's2', reached: true, body: <><span className="block">{d ? t(`dept.${d}`) : t('dept.unknown')}</span><span className="mt-1.5 inline-block"><UrgencyBadge urgency={u} /></span></> },
    { k: 's3', reached: linked > 0, body: <span>{linked > 0 ? `${linked} similar ${linked === 1 ? 'report' : 'reports'} linked` : 'No similar reports yet'}</span> },
    { k: 's4', reached: p.status !== 'Submitted', body: <><span className="block">{p.assignee ?? (p.status === 'Submitted' ? 'Waiting for an official' : 'Under official review')}</span><span className="mt-1.5 inline-block"><StatusBadge status={p.status} /></span></> },
  ]
  return (
    <figure className="route" aria-label={`Route of petition ${p.reference_code}`}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-4">
        <span className="text-[15px] font-medium" dir="auto">{p.summary}</span>
        <Link to={`/track/${p.reference_code}`} className="font-mono text-[14px] underline underline-offset-4">{p.reference_code}</Link>
      </figcaption>
      <ol className="route-line mt-8 grid gap-8 md:grid-cols-4 md:gap-6">
        {stops.map((s, i) => (
          <li key={s.k} className="route-stop" data-reached={s.reached || undefined}>
            <span className="route-node" aria-hidden><span className="tabular-nums">{i + 1}</span></span>
            <h3 className="mt-4 text-[17px] font-semibold">{t(`landing.${s.k}t`)}</h3>
            <div className="mt-1.5 text-[15px] text-muted">{s.body}</div>
            <p className="mt-3 max-w-[30ch] text-[13px] text-dim">{t(`landing.${s.k}d`)}</p>
          </li>
        ))}
      </ol>
    </figure>
  )
}

export default function Landing() {
  const { t, i18n } = useTranslation()
  const { allPetitions: petitions, loading } = usePetitions()
  const o = useMemo(() => overview(petitions), [petitions])
  const hs = useMemo(() => hotspots(petitions).length, [petitions])
  const stats = [
    { label: t('landing.stat1'), value: o.total },
    { label: t('landing.stat2'), value: petitions.filter((p) => p.urgency === 'Critical').length },
    { label: t('landing.stat3'), value: o.duplicates },
    { label: t('landing.stat4'), value: hs },
  ]
  const deptCounts = useMemo(() => Object.fromEntries(byDepartment(petitions).map((d) => [d.department, d.total])), [petitions])
  const recent = useMemo(() => petitions.slice(0, 6), [petitions])
  const openPs = useMemo(() => petitions.filter(isOpen), [petitions])
  // The route shows one real petition that has travelled furthest: assigned, linked, still open.
  const routed = useMemo(() => {
    const score = (p: Petition) => (p.duplicate_count ? 2 : 0) + (p.assignee ? 2 : 0) + (p.status !== 'Submitted' ? 1 : 0) + (isOpen(p) ? 1 : 0)
    return [...petitions].sort((a, b) => score(b) - score(a))[0]
  }, [petitions])
  const first = loading && !petitions.length

  return (
    <div className="overflow-x-clip">
      {/* Corridor hero: one centred column. */}
      <section className="container pt-[clamp(56px,9vh,104px)] pb-14 text-center" data-tour="hero">
        <h1 className="mx-auto max-w-[16ch] text-balance">{t('landing.h1a')} {t('landing.h1b')}</h1>
        <p className="lead mx-auto mt-6 max-w-[40ch]">{t('landing.eyebrow')}.</p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link to="/submit" className="btn btn-primary min-h-12 px-6 text-[16px]">{t('landing.ctaReport')}</Link>
          <Link to="/track" className="btn btn-ghost min-h-12 px-6 text-[16px]">{t('landing.ctaTrack')}</Link>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[14px]">
          <Languages className="size-4 text-dim" aria-hidden />
          <span className="sr-only">{t('common.language')}</span>
          {LANGUAGES.slice(0, 7).map((l) => (
            <button key={l.code} onClick={() => void setLanguage(l.code)} aria-pressed={i18n.language === l.code} lang={l.code}
              className={`min-h-9 transition-colors ${i18n.language === l.code ? 'font-semibold text-fg underline underline-offset-4' : 'text-muted hover:text-fg'}`}>{l.native}</button>
          ))}
          <span className="text-dim">and {LANGUAGES.length - 7} more</span>
        </div>
      </section>

      {/* Signature: one real petition's route. */}
      <section className="container pb-[var(--section-gap)]">
        <div className="panel p-6 sm:p-9">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-[60ch] text-[15px] text-muted">{t('landing.lead')}</p>
            <TourButton className="btn btn-quiet btn-sm" label={t('landing.tour')} />
          </div>
          {first || !routed ? <Skeleton className="h-56 w-full" /> : <PetitionRoute p={routed} />}
          {IS_MOCK && <div className="mt-6"><DemoTag label="A synthetic demo petition" /></div>}
        </div>
      </section>

      {/* Figures, set in a paper-2 well. */}
      <section className="border-y border-line bg-bg-2">
        <div className="container py-12">
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-display text-[clamp(36px,4vw,52px)] leading-none font-semibold tabular-nums">{first ? <Skeleton className="h-11 w-24" /> : <AnimatedNumber value={s.value} />}</div>
                <p className="mt-3 text-[15px] text-muted">{s.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-[13px] text-dim">{IS_MOCK ? t('landing.statsNote') : t('landing.statsLive')}</p>
        </div>
      </section>

      {/* Full-width city map. */}
      <section aria-label={t('landing.mapTitle')}>
        <div className="container flex flex-wrap items-baseline justify-between gap-3 pt-[var(--section-gap)] pb-6">
          <h2>{t('landing.mapTitle')}</h2>
          <span className="text-[14px] text-dim">{t('landing.mapCaption')}</span>
        </div>
        <div className="relative h-[min(560px,70vh)] border-y border-line">
          {first ? <Skeleton className="size-full rounded-none" /> : <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={openPs} popups={false} /></BaseMap>}
          {IS_MOCK && <div className="absolute right-3 bottom-7 z-[500]"><DemoTag label="Synthetic, approximate locations" /></div>}
        </div>
      </section>

      <Section title={t('landing.deptTitle')} aside={IS_MOCK ? <DemoTag label="Counts: demo dataset" /> : undefined}>
        <ul className="ledger border-y border-line">
          {DEPARTMENTS.map((d) => {
            const m = DEPT_META[d]
            return (
              <li key={d}>
                <Link to="/submit" className="group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 py-5 transition-colors hover:bg-bg-2 md:grid-cols-[auto_minmax(0,14rem)_minmax(0,1fr)_auto]">
                  <m.icon className="size-5" aria-hidden />
                  <h3 className="text-[19px] font-semibold">{t(`dept.${d}`)}</h3>
                  <p className="col-start-2 row-start-2 text-[15px] text-muted md:col-start-3 md:row-start-1">{t(`deptBlurb.${d}`)}</p>
                  <span className="col-start-3 row-start-1 text-right tabular-nums md:col-start-4"><span className="text-[19px] font-semibold">{deptCounts[d] ?? 0}</span> <span className="text-[14px] text-dim">reports</span></span>
                </Link>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title={t('landing.recentTitle')} aside={<p className="max-w-[36ch] text-[14px] text-dim">{t('landing.recentNote')}</p>} well>
        {first ? <Skeleton className="h-72 w-full" /> : (
          <ul className="ledger border-y border-line">
            {recent.map((p) => {
              const d = officialDepartment(p)
              return (
                <li key={p.reference_code} className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_13rem_12rem_8rem] md:items-center">
                  <p className="text-[16px] font-medium" dir="auto">{p.summary}</p>
                  <span className="text-[14px] text-muted">{d ? t(`dept.${d}`) : t('dept.unknown')}{p.category ? `, ${p.category}` : ''}</span>
                  <span className="text-[14px] text-dim">{p.location_name?.split(',')[0]}, {timeAgo(p.created_at)}</span>
                  <span className="md:justify-self-end"><StatusBadge status={p.status} /></span>
                </li>
              )
            })}
          </ul>
        )}
      </Section>

      <Section title={t('landing.faqTitle')}>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div>
            <div className="ledger border-y border-line">
              {[1, 2, 3, 4, 5].map((n) => (
                <details key={n} className="group py-1 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-[17px] font-medium">{t(`landing.q${n}`)}<ChevronDown className="size-4 shrink-0 text-dim transition-transform group-open:rotate-180" /></summary>
                  <p className="max-w-[62ch] pb-5 text-[15px] text-muted">{t(`landing.a${n}`)}</p>
                </details>
              ))}
            </div>
            <Link to="/help" className="mt-6 inline-flex items-center gap-1.5 text-[15px] font-medium underline underline-offset-4">{t('nav.help')}</Link>
          </div>
          <div>
            <h3 className="text-[19px] font-semibold">{t('landing.a11yTitle')}</h3>
            <p className="mt-2 max-w-[48ch] text-[15px] text-muted">{t('landing.a11yText')}</p>
          </div>
        </div>
      </Section>

      {/* Close on the one action. */}
      <section className="border-t border-line">
        <div className="container flex flex-col items-start justify-between gap-6 py-[var(--section-gap)] md:flex-row md:items-end">
          <div>
            <h2 className="max-w-[20ch]">{t('landing.ctaTitle')}</h2>
            <p className="mt-3 max-w-[52ch] text-[16px] text-muted">{t('landing.ctaText')}</p>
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
