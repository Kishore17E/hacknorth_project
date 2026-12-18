import clsx from 'clsx'
import { timeAgo } from '../../utils/format'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, CircleHelp, Copy, FileText, GitMerge, Globe, ImageIcon, Loader2, LocateFixed, MapPin, Mic, MicOff, PenLine, RotateCcw, Save, Search, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { EvidenceUploader, type PendingFile } from '../../components/evidence/EvidenceUploader'
import { LocationPicker } from '../../components/maps/LocationPicker'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { usePetitions } from '../../context/PetitionsContext'
import { useToast } from '../../context/ToastContext'
import { DEMO_LOCATIONS, nearestLocation, searchLocations } from '../../data/locations'
import { useSpeechInput } from '../../hooks/useSpeechInput'
import { langByCode, LANGUAGES } from '../../i18n/languages'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { searchNominatim, type GeoResult } from '../../services/geocodingService'
import { petitionService } from '../../services/petitionService'
import { DEPARTMENTS, type Department, type DuplicateMatch, type Petition } from '../../types/petition'
import { pct } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

const TITLE_MAX = 100
const TEXT_MIN = 30
const TEXT_MAX = 2000
const STEP_KEYS = ['type', 'describe', 'evidence', 'location', 'review'] as const

const EXAMPLES = [
  { d: 'Water' as const, title: 'Water pipe leaking near Central Bus Stand', text: 'A water pipe is leaking near Central Bus Stand. Water has been flowing onto the road since this morning.', loc: 'Central Bus Stand, Gandhipuram' },
  { d: 'Water' as const, title: 'Broken pipeline at Gandhipuram bus stand', text: 'The pipeline near the Gandhipuram bus stand is broken and clean water is wasting on the platform. People are slipping.', loc: 'Central Bus Stand, Gandhipuram' },
  { d: 'Electricity' as const, title: 'Live wire hanging after storm', text: 'An electric wire is hanging low and sparking over the road near our school in Race Course after last night’s storm.', loc: 'Race Course' },
  { d: 'Sanitation' as const, title: 'Garbage not collected for a week', text: 'Garbage on our street in Ukkadam has not been collected for over a week and the bins are overflowing.', loc: 'Ukkadam' },
]

interface Form {
  dept: Department | 'unknown' | null
  title: string
  text: string
  language: string
  location_name: string
  address: string
  latitude: number | null
  longitude: number | null
  location_is_demo: boolean
  locConfirmed: boolean
  confirm: boolean
}

function Stepper({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  const { t } = useTranslation()
  const done = step >= STEP_KEYS.length
  return (
    <ol data-tour="stepper" className="flex items-center gap-1.5 sm:gap-2" aria-label="Progress">
      {STEP_KEYS.map((k, i) => {
        const complete = i < step || done
        return (
          <li key={k} className="flex flex-1 items-center gap-1.5 last:flex-none sm:gap-2">
            <button type="button" disabled={!complete || done} onClick={() => onJump(i)} aria-current={i === step ? 'step' : undefined}
              className={clsx('flex items-center gap-2 text-xs font-medium whitespace-nowrap sm:text-sm', i <= step || done ? 'text-fg' : 'text-dim', complete && !done && 'hover:text-cyan')}>
              <span className={clsx('grid size-7 shrink-0 place-items-center rounded-full border text-xs transition-colors', complete ? 'border-cyan bg-cyan text-on-accent' : i === step ? 'border-cyan text-cyan' : 'border-line-2')}>
                {complete ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className={clsx(i === step ? 'inline' : 'hidden md:inline')}>{t(`submit.steps.${k}`)}</span>
            </button>
            {i < STEP_KEYS.length - 1 && <span className={clsx('h-px min-w-3 flex-1', complete ? 'bg-cyan/60' : 'bg-line-2')} />}
          </li>
        )
      })}
    </ol>
  )
}

const Err = ({ msg }: { msg?: string | null }) => (msg ? <p className="mt-1.5 text-xs text-crit" role="alert">{msg}</p> : null)

const DRAFT_KEY = 'civicpulse.draft.v1'

export default function SubmitPetition() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const { upsert } = usePetitions()
  const empty = useMemo<Form>(() => ({ dept: null, title: '', text: '', language: i18n.language || 'en', location_name: '', address: '', latitude: null, longitude: null, location_is_demo: true, locConfirmed: false, confirm: false }), [i18n.language])
  const [params] = useSearchParams()
  const initialDept = DEPARTMENTS.find(d => d === params.get('department'))
  const [f, setF] = useState<Form>(() => ({ ...empty, dept: initialDept ?? null }))
  const [photos, setPhotos] = useState<PendingFile[]>([])
  const [video, setVideo] = useState<PendingFile | null>(null)
  const [step, setStep] = useState(initialDept ? 1 : 0)
  const [touched, setTouched] = useState<Record<number, boolean>>({})
  const [locQuery, setLocQuery] = useState('')
  const [osm, setOsm] = useState<GeoResult[] | null>(null)
  const [osmBusy, setOsmBusy] = useState(false)
  const [geoBusy, setGeoBusy] = useState(false)
  const [geoErr, setGeoErr] = useState<string | null>(null)
  const [phase, setPhase] = useState<'idle' | 'creating' | 'uploading'>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Petition | null>(null)
  const [uploadNote, setUploadNote] = useState<string | null>(null)
  const [matches, setMatches] = useState<DuplicateMatch[] | null>(null)

  // Draft: the citizen's unsent text is kept on this device only, so a closed tab or lost
  // connection doesn't lose it. Photos are not kept. Cleared when the petition is submitted.
  const [draft, setDraft] = useState<{ f: Form; step: number; at: string } | null>(() => {
    try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null'); return d?.f && (d.f.title || d.f.text) ? d : null } catch { return null }
  })
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null)
  useEffect(() => {
    if (draft || result || !(f.title.trim() || f.text.trim())) return
    const id = setTimeout(() => {
      try { const at = new Date().toISOString(); localStorage.setItem(DRAFT_KEY, JSON.stringify({ f, step: Math.min(step, STEP_KEYS.length - 1), at })); setDraftSavedAt(at) } catch { /* storage unavailable */ }
    }, 700)
    return () => clearTimeout(id)
  }, [f, step, draft, result])
  const clearDraft = () => { try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ } setDraftSavedAt(null) }
  const restoreDraft = () => { if (!draft) return; setF({ ...empty, ...draft.f, confirm: false }); setLocQuery(draft.f.location_name); setStep(draft.step); setDraft(null); toast('success', t('submit.draftRestored')) }
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }))

  const speech = useSpeechInput(langByCode(f.language).speech, (txt) => setF((x) => ({ ...x, text: (x.text ? `${x.text} ` : '') + txt })))

  const len = f.text.trim().length
  const errs = {
    dept: f.dept ? null : t('submit.typeHint'),
    title: !f.title.trim() || f.title.length > TITLE_MAX ? t('submit.errTitle') : null,
    text: len < TEXT_MIN ? t('submit.errText', { min: TEXT_MIN }) : len > TEXT_MAX ? t('submit.errTextMax', { max: TEXT_MAX }) : null,
    location: f.latitude == null || !f.location_name.trim() ? t('submit.errLocation') : null,
    confirm: f.confirm ? null : t('submit.errConfirm'),
  }
  const valid = [!errs.dept, !errs.title && !errs.text, true, !errs.location, !errs.confirm]
  const localMatches = useMemo(() => searchLocations(locQuery).slice(0, 6), [locQuery])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const next = () => {
    setTouched((x) => ({ ...x, [step]: true }))
    if (valid[step]) setStep((s) => s + 1)
  }

  const pick = (name: string, lat: number, lng: number, demo: boolean) => {
    setF((x) => ({ ...x, location_name: name, latitude: lat, longitude: lng, location_is_demo: demo, locConfirmed: true }))
    setGeoErr(null)
  }

  const applyExample = (e: (typeof EXAMPLES)[number]) => {
    const loc = DEMO_LOCATIONS.find((l) => l.name === e.loc)!
    setF((x) => ({ ...x, dept: e.d, title: e.title, text: e.text, language: 'en', location_name: loc.name, latitude: loc.lat + 0.0006, longitude: loc.lng - 0.0004, location_is_demo: true, locConfirmed: true }))
    setLocQuery(loc.name)
  }

  const searchOsm = async () => {
    if (!locQuery.trim()) return
    setOsmBusy(true)
    try {
      setOsm(await searchNominatim(`${locQuery}, Coimbatore`, i18n.language))
    } catch (e) {
      setOsm([])
      toast('error', getErrorMessage(e))
    } finally {
      setOsmBusy(false)
    }
  }

  const geolocate = () => {
    if (!window.isSecureContext) { setGeoErr(t('submit.geoInsecure')); return }
    if (!navigator.geolocation) { setGeoErr(t('submit.geoUnsupported')); return }
    setGeoBusy(true)
    setGeoErr(null)
    const ok = (pos: GeolocationPosition) => {
      setGeoBusy(false)
      pick(`Near ${nearestLocation(pos.coords.latitude, pos.coords.longitude).name}`, pos.coords.latitude, pos.coords.longitude, false)
      toast('success', t('submit.geoFound'), t('submit.geoAccuracy', { m: Math.round(pos.coords.accuracy) }))
    }
    const fail = (e: GeolocationPositionError) => {
      setGeoBusy(false)
      setGeoErr(e.code === e.PERMISSION_DENIED
        ? t('submit.geoBlocked')
        : e.code === e.TIMEOUT
          ? t('submit.geoTimeout')
          : t('submit.geoUnavailable'))
    }
    // Fast, low-accuracy fix first (works on most laptops via Wi-Fi), then GPS if that fails.
    navigator.geolocation.getCurrentPosition(ok, (e) => {
      if (e.code === e.PERMISSION_DENIED) return fail(e)
      navigator.geolocation.getCurrentPosition(ok, fail, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 })
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 })
  }

  async function submit() {
    setTouched((x) => ({ ...x, 4: true }))
    if (!valid[4]) return
    setError(null)
    setPhase('creating')
    try {
      const p = await petitionService.create({
        title: f.title.trim(), text: f.text.trim(), language: f.language, department: f.dept && f.dept !== 'unknown' ? f.dept : null,
        location_name: f.location_name.trim(), address: f.address.trim(), latitude: f.latitude!, longitude: f.longitude!, location_is_demo: f.location_is_demo,
      })
      let final = p
      const files = [...photos.map((x) => x.file), ...(video ? [video.file] : [])]
      if (files.length) {
        setPhase('uploading')
        setProgress(0)
        try {
          const up = await petitionService.uploadEvidence(p, files, setProgress)
          final = { ...p, evidence: [...(p.evidence ?? []), ...up.evidence] }
          if (!up.persisted) setUploadNote('The backend does not accept uploads yet: your photos are kept in this browser only.')
        } catch (e) {
          setUploadNote(`Photo upload failed (${getErrorMessage(e)}). Your report was submitted without photos.`)
        }
      }
      setResult(final)
      clearDraft()
      upsert(final)
      setStep(STEP_KEYS.length)
      petitionService.duplicates(final).then(setMatches).catch(() => setMatches([]))
    } catch (e) {
      setError(getErrorMessage(e))
      toast('error', getErrorMessage(e))
    } finally {
      setPhase('idle')
    }
  }

  const reset = () => {
    clearDraft()
    setF(empty)
    setPhotos([])
    setVideo(null)
    setTouched({})
    setLocQuery('')
    setOsm(null)
    setResult(null)
    setMatches(null)
    setUploadNote(null)
    setStep(0)
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-cyan/[0.07] to-transparent" />
      <div className="relative mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
        <p className="eyebrow">{t('submit.eyebrow')}</p>
        <h1 className="mt-1.5 text-3xl font-semibold sm:text-4xl">{t('submit.title')}</h1>
        {draft && !result && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-gold/35 bg-gold/[0.08] px-4 py-3 text-sm" role="status">
            <Save className="size-4 shrink-0 text-gold" />
            <span className="min-w-0 flex-1"><span className="font-medium">{t('submit.draftFound')}</span> <span className="text-muted">“{(draft.f.title || draft.f.text).slice(0, 60)}” · {timeAgo(draft.at)}</span><span className="block text-xs text-dim">{t('submit.draftNote')}</span></span>
            <button type="button" onClick={restoreDraft} className="btn btn-primary btn-sm">{t('submit.draftRestore')}</button>
            <button type="button" onClick={() => { clearDraft(); setDraft(null) }} className="btn btn-ghost btn-sm">{t('submit.draftDiscard')}</button>
          </div>
        )}
        {!draft && draftSavedAt && step < STEP_KEYS.length && <p className="mt-2 flex items-center gap-1.5 text-xs text-dim"><Save className="size-3.5" />{t('submit.draftSaved')}</p>}
        <p className="mt-2 text-muted">{t('submit.lead')}</p>

        <div className="panel mt-8 p-4 sm:p-5"><Stepper step={step} onJump={setStep} /></div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 26, scale: 0.985 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="mt-5">
            {step === 0 && (
              <div className="panel p-5 sm:p-7">
                <h2 className="text-lg font-semibold">{t('submit.typeTitle')}</h2>
                <p className="mt-1 text-sm text-muted">{t('submit.typeHint')}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="radiogroup" aria-label={t('submit.typeTitle')}>
                  {[...DEPARTMENTS, 'unknown' as const].map((d) => {
                    const m = d === 'unknown' ? { icon: CircleHelp, color: '#92A4B8' } : DEPT_META[d]
                    const on = f.dept === d
                    return (
                      <button key={d} type="button" role="radio" aria-checked={on} onClick={() => set('dept', d)}
                        className={clsx('group flex items-start gap-3 rounded-2xl border p-4 text-left transition-all', on ? 'border-cyan bg-cyan/[0.07] shadow-sm' : 'border-line-2 hover:border-cyan/40 hover:bg-tint/[0.02]')}>
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:scale-105" style={{ background: `${m.color}1f`, color: m.color }}><m.icon className="size-5" /></span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-semibold">{t(`dept.${d}`)}{on && <Check className="size-4 text-cyan" />}</span>
                          <span className="mt-0.5 block text-xs leading-snug text-muted">{t(`deptBlurb.${d}`)}</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                {touched[0] && <Err msg={errs.dept} />}
              </div>
            )}

            {step === 1 && (
              <div className="panel space-y-5 p-5 sm:p-7">
                <div className="grid gap-5 sm:grid-cols-[1fr_220px]">
                  <div>
                    <label htmlFor="title" className="label">{t('submit.titleLabel')} <span className="text-crit">*</span></label>
                    <input id="title" className={clsx('field', touched[1] && errs.title && 'border-crit/60')} value={f.title} maxLength={TITLE_MAX + 20} onChange={(e) => set('title', e.target.value)} placeholder={t('submit.titlePh')} />
                    {touched[1] && <Err msg={errs.title} />}
                  </div>
                  <div>
                    <label htmlFor="lang" className="label flex items-center gap-1.5"><Globe className="size-3.5" />{t('submit.langLabel')}</label>
                    <select id="lang" className="field" value={f.language} onChange={(e) => set('language', e.target.value)}>
                      {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native} · {l.english}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="text" className="label mb-0">{t('submit.descLabel')} <span className="text-crit">*</span></label>
                    {speech.supported ? (
                      <button type="button" onClick={speech.listening ? speech.stop : speech.start} className={clsx('btn btn-sm', speech.listening ? 'btn-danger' : 'btn-ghost')} aria-pressed={speech.listening}>
                        {speech.listening ? <><MicOff className="size-3.5" />{t('submit.voiceStop')}</> : <><Mic className="size-3.5" />{t('submit.voice')}</>}
                      </button>
                    ) : <span className="text-[11px] text-dim">{t('submit.voiceUnsupported')}</span>}
                  </div>
                  <div className="relative">
                    <textarea id="text" rows={7} dir="auto" lang={f.language} className={clsx('field resize-y leading-relaxed', touched[1] && errs.text && 'border-crit/60', speech.listening && 'ring-2 ring-crit/30')} value={f.text} onChange={(e) => set('text', e.target.value)} placeholder={t('submit.descPh')} />
                    {speech.listening && <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-crit/15 px-2.5 py-1 text-[11px] text-crit"><span className="size-1.5 animate-pulse rounded-full bg-crit" />{t('submit.listening')}</span>}
                  </div>
                  <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
                    <span>{touched[1] && <Err msg={errs.text} />}{speech.error && <Err msg={speech.error} />}</span>
                    <span className={clsx('shrink-0 tabular-nums', len > TEXT_MAX ? 'text-crit' : len >= TEXT_MIN ? 'text-ok' : 'text-dim')}>{len} / {TEXT_MAX}</span>
                  </div>
                  <p className="mt-1 text-xs text-dim">{t('submit.langHint')}</p>
                </div>
                <div>
                  <p className="label">{t('submit.examples')}</p>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLES.map((e) => (
                      <button key={e.title} type="button" onClick={() => applyExample(e)} className="rounded-full border border-line-2 bg-card px-3 py-1.5 text-xs text-muted transition-colors hover:border-cyan/50 hover:text-fg">
                        <PenLine className="mr-1.5 inline size-3" />{e.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="panel p-5 sm:p-7">
                <h2 className="flex items-center gap-2 text-lg font-semibold"><ImageIcon className="size-5 text-cyan" />{t('submit.evidenceTitle')}</h2>
                <p className="mt-1 mb-5 text-sm text-muted">{t('submit.evidenceHint')}</p>
                <EvidenceUploader photos={photos} setPhotos={setPhotos} video={video} setVideo={setVideo} />
              </div>
            )}

            {step === 3 && (
              <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-[360px_1fr]">
                  <div className="space-y-4 border-b border-line p-5 sm:p-6 lg:border-r lg:border-b-0">
                    <h2 className="text-lg font-semibold">{t('submit.locTitle')}</h2>
                    <div>
                      <label htmlFor="loc" className="label">{t('submit.searchPlace')}</label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
                        <input id="loc" className="field pl-9" value={locQuery} onChange={(e) => { setLocQuery(e.target.value); setOsm(null) }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void searchOsm() } }} placeholder="Gandhipuram" autoComplete="off" />
                      </div>
                    </div>
                    <ul className="max-h-44 space-y-0.5 overflow-auto" aria-label="Demo localities">
                      {localMatches.map((l) => (
                        <li key={l.name}><button type="button" onClick={() => { pick(l.name, l.lat, l.lng, true); setLocQuery(l.name) }} className={clsx('flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm', f.location_name === l.name ? 'bg-cyan/10 text-fg' : 'text-muted hover:bg-tint/5 hover:text-fg')}><MapPin className="size-3.5 shrink-0" />{l.name}</button></li>
                      ))}
                    </ul>
                    <button type="button" onClick={searchOsm} disabled={!locQuery.trim() || osmBusy} className="btn btn-ghost btn-sm w-full">{osmBusy ? <Loader2 className="size-3.5 animate-spin" /> : <Globe className="size-3.5" />}{t('submit.searchOsm')}</button>
                    {osm && (
                      <ul className="space-y-0.5 rounded-xl border border-line p-1">
                        {osm.length ? osm.map((r) => (
                          <li key={r.name}><button type="button" onClick={() => pick(r.name.split(',').slice(0, 3).join(','), r.lat, r.lng, false)} className="w-full rounded-lg px-3 py-1.5 text-left text-xs text-muted hover:bg-tint/5 hover:text-fg">{r.name}</button></li>
                        )) : <li className="px-3 py-2 text-xs text-dim">No OpenStreetMap results.</li>}
                      </ul>
                    )}
                    <button type="button" onClick={geolocate} disabled={geoBusy} className="btn btn-ghost btn-sm w-full">{geoBusy ? <><Loader2 className="size-3.5 animate-spin" />{t('submit.locating')}</> : <><LocateFixed className="size-3.5" />{t('submit.useMyLocation')}</>}</button>
                    {geoErr && <Err msg={geoErr} />}
                    <div>
                      <label htmlFor="addr" className="label">{t('submit.addressLabel')}</label>
                      <input id="addr" className="field" value={f.address} onChange={(e) => set('address', e.target.value)} placeholder={t('submit.addressPh')} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="text-xs text-muted">Lat<input type="number" step="0.00001" className="field mt-1 py-1.5 font-mono text-xs" value={f.latitude ?? ''} onChange={(e) => e.target.value && pick(f.location_name || 'Manual location', Number(e.target.value), f.longitude ?? 76.96, false)} /></label>
                      <label className="text-xs text-muted">Lng<input type="number" step="0.00001" className="field mt-1 py-1.5 font-mono text-xs" value={f.longitude ?? ''} onChange={(e) => e.target.value && pick(f.location_name || 'Manual location', f.latitude ?? 11.01, Number(e.target.value), false)} /></label>
                    </div>
                    <p className="text-[11px] text-dim">{t('submit.demoLocNote')}</p>
                  </div>
                  <div className="flex flex-col">
                    <div className="h-[340px] lg:h-auto lg:min-h-[420px] lg:flex-1">
                      <LocationPicker lat={f.latitude} lng={f.longitude} onPick={(lat, lng) => pick(`Near ${nearestLocation(lat, lng).name}`, lat, lng, false)} />
                    </div>
                    {f.latitude != null ? (
                      <div className="flex items-center gap-3 border-t border-ok/30 bg-ok/[0.07] p-4 text-sm">
                        <CheckCircle2 className="size-5 shrink-0 text-ok" />
                        <span className="min-w-0 flex-1"><span className="font-medium">{t('submit.locSelected')}: {f.location_name}</span><span className="ml-2 font-mono text-xs text-dim">{f.latitude.toFixed(5)}, {f.longitude!.toFixed(5)}</span><span className="block text-xs text-muted">{t('submit.locAdjust')}</span></span>
                        <button type="button" onClick={() => setF((x) => ({ ...x, latitude: null, longitude: null, location_name: '', locConfirmed: false }))} className="btn btn-quiet btn-sm">{t('submit.locClear')}</button>
                      </div>
                    ) : (
                      <p className="flex items-center gap-2 border-t border-line p-4 text-sm text-muted"><MapPin className="size-4 text-cyan" />{t('submit.locHint')}</p>
                    )}
                  </div>
                </div>
                {touched[3] && <div className="px-5 pb-4"><Err msg={errs.location} /></div>}
              </div>
            )}

            {step === 4 && (
              <div className="panel p-5 sm:p-7">
                <h2 className="text-lg font-semibold">{t('submit.reviewTitle')}</h2>
                <dl className="mt-5 divide-y divide-line rounded-xl border border-line">
                  {[
                    { k: t('submit.steps.type'), v: f.dept ? t(`dept.${f.dept}`) : '—', s: 0 },
                    { k: t('submit.titleLabel'), v: f.title, s: 1 },
                    { k: t('submit.descLabel'), v: <span dir="auto" lang={f.language} className="whitespace-pre-line">{f.text}</span>, s: 1 },
                    { k: t('submit.langLabel'), v: `${langByCode(f.language).native} (${langByCode(f.language).english})`, s: 1 },
                    { k: t('submit.steps.evidence'), v: photos.length || video ? (
                      <span className="flex flex-wrap gap-2">{photos.map((p) => <img key={p.id} src={p.url} alt={p.file.name} className="size-14 rounded-lg object-cover" />)}{video && <span className="rounded-lg border border-line px-2 py-1 text-xs">Video: {video.file.name}</span>}</span>
                    ) : '—', s: 2 },
                    { k: t('submit.steps.location'), v: <>{f.location_name}{f.address && <span className="block text-xs text-muted">{f.address}</span>}<span className="block font-mono text-xs text-dim">{f.latitude?.toFixed(5)}, {f.longitude?.toFixed(5)}</span></>, s: 3 },
                  ].map((r) => (
                    <div key={r.k} className="grid gap-1 p-4 sm:grid-cols-[150px_1fr_auto] sm:gap-4">
                      <dt className="text-sm text-muted">{r.k}</dt>
                      <dd className="min-w-0 text-sm break-words">{r.v}</dd>
                      <dd><button type="button" onClick={() => setStep(r.s)} className="text-xs font-medium text-cyan hover:underline">{t('common.edit')}</button></dd>
                    </div>
                  ))}
                </dl>
                <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
                  <input type="checkbox" checked={f.confirm} onChange={(e) => set('confirm', e.target.checked)} className="mt-0.5 size-4 accent-[var(--cp-accent)]" />
                  <span className="text-muted">{t('submit.confirmAccurate')}</span>
                </label>
                {touched[4] && <Err msg={errs.confirm} />}
                {phase === 'uploading' && (
                  <div className="mt-4" role="status">
                    <div className="flex justify-between text-xs text-muted"><span>{t('submit.uploading')}</span><span className="tabular-nums">{progress}%</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-tint/10"><div className="h-full rounded-full bg-cyan transition-all" style={{ width: `${progress}%` }} /></div>
                  </div>
                )}
                {error && <p className="mt-4 rounded-xl border border-crit/30 bg-crit/10 px-4 py-3 text-sm text-crit">{error}</p>}
              </div>
            )}

            {step === STEP_KEYS.length && result && <Success p={result} matches={matches} uploadNote={uploadNote} onReset={reset} />}
          </motion.div>
        </AnimatePresence>

        {step < STEP_KEYS.length && (
          <div className="mt-5 flex items-center justify-between">
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || phase !== 'idle'}><ArrowLeft className="size-4 rtl-flip" /> {t('common.back')}</button>
            {step < STEP_KEYS.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={next}>{t('common.continue')} <ArrowRight className="size-4 rtl-flip" /></button>
            ) : (
              <button type="button" className="btn btn-primary min-w-44" onClick={submit} disabled={phase !== 'idle'}>
                {phase !== 'idle' ? <><Loader2 className="size-4 animate-spin" /> {phase === 'uploading' ? t('submit.uploading') : t('submit.submitting')}</> : <>{t('submit.submitBtn')} <ArrowRight className="size-4 rtl-flip" /></>}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Success({ p, matches, uploadNote, onReset }: { p: Petition; matches: DuplicateMatch[] | null; uploadNote: string | null; onReset: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const copy = () => navigator.clipboard?.writeText(p.reference_code).then(() => toast('success', p.reference_code), () => toast('info', p.reference_code))
  return (
    <div className="space-y-5">
      <div className="panel relative overflow-hidden p-6 text-center sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,color-mix(in_srgb,var(--cp-ok)_18%,transparent),transparent_60%)]" />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="relative mx-auto grid size-16 place-items-center rounded-full bg-ok/15 ring-1 ring-ok/40">
          <motion.svg viewBox="0 0 24 24" className="size-8 text-ok" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} />
          </motion.svg>
        </motion.div>
        <h2 className="relative mt-4 text-2xl font-semibold">{t('submit.successTitle')}</h2>
        <p className="relative mt-1 text-muted">{t('submit.successLead')}</p>
        <div className="relative mt-4 inline-flex items-center gap-3 rounded-xl border border-line-2 bg-bg-2 px-4 py-2.5">
          <span className="font-mono text-xl font-medium tracking-wider text-cyan" data-testid="ref">{p.reference_code}</span>
          <button onClick={copy} className="text-dim hover:text-fg" aria-label={t('common.copy')}><Copy className="size-4" /></button>
        </div>
        <div className="relative mt-3 flex justify-center"><StatusBadge status={p.status} /></div>
        {uploadNote && <p className="relative mx-auto mt-4 max-w-md rounded-xl border border-med/30 bg-med/10 px-4 py-2 text-xs text-med">{uploadNote}</p>}
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Sparkles className="size-4 text-cyan" />
          <h3 className="font-semibold">{t('submit.analysis')}</h3>
          {p.simulated && <DemoTag label="Demo simulation" title="Keyword rules running in the browser in demo mode, not the CivicPulse AI model." />}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5">
            <p className="text-xs text-dim">{t('track.department')}</p>
            <div className="mt-1.5">{p.department ? <DepartmentBadge department={p.department} /> : <span className="text-sm text-muted">{t('submit.notClassified')}</span>}</div>
            {p.department_confidence != null && <p className="mt-1 text-xs text-muted">{pct(p.department_confidence)} confidence</p>}
          </div>
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5"><p className="text-xs text-dim">{t('track.urgency')}</p><div className="mt-1.5"><UrgencyBadge urgency={p.urgency} /></div></div>
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5"><p className="text-xs text-dim">{t('track.location')}</p><p className="mt-1.5 text-sm">{p.location_name}</p></div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs text-dim">Summary</p><p className="mt-1 text-sm font-medium" dir="auto">{p.summary}</p></div>
          <div><p className="text-xs text-dim">Why this urgency</p><p className="mt-1 text-sm text-muted">{p.urgency_reason}</p></div>
        </div>
        {(p.evidence?.length ?? 0) > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">{p.evidence!.filter((e) => e.kind === 'image').map((e) => <img key={e.id} src={e.url} alt={e.file_name} className="size-16 rounded-lg object-cover ring-1 ring-line" />)}</div>
        )}
        <div className="mt-5 rounded-xl border border-line bg-bg-2/50 p-4">
          <p className="flex items-center gap-2 text-sm font-medium"><GitMerge className="size-4 text-cyan" /> {t('submit.similarTitle')}</p>
          {matches == null ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Loader2 className="size-3.5 animate-spin" />{t('common.loading')}</p>
          ) : matches.length ? (
            <ul className="mt-3 space-y-2" data-testid="similar">
              {matches.slice(0, 5).map((m) => (
                <li key={m.reference_code} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0"><span className="font-mono text-xs text-dim">{m.reference_code}</span> <span className="ml-1">{m.summary}</span></span>
                  <span className="shrink-0 font-mono text-xs text-cyan">{Math.round(m.similarity * 100)}%</span>
                </li>
              ))}
              <li className="pt-1 text-xs text-muted">{t('submit.similarLinked')}</li>
            </ul>
          ) : <p className="mt-2 text-sm text-muted">{t('submit.similarNone')}</p>}
        </div>
        {IS_MOCK && <p className="mt-4 text-xs text-dim">In demo mode, results come from simple keyword rules that read English only. With the backend connected, the CivicPulse models produce them.</p>}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link to={`/track/${p.reference_code}`} className="btn btn-primary"><FileText className="size-4" /> {t('submit.trackBtn')}</Link>
        <button onClick={onReset} className="btn btn-ghost"><RotateCcw className="size-4" /> {t('submit.another')}</button>
        <Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-quiet">{t('submit.officialView')} <ArrowRight className="size-4 rtl-flip" /></Link>
      </div>
    </div>
  )
}
