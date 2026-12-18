import { motion } from 'framer-motion'
import { Accessibility, ArrowRight, BrainCircuit, Camera, ChevronDown, Gauge, GitMerge, Keyboard, Languages, Map as MapIcon, MapPin, Mic, Quote, ScanSearch, Search, Send, ShieldCheck, Sparkles, UserCheck } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { TourButton } from '../../components/tour/DemoTour'
import { Link } from 'react-router-dom'
import { HeroVisual } from '../../components/landing/HeroVisual'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Petition } from '../../types/petition'
import { byDepartment, hotspots, isOpen, officialDepartment, overview } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.5 } }

function Section({ eyebrow, title, children, aside }: { eyebrow: string; title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <motion.div {...fade} className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl"><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h2></div>
        {aside}
      </motion.div>
      <div className="mt-10">{children}</div>
    </section>
  )
}

function RecentCard({ p }: { p: Petition }) {
  const { t } = useTranslation()
  const d = officialDepartment(p)
  const m = d ? DEPT_META[d] : null
  return (
    <article className="panel flex h-full flex-col p-5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 truncate text-muted">{m && <m.icon className="size-3.5 shrink-0" style={{ color: m.color }} />}{d ? t(`dept.${d}`) : t('dept.unknown')}{p.category && ` · ${p.category}`}</span>
        <StatusBadge status={p.status} />
      </div>
      <p className="mt-3 leading-snug font-medium" dir="auto">{p.summary}</p>
      <p className="mt-auto flex items-center gap-1.5 pt-4 text-xs text-dim"><MapPin className="size-3" />{p.location_name?.split(',')[0]} · {timeAgo(p.created_at)}</p>
    </article>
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
  const steps = [{ i: Send, k: 's1' }, { i: BrainCircuit, k: 's2' }, { i: GitMerge, k: 's3' }, { i: UserCheck, k: 's4' }]
  const caps = [{ i: BrainCircuit, k: 'c1' }, { i: Gauge, k: 'c2' }, { i: ScanSearch, k: 'c3' }, { i: MapIcon, k: 'c4' }, { i: Camera, k: 'c5' }, { i: Languages, k: 'c6' }]
  const first = loading && !petitions.length

  return (
    <div className="overflow-x-clip">
      <section className="relative">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_0%,color-mix(in_srgb,var(--cp-accent)_14%,transparent),transparent_70%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:pt-14 lg:pb-24">
          <div data-tour="hero">
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/5 px-3 py-1">
              <span className="relative flex size-1.5"><span className="absolute size-full animate-ping rounded-full bg-cyan" /><span className="relative size-1.5 rounded-full bg-cyan" /></span>
              {t('landing.eyebrow')}
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-5 text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl lg:text-[56px]">
              {t('landing.h1a')} <span className="text-gradient">{t('landing.h1b')}</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{t('landing.lead')}</motion.p>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-8 flex flex-wrap gap-3">
              <Link to="/submit" className="btn btn-primary px-5 py-3 text-base"><Send className="size-4" /> {t('landing.ctaReport')}</Link>
              <Link to="/track" className="btn btn-ghost px-5 py-3 text-base"><Search className="size-4" /> {t('landing.ctaTrack')}</Link>
              <TourButton className="btn btn-quiet px-4 py-3 text-base" label={t('landing.tour')} />
            </motion.div>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.32 }} className="mt-8">
              <p className="mb-2 flex items-center gap-1.5 text-xs text-dim"><Languages className="size-3.5" />{t('common.language')}</p>
              <div className="flex flex-wrap gap-1.5">
                {LANGUAGES.slice(0, 7).map((l) => (
                  <button key={l.code} onClick={() => void setLanguage(l.code)} aria-pressed={i18n.language === l.code} lang={l.code}
                    className={`rounded-full border px-3 py-1 text-sm transition-colors ${i18n.language === l.code ? 'border-cyan bg-cyan/10 text-fg' : 'border-line-2 text-muted hover:text-fg'}`}>{l.native}</button>
                ))}
                <span className="self-center px-1 text-xs text-dim">+{LANGUAGES.length - 7}</span>
              </div>
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="relative">
            <div className="panel-solid overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-semibold"><MapIcon className="size-4 text-cyan" />{t('landing.mapTitle')}</p>
                <span className="truncate text-[11px] text-dim">{t('landing.mapCaption')}</span>
              </div>
              <div className="relative h-[340px] sm:h-[420px]">
                {first ? <Skeleton className="size-full rounded-none" /> : <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={openPs} popups={false} /></BaseMap>}
                {IS_MOCK && <div className="absolute right-2 bottom-6 z-[500]"><DemoTag label="Synthetic, approximate locations" /></div>}
              </div>
            </div>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="panel-solid absolute -bottom-12 left-4 z-[600] hidden w-72 p-4 shadow-2xl sm:block lg:-left-10">
              <div className="mb-2 flex items-center justify-between"><span className="flex items-center gap-1.5 text-xs font-medium text-cyan"><Sparkles className="size-3.5" /> AI triage</span><span className="font-mono text-[9px] text-dim">ILLUSTRATIVE</span></div>
              <p className="text-sm leading-snug">“A water pipe is leaking near Central Bus Stand.”</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs">
                <span className="flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: DEPT_META.Water.color }} />{t('dept.Water')} · 91%</span>
                <UrgencyBadge urgency="High" />
                <span className="text-cyan">2 similar</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="border-y border-line bg-card/60">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">{IS_MOCK ? <DemoTag label="Demo dataset" /> : <span className="kicker">Live</span>}<span className="text-xs text-dim">{IS_MOCK ? t('landing.statsNote') : t('landing.statsLive')}</span></div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-display text-3xl font-semibold tabular-nums sm:text-4xl">{first ? <Skeleton className="h-9 w-20" /> : <AnimatedNumber value={s.value} />}</div>
                <p className="mt-1 text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section eyebrow={t('landing.stepsEyebrow')} title={t('landing.stepsTitle')}>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <ol className="space-y-6">
            {steps.map((s, i) => (
              <motion.li key={s.k} {...fade} transition={{ delay: i * 0.08, duration: 0.45 }} className="flex gap-4">
                <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl border border-line-2 bg-card text-cyan shadow-sm"><s.i className="size-5" /><span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-cyan font-mono text-[10px] text-on-accent">{i + 1}</span></span>
                <div><h3 className="font-semibold">{t(`landing.${s.k}t`)}</h3><p className="mt-1 text-sm text-muted">{t(`landing.${s.k}d`)}</p></div>
              </motion.li>
            ))}
          </ol>
          <motion.div {...fade} className="panel p-4 sm:p-6"><HeroVisual /></motion.div>
        </div>
      </Section>

      <section className="border-y border-line bg-card/50">
        <Section eyebrow={t('landing.deptEyebrow')} title={t('landing.deptTitle')} aside={IS_MOCK ? <DemoTag label="Counts: demo dataset" /> : undefined}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((d, i) => {
              const m = DEPT_META[d]
              return (
                <motion.div key={d} {...fade} transition={{ delay: (i % 3) * 0.07, duration: 0.45 }}>
                  <Link to="/submit" className="panel group relative block overflow-hidden p-5 transition-colors hover:border-cyan/40">
                    <div className="absolute inset-x-0 top-0 h-1" style={{ background: m.color }} />
                    <div className="flex items-center justify-between">
                      <span className="grid size-11 place-items-center rounded-xl transition-transform group-hover:scale-105" style={{ background: `${m.color}1f`, color: m.color }}><m.icon className="size-5" /></span>
                      <span className="text-right"><span className="block font-display text-2xl font-semibold tabular-nums">{deptCounts[d] ?? 0}</span><span className="text-[11px] text-dim">reports</span></span>
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{t(`dept.${d}`)}</h3>
                    <p className="mt-1 text-sm text-muted">{t(`deptBlurb.${d}`)}</p>
                  </Link>
                </motion.div>
              )
            })}
          </div>
        </Section>
      </section>

      <Section eyebrow={t('landing.capEyebrow')} title={t('landing.capTitle')}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {caps.map((c, i) => (
            <motion.div key={c.k} {...fade} transition={{ delay: (i % 3) * 0.07, duration: 0.45 }} className="panel p-6">
              <div className="grid size-10 place-items-center rounded-xl bg-cyan/10 text-cyan ring-1 ring-cyan/20"><c.i className="size-5" /></div>
              <h3 className="mt-4 text-lg font-semibold">{t(`landing.${c.k}t`)}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(`landing.${c.k}d`)}</p>
            </motion.div>
          ))}
        </div>
      </Section>

      <section className="border-y border-line bg-card/50">
        <Section eyebrow={t('landing.recentEyebrow')} title={t('landing.recentTitle')} aside={<p className="max-w-xs text-xs text-dim">{t('landing.recentNote')}</p>}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {first ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />) : recent.map((p, i) => (
              <motion.div key={p.reference_code} {...fade} transition={{ delay: (i % 3) * 0.06, duration: 0.4 }}><RecentCard p={p} /></motion.div>
            ))}
          </div>
        </Section>
      </section>

      <Section eyebrow={t('landing.testiEyebrow')} title={t('landing.testiTitle')} aside={<DemoTag label={t('landing.testiNote')} />}>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <motion.figure key={n} {...fade} transition={{ delay: n * 0.07, duration: 0.45 }} className="panel p-6">
              <Quote className="size-6 text-cyan/60" />
              <blockquote className="mt-3 leading-relaxed">{t(`landing.t${n}`)}</blockquote>
              <figcaption className="mt-4 text-sm text-muted">{t(`landing.t${n}r`)}</figcaption>
            </motion.figure>
          ))}
        </div>
      </Section>

      <section className="border-t border-line bg-card/50">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <p className="eyebrow">{t('landing.faqEyebrow')}</p>
            <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{t('landing.faqTitle')}</h2>
            <div className="mt-8 space-y-3">
              {[1, 2, 3, 4, 5].map((n) => (
                <details key={n} className="group rounded-xl border border-line bg-card p-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium">{t(`landing.q${n}`)}<ChevronDown className="size-4 shrink-0 text-dim transition-transform group-open:rotate-180" /></summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted">{t(`landing.a${n}`)}</p>
                </details>
              ))}
            </div>
            <Link to="/help" className="mt-5 inline-flex items-center gap-1 text-sm text-cyan hover:underline">{t('nav.help')} <ArrowRight className="size-3.5 rtl-flip" /></Link>
          </div>
          <div className="space-y-5">
            <div className="panel p-6">
              <div className="flex items-center gap-2"><Accessibility className="size-5 text-cyan" /><h3 className="text-lg font-semibold">{t('landing.a11yTitle')}</h3></div>
              <p className="mt-2 text-sm leading-relaxed text-muted">{t('landing.a11yText')}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted">
                {[{ i: Keyboard, l: 'Keyboard' }, { i: Mic, l: 'Voice input' }, { i: Languages, l: '11 languages' }, { i: ShieldCheck, l: 'Private evidence' }].map((x) => <span key={x.l} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2"><x.i className="size-3.5 text-cyan" />{x.l}</span>)}
              </div>
            </div>
            <div className="panel relative overflow-hidden p-6 text-center">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,color-mix(in_srgb,var(--cp-accent)_14%,transparent),transparent_70%)]" />
              <h3 className="relative text-2xl font-semibold">{t('landing.ctaTitle')}</h3>
              <p className="relative mt-2 text-sm text-muted">{t('landing.ctaText')}</p>
              <div className="relative mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/submit" className="btn btn-primary">{t('landing.ctaReport')} <ArrowRight className="size-4 rtl-flip" /></Link>
                <Link to="/track" className="btn btn-ghost">{t('landing.ctaTrack')}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
