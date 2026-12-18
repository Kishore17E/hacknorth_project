import { ChevronDown } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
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
import { DEPARTMENTS, STATUSES, type Department, type Petition } from '../../types/petition'
import { byDepartment, isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'

const POSTER = 'text-[clamp(3.5rem,9.6vw,9.5rem)] leading-[0.88] tracking-[-0.045em]'
const SECTION = 'text-[clamp(2.25rem,4.2vw,4rem)] leading-[1] tracking-[-0.035em]'

/**
 * Signature: the route one real petition took, as a diagram of four stops.
 * Stops it has passed are ink, the stop it stands at is the Swiss red, the rest are muted.
 */
function PetitionRoute({ p }: { p: Petition }) {
  const { t } = useTranslation()
  const d = officialDepartment(p)
  const linked = p.duplicate_count ?? 0
  const step = STATUSES.indexOf(p.status)
  // Report, Triage, Connect, Decide: where does this petition stand?
  const at = step >= 2 ? 3 : step === 1 ? (linked > 0 ? 2 : 1) : 1
  const stops = [
    { k: 's1', fact: <>{p.location_name?.split(',')[0] ?? 'Location not given'}, {timeAgo(p.created_at)}</> },
    { k: 's2', fact: <span className="inline-flex flex-wrap items-center gap-2">{d ? t(`dept.${d}`) : t('dept.unknown')} <UrgencyBadge urgency={officialUrgency(p)} /></span> },
    { k: 's3', fact: <>{linked > 0 ? `${linked} similar ${linked === 1 ? 'report' : 'reports'} linked` : 'No similar reports yet'}</> },
    { k: 's4', fact: <span className="inline-flex flex-wrap items-center gap-2">{p.assignee ?? 'Waiting for an official'} <StatusBadge status={p.status} /></span> },
  ]
  return (
    <figure aria-label={`Route of petition ${p.reference_code}`}>
      <figcaption className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <span className="font-display text-[clamp(1.375rem,2vw,1.75rem)] leading-tight font-bold text-fg" dir="auto">{p.summary}</span>
        <Link to={`/track/${p.reference_code}`} className="link font-display text-[16px]">{p.reference_code}</Link>
      </figcaption>
      <ol className="mt-12 grid gap-y-12 md:grid-cols-4 md:gap-x-[var(--gap-columns)]">
        {stops.map((s, i) => {
          const state = i < at ? 'done' : i === at ? 'now' : 'next'
          return (
            <li key={s.k} className="relative">
              <span aria-hidden className={`block font-display text-[clamp(5rem,9vw,8.5rem)] leading-[0.8] font-bold tracking-[-0.05em] ${state === 'now' ? 'text-[var(--color-mark)]' : state === 'done' ? 'text-fg' : 'text-[var(--color-paper-3)]'}`}>{i + 1}</span>
              {i < stops.length - 1 && <span aria-hidden className={`absolute top-[0.4em] right-0 left-[clamp(4.5rem,7vw,6.5rem)] hidden h-[3px] md:block ${i < at ? 'bg-fg' : 'bg-[var(--color-paper-3)]'}`} />}
              <h3 className="mt-6 text-[22px] leading-tight">{t(`landing.${s.k}t`)}{state === 'now' && <span className="sr-only"> (current stop)</span>}</h3>
              <div className="mt-2 text-[16px] text-fg">{s.fact}</div>
              <p className="mt-3 max-w-[30ch] text-[15px] text-dim">{t(`landing.${s.k}d`)}</p>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}

/** The departments as a specimen index: six names at display size, the chosen one in red, its figures beside it. */
function DepartmentIndex({ rows }: { rows: { department: Department; total: number; open: number; resolved: number }[] }) {
  const { t } = useTranslation()
  const [sel, setSel] = useState<Department>('Water')
  const r = rows.find((x) => x.department === sel)
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div role="radiogroup" aria-label={t('track.department')} className="flex flex-wrap items-baseline gap-x-7 gap-y-1">
        {DEPARTMENTS.map((d) => (
          <button key={d} role="radio" aria-checked={sel === d} onClick={() => setSel(d)}
            className={`font-display text-[clamp(2.25rem,4.4vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.04em] transition-colors ${sel === d ? 'text-[var(--color-mark)]' : 'text-fg hover:text-[var(--color-mark)]'}`}>
            {t(`dept.${d}`)}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="text-[18px] text-fg">{t(`deptBlurb.${sel}`)}</p>
        <dl className="mt-8 grid grid-cols-3 gap-x-6">
          {([['Received', r?.total], ['Open', r?.open], ['Resolved', r?.resolved]] as const).map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse">
              <dt className="mt-2 text-[14px] font-medium text-dim">{k}</dt>
              <dd className="font-display text-[clamp(2.75rem,4.6vw,4.5rem)] leading-none font-bold tracking-[-0.04em] text-fg tabular-nums">{v ?? 0}</dd>
            </div>
          ))}
        </dl>
        <Link to="/submit" className="link mt-8 inline-block text-[16px] font-medium">{t('landing.ctaReport')}: {t(`dept.${sel}`)}</Link>
        {IS_MOCK && <p className="mt-6"><DemoTag label="Counts: demo dataset" /></p>}
      </div>
    </div>
  )
}

/** The one red field: tracking, as a control set large. */
function TrackField({ samples }: { samples: string[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [ref, setRef] = useState('')
  const go = (e: FormEvent) => {
    e.preventDefault()
    const v = ref.trim().toUpperCase()
    navigate(v ? `/track/${encodeURIComponent(v)}` : '/track')
  }
  return (
    <section className="field-red">
      <div className="container grid gap-10 py-[var(--section-gap-s)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className={SECTION}>{t('track.title')}</h2>
          <p className="mt-5 max-w-[40ch] text-[17px]">{t('track.lead')}</p>
        </div>
        <form onSubmit={go} className="self-end">
          <label htmlFor="red-ref" className="text-[14px] font-medium">{t('track.placeholder')}</label>
          <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-end">
            <input id="red-ref" value={ref} onChange={(e) => setRef(e.target.value)} autoComplete="off" spellCheck={false}
              className="min-w-0 flex-1 border-0 border-b border-current/60 bg-transparent py-2 font-display text-[clamp(2rem,3.4vw,3rem)] font-bold tracking-[-0.03em] text-inherit outline-none placeholder:text-current/55 focus-visible:border-current"
              placeholder="CP-26…" />
            <button type="submit" className="btn min-h-[52px] bg-[var(--color-ink)] px-6 text-[16px] text-[var(--color-paper)] hover:bg-[var(--color-ink-2)]">{t('track.button')}</button>
          </div>
          {samples.length > 0 && (
            <p className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[15px]">
              <span>{t('track.tryDemo')}</span>
              {samples.map((s) => <Link key={s} to={`/track/${s}`} className="underline underline-offset-[0.32em] hover:opacity-80">{s}</Link>)}
            </p>
          )}
        </form>
      </div>
    </section>
  )
}

export default function Landing() {
  const { t, i18n } = useTranslation()
  const { allPetitions: petitions, loading } = usePetitions()
  const first = loading && !petitions.length
  const depts = useMemo(() => byDepartment(petitions), [petitions])
  const recent = useMemo(() => petitions.slice(0, 6), [petitions])
  const openPs = useMemo(() => petitions.filter(isOpen), [petitions])
  const routed = useMemo(() => {
    const score = (p: Petition) => (p.duplicate_count ? 2 : 0) + (p.assignee ? 2 : 0) + (p.status !== 'Submitted' ? 1 : 0) + (isOpen(p) ? 1 : 0)
    return [...petitions].sort((a, b) => score(b) - score(a))[0]
  }, [petitions])
  const samples = useMemo(() => petitions.slice(0, 3).map((p) => p.reference_code), [petitions])
  const head = `${t('landing.h1a')} ${t('landing.h1b')}`

  return (
    <div className="overflow-x-clip">
      {/* Overprint sheet: the head hung from column 1 runs onto an ultramarine field that starts on column 8. */}
      <section className="relative" data-tour="hero">
        <div aria-hidden className="hero-field field-blue absolute inset-y-0 right-0 hidden lg:block" />
        <div className="container relative grid min-h-[min(700px,calc(100svh-106px))] grid-rows-[1fr_auto] gap-y-10 pt-[clamp(40px,7vh,88px)] pb-12">
          <div className="relative">
            <h1 className={`${POSTER} max-w-none`}>{head}</h1>
            <p aria-hidden className={`${POSTER} overprint pointer-events-none absolute inset-0 hidden font-display font-bold text-balance lg:block`}>{head}</p>
          </div>
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
            <div className="lg:col-span-6">
              <p className="max-w-[36ch] text-[clamp(18px,1.5vw,21px)] leading-[1.45] text-fg">{t('landing.eyebrow')}. {t('landing.ctaText')}</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
                <Link to="/submit" className="btn btn-primary min-h-[52px] px-6 text-[16px]">{t('landing.ctaReport')}</Link>
                <Link to="/track" className="link text-[16px] font-medium">{t('landing.ctaTrack')}</Link>
                <TourButton className="link inline-flex items-center gap-2 text-[16px] font-medium" label={t('landing.tour')} />
              </div>
            </div>
            <div className="hero-figure lg:col-span-5 lg:col-start-8">
              <div className="font-display text-[clamp(4rem,8vw,8rem)] leading-[0.85] font-bold tracking-[-0.05em] tabular-nums">{first ? <Skeleton className="h-24 w-48" /> : petitions.length}</div>
              <p className="mt-3 text-[16px] font-medium">{t('landing.stat1')}{IS_MOCK ? ', synthetic demo data' : ''}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Languages: a line of type, the chosen one in red. */}
      <section className="container flex flex-wrap items-baseline gap-x-5 gap-y-2 py-8 text-[16px]">
        <span className="font-medium text-dim">{t('common.language')}</span>
        {LANGUAGES.map((l) => (
          <button key={l.code} onClick={() => void setLanguage(l.code)} aria-pressed={i18n.language === l.code} lang={l.code}
            className={`min-h-9 transition-colors ${i18n.language === l.code ? 'font-medium text-[var(--color-mark)]' : 'text-fg hover:text-[var(--color-mark)]'}`}>{l.native}</button>
        ))}
      </section>

      {/* Signature diagram. */}
      <section className="container py-[var(--section-gap-s)]">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
          <h2 className={`${SECTION} lg:col-span-6`}>{t('landing.stepsTitle')}</h2>
          <p className="max-w-[48ch] text-[17px] text-muted lg:col-span-5 lg:col-start-8 lg:self-end">{t('landing.lead')}</p>
        </div>
        <div className="mt-16">
          {first || !routed ? <Skeleton className="h-72 w-full" /> : <PetitionRoute p={routed} />}
          {IS_MOCK && <p className="mt-10"><DemoTag label="A synthetic demo petition" /></p>}
        </div>
      </section>

      <section className="container py-[var(--section-gap-s)]">
        <h2 className={`${SECTION} max-w-[18ch]`}>{t('landing.deptTitle')}</h2>
        <div className="mt-14">{first ? <Skeleton className="h-64 w-full" /> : <DepartmentIndex rows={depts} />}</div>
      </section>

      {/* The city map on a paper step, full width. */}
      <section className="bg-bg-2" aria-label={t('landing.mapTitle')}>
        <div className="container grid gap-6 pt-[var(--section-gap-s)] pb-10 lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
          <h2 className={`${SECTION} lg:col-span-7`}>{t('landing.mapTitle')}</h2>
          <p className="text-[17px] text-muted lg:col-span-4 lg:col-start-9 lg:self-end">{t('landing.mapCaption')}.</p>
        </div>
        <div className="relative h-[min(600px,72vh)]">
          {first ? <Skeleton className="size-full" /> : <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={openPs} popups={false} /></BaseMap>}
          {IS_MOCK && <div className="absolute right-3 bottom-7 z-[500]"><DemoTag label="Synthetic, approximate locations" /></div>}
        </div>
      </section>

      <section className="container py-[var(--section-gap-s)]">
        <div className="grid gap-6 lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
          <h2 className={`${SECTION} lg:col-span-7`}>{t('landing.recentTitle')}</h2>
          <p className="text-[16px] text-dim lg:col-span-4 lg:col-start-9 lg:self-end">{t('landing.recentNote')}</p>
        </div>
        {first ? <Skeleton className="mt-12 h-72 w-full" /> : (
          <ul className="mt-12">
            {recent.map((p) => {
              const d = officialDepartment(p)
              return (
                <li key={p.reference_code} className="grid gap-x-[var(--gap-columns)] gap-y-1 border-b border-[var(--color-rule)] py-5 first:border-t md:grid-cols-12 md:items-baseline">
                  <p className="font-display text-[19px] leading-snug font-bold text-fg md:col-span-6" dir="auto">{p.summary}</p>
                  <span className="text-[15px] text-muted md:col-span-3">{d ? t(`dept.${d}`) : t('dept.unknown')}, {p.location_name?.split(',')[0]}</span>
                  <span className="text-[15px] text-dim tabular-nums md:col-span-1">{timeAgo(p.created_at)}</span>
                  <span className="md:col-span-2 md:justify-self-end"><StatusBadge status={p.status} /></span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <TrackField samples={samples} />

      {/* Questions, hung from column 5. */}
      <section className="container py-[var(--section-gap-s)]">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
          <h2 className={`${SECTION} lg:col-span-3`}>{t('landing.faqTitle')}</h2>
          <div className="lg:col-span-8 lg:col-start-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <details key={n} className="group border-b border-[var(--color-rule)] first:border-t [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex min-h-[72px] cursor-pointer items-center justify-between gap-6 font-display text-[clamp(1.25rem,1.8vw,1.625rem)] leading-tight font-bold text-fg transition-colors hover:text-[var(--color-mark)]">{t(`landing.q${n}`)}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" /></summary>
                <p className="max-w-[60ch] pb-7 text-[17px] text-muted">{t(`landing.a${n}`)}</p>
              </details>
            ))}
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-[22px]">{t('landing.a11yTitle')}</h3>
                <p className="mt-2 text-[16px] text-muted">{t('landing.a11yText')}</p>
              </div>
              <div className="md:self-end"><Link to="/help" className="link text-[16px] font-medium">{t('nav.help')}</Link></div>
            </div>
          </div>
        </div>
      </section>

      {/* Close: the action once more. */}
      <section className="bg-bg-2">
        <div className="container grid gap-8 py-[var(--section-gap-s)] lg:grid-cols-12 lg:gap-x-[var(--gap-columns)]">
          <h2 className={`${SECTION} lg:col-span-7`}>{t('landing.ctaTitle')}</h2>
          <div className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link to="/submit" className="btn btn-primary min-h-[52px] px-6 text-[16px]">{t('landing.ctaReport')}</Link>
              <Link to="/track" className="link text-[16px] font-medium">{t('landing.ctaTrack')}</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
