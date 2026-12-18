import { motion } from 'framer-motion'
import { AlertTriangle, ArrowRight, Building2, CalendarDays, CheckCircle2, Clock, ImageIcon, Loader2, MapPin, MessageSquare, RotateCcw, Search, Star, ThumbsUp } from 'lucide-react'
import { useToast } from '../../context/ToastContext'
import { petitionService } from '../../services/petitionService'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Lightbox } from '../../components/evidence/Lightbox'
import { StatusTimeline } from '../../components/petitions/StatusTimeline'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { ErrorState } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { trackingService } from '../../services/trackingService'
import type { Petition } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/format'

function FeedbackCard({ p, onDone }: { p: Petition; onDone: (p: Petition) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [rating, setRating] = useState<0 | 1 | 2 | 3 | 4 | 5>(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState<null | 'rate' | 'reopen'>(null)
  const send = async (reopen: boolean) => {
    setBusy(reopen ? 'reopen' : 'rate')
    try {
      // Reopening without stars sends no rating rather than inventing one.
      const res = await petitionService.feedback(p, rating || null, comment.trim(), reopen)
      onDone(res.petition)
      toast(res.persisted ? 'success' : 'warn', reopen ? t('track.fbReopened') : t('track.fbThanks'), res.persisted ? undefined : t('track.fbSessionOnly'))
    } catch (e) {
      toast('error', getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }
  if (p.feedback) {
    return (
      <div className={`panel p-5 ${p.feedback.reopened ? 'border-crit/30' : 'border-ok/30'}`}>
        <p className="flex items-center gap-2 text-sm font-semibold">{p.feedback.reopened ? <RotateCcw className="size-4 text-crit" /> : <CheckCircle2 className="size-4 text-ok" />}{p.feedback.reopened ? t('track.fbReopened') : t('track.fbThanks')}</p>
        {p.feedback.rating != null && <p className="mt-2 flex items-center gap-1 text-sm text-muted">{t('track.fbYour')}: {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`size-4 ${n <= p.feedback!.rating! ? 'fill-current text-gold' : 'text-dim'}`} />)}</p>}
        {p.feedback.comment && <p className="mt-1 text-sm text-muted" dir="auto">“{p.feedback.comment}”</p>}
      </div>
    )
  }
  return (
    <div className="panel p-5" data-tour="feedback">
      <p className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 text-gold" />{t('track.fbTitle')}</p>
      <p className="mt-1 text-sm text-muted">{t('track.fbLead')}</p>
      <p className="label mt-4">{t('track.fbRate')}</p>
      <div className="flex gap-1" role="radiogroup" aria-label={t('track.fbRate')}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} / 5`} onClick={() => setRating(n as 1)} className="rounded-lg p-1 transition hover:scale-110">
            <Star className={`size-7 ${n <= rating ? 'fill-current text-gold' : 'text-dim'}`} />
          </button>
        ))}
      </div>
      <label className="label mt-3" htmlFor="fb">{t('track.fbComment')}</label>
      <textarea id="fb" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t('track.fbCommentPh')} className="field" dir="auto" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => send(false)} disabled={!rating || !!busy} className="btn btn-primary">{busy === 'rate' ? <Loader2 className="size-4 animate-spin" /> : <ThumbsUp className="size-4" />}{t('track.fbSubmit')}</button>
        <button type="button" onClick={() => send(true)} disabled={!!busy} className="btn btn-danger">{busy === 'reopen' ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}{t('track.fbReopen')}</button>
      </div>
    </div>
  )
}

export default function TrackPetition() {
  const { t } = useTranslation()
  const { ref } = useParams()
  const navigate = useNavigate()
  const { allPetitions: petitions, upsert } = usePetitions()
  const [input, setInput] = useState(ref ?? '')
  const [p, setP] = useState<Petition | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lightbox, setLightbox] = useState<number | null>(null)

  useEffect(() => {
    if (!ref) return
    setInput(ref)
    let alive = true
    setLoading(true)
    setError(null)
    trackingService.byReference(ref)
      .then((r) => alive && setP(r))
      .catch((e) => { if (alive) { setP(null); setError(getErrorMessage(e)) } })
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [ref])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = input.trim().toUpperCase()
    if (v) navigate(`/track/${encodeURIComponent(v)}`)
  }

  const samples = useMemo(() => petitions.filter((x) => x.status !== 'Submitted' && x.evidence?.length).slice(0, 3).map((x) => x.reference_code), [petitions])
  const latest = p?.timeline?.[p.timeline.length - 1]
  const shown = ref ? p : null
  const images = shown?.evidence?.filter((e) => e.kind === 'image') ?? []

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-cyan/[0.07] to-transparent" />
      <div className="relative mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
        <p className="eyebrow">{t('track.eyebrow')}</p>
        <h1 className="mt-1.5 text-3xl font-semibold sm:text-4xl">{t('track.title')}</h1>
        <p className="mt-2 text-muted">{t('track.lead')}</p>

        <form onSubmit={submit} className="panel mt-8 flex flex-col gap-3 p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-dim" />
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('track.placeholder')} aria-label="Reference number" className="field h-12 pl-10 font-mono tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case" />
          </div>
          <button className="btn btn-primary h-12 px-6" disabled={!input.trim() || loading}>{loading ? <Loader2 className="size-4 animate-spin" /> : <>{t('track.button')} <ArrowRight className="size-4 rtl-flip" /></>}</button>
        </form>
        {IS_MOCK && samples.length > 0 && !ref && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-dim">
            <DemoTag /> {t('track.tryDemo')}
            {samples.map((s) => <Link key={s} to={`/track/${s}`} className="font-mono text-cyan hover:underline">{s}</Link>)}
          </p>
        )}

        {loading && <div className="panel mt-6 flex items-center justify-center gap-2 p-10 text-sm text-muted"><Loader2 className="size-4 animate-spin" />{t('common.loading')}</div>}
        {!loading && ref && error && <div className="panel mt-6"><ErrorState message={error.includes('No petition') ? t('track.notFound', { ref }) : error} /></div>}

        {!loading && shown && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5">
            <div className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm text-cyan">{shown.reference_code}</span>
                <StatusBadge status={shown.status} />
                <UrgencyBadge urgency={officialUrgency(shown)} />
              </div>
              <h2 className="mt-3 text-xl font-semibold" dir="auto">{shown.summary}</h2>
              <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { icon: MapPin, label: t('track.location'), value: shown.location_name ?? '—' },
                  { icon: CalendarDays, label: t('track.submitted'), value: fmtDate(shown.created_at) },
                  { icon: MessageSquare, label: t('track.latest'), value: latest ? `${t(`status.${latest.status}`)} · ${timeAgo(latest.at)}` : t('track.received') },
                  { icon: Building2, label: t('track.department'), value: null },
                ].map((f) => (
                  <div key={f.label} className="rounded-xl border border-line bg-bg-2/60 p-3">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-dim uppercase"><f.icon className="size-3.5 text-cyan" />{f.label}</p>
                    {f.value != null ? <p className="mt-1.5 font-medium" dir="auto">{f.value}</p> : <div className="mt-1.5"><DepartmentBadge department={officialDepartment(shown)} /></div>}
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-crit/25 bg-crit/[0.06] p-4">
                <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-wide text-dim uppercase"><AlertTriangle className="size-3.5 text-crit" />{t('track.reason')} <UrgencyBadge urgency={officialUrgency(shown)} /></p>
                <p className="mt-1.5 text-sm" dir="auto">{shown.urgency_reason || 'The urgency was set by the reviewing officer.'}</p>
                {shown.simulated && <p className="mt-1 text-[11px] text-dim">Demo simulation: keyword rules in the browser, not the CivicPulse AI model.</p>}
              </div>
              <div className="mt-6 overflow-x-auto border-t border-line pt-6"><div className="min-w-[520px]"><StatusTimeline p={shown} orientation="horizontal" /></div></div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="panel p-5">
                <p className="flex items-center gap-2 text-sm font-semibold"><MessageSquare className="size-4 text-cyan" /> {t('track.latest')}</p>
                {latest ? <><p className="mt-3 text-sm">{latest.note ?? t(`status.${latest.status}`)}</p><p className="mt-1 text-xs text-dim">{fmtDateTime(latest.at)} · {timeAgo(latest.at)}</p></> : <p className="mt-3 text-sm text-muted">{t('track.received')}</p>}
              </div>
              <div className="panel p-5">
                <p className="flex items-center gap-2 text-sm font-semibold">{!isOpen(shown) ? <CheckCircle2 className="size-4 text-ok" /> : <Clock className="size-4 text-med" />} {t('track.resolution')}</p>
                {!isOpen(shown) ? (
                  <><p className="mt-3 text-sm">{shown.resolution_note ?? t(`status.${shown.status}`)}</p><p className="mt-1 text-xs text-dim">{fmtDateTime(shown.resolved_at)}</p></>
                ) : <p className="mt-3 text-sm text-muted">{t('track.notResolved')}</p>}
              </div>
            </div>

            {(!isOpen(shown) || shown.feedback) && <FeedbackCard p={shown} onDone={(np) => { setP(np); upsert(np) }} />}

            <div className="panel p-5">
              <p className="flex items-center gap-2 text-sm font-semibold"><ImageIcon className="size-4 text-cyan" /> {t('track.evidence')}</p>
              {images.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {images.map((e, i) => (
                    <button key={e.id} onClick={() => setLightbox(i)} className="relative overflow-hidden rounded-xl ring-1 ring-line focus-visible:ring-2 focus-visible:ring-cyan" aria-label={`Open ${e.file_name}`}>
                      <img src={e.thumb_url ?? e.url} alt={e.file_name} className="size-24 object-cover" loading="lazy" />
                      {e.illustrative && <span className="absolute inset-x-0 bottom-0 bg-black/60 px-1 py-0.5 text-center text-[9px] text-med">Illustrative</span>}
                    </button>
                  ))}
                </div>
              ) : <p className="mt-2 text-sm text-muted">{t('track.noEvidence')}</p>}
            </div>

            <details className="panel group p-5">
              <summary className="cursor-pointer text-sm font-semibold">{t('track.history')}</summary>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <StatusTimeline p={shown} />
                <p className="rounded-xl border border-line bg-bg-2/50 p-4 text-sm leading-relaxed whitespace-pre-line text-muted" dir="auto" lang={shown.language ?? undefined}>{shown.text}</p>
              </div>
            </details>
          </motion.div>
        )}

        {!ref && (
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => <div key={i} className="panel p-4"><p className="text-sm font-medium">{t(`track.help${i}t`)}</p><p className="mt-1 text-sm text-muted">{t(`track.help${i}d`)}</p></div>)}
          </div>
        )}
      </div>
      {shown && <Lightbox items={images} index={lightbox} onClose={() => setLightbox(null)} onIndex={setLightbox} meta={{ ref: shown.reference_code, location: shown.location_name ?? undefined }} />}
    </div>
  )
}
