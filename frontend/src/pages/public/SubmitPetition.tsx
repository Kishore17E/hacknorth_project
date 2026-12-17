import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Copy, Crosshair, FileText, GitMerge, Loader2, MapPin, PenLine, RotateCcw, Search, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LocationPicker } from '../../components/maps/LocationPicker'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { usePetitions } from '../../context/PetitionsContext'
import { useToast } from '../../context/ToastContext'
import { CITY, DEMO_LOCATIONS, nearestLocation, searchLocations } from '../../data/locations'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import { DEPARTMENTS, type Department, type DuplicateMatch, type Petition } from '../../types/petition'
import { pct } from '../../utils/format'

const STEPS = ['Describe', 'Location', 'Review', 'Submitted'] as const
const TITLE_MAX = 100
const TEXT_MIN = 30
const TEXT_MAX = 2000

const EXAMPLES = [
  { title: 'Water pipe leaking near Central Bus Stand', text: 'A water pipe is leaking near Central Bus Stand. Water has been flowing onto the road since this morning.', loc: 'Central Bus Stand, Gandhipuram' },
  { title: 'Broken pipeline at Gandhipuram bus stand', text: 'The pipeline near the Gandhipuram bus stand is broken and clean water is wasting on the platform. People are slipping.', loc: 'Central Bus Stand, Gandhipuram' },
  { title: 'Live wire hanging after storm', text: 'An electric wire is hanging low and sparking over the road near our school in Race Course after last night’s storm.', loc: 'Race Course' },
  { title: 'Garbage not collected for a week', text: 'Garbage on our street in Ukkadam has not been collected for over a week and the bins are overflowing.', loc: 'Ukkadam' },
]

interface Form {
  title: string
  text: string
  department: Department | ''
  location_name: string
  latitude: number | null
  longitude: number | null
  location_is_demo: boolean
  confirm: boolean
}

const EMPTY: Form = { title: '', text: '', department: '', location_name: '', latitude: null, longitude: null, location_is_demo: true, confirm: false }

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3" aria-label="Progress">
      {STEPS.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2 sm:gap-3 last:flex-none">
          <span className={clsx('flex items-center gap-2 text-xs font-medium sm:text-sm', i <= step ? 'text-fg' : 'text-dim')} aria-current={i === step ? 'step' : undefined}>
            <span className={clsx('grid size-7 shrink-0 place-items-center rounded-full border text-xs transition-colors', i < step || step === STEPS.length - 1 ? 'border-cyan bg-cyan text-[#04121c]' : i === step ? 'border-cyan text-cyan' : 'border-line-2')}>
              {i < step || step === STEPS.length - 1 ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className="hidden sm:inline">{s}</span>
          </span>
          {i < STEPS.length - 1 && <span className={clsx('h-px flex-1 transition-colors', i < step ? 'bg-cyan/60' : 'bg-line-2')} />}
        </li>
      ))}
    </ol>
  )
}

function FieldError({ msg }: { msg?: string | null }) {
  return msg ? <p className="mt-1.5 text-xs text-crit">{msg}</p> : null
}

export default function SubmitPetition() {
  const toast = useToast()
  const { upsert } = usePetitions()
  const [step, setStep] = useState(0)
  const [f, setF] = useState<Form>(EMPTY)
  const [touched, setTouched] = useState<Record<number, boolean>>({})
  const [locQuery, setLocQuery] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Petition | null>(null)
  const [matches, setMatches] = useState<DuplicateMatch[] | null>(null)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }))

  const len = f.text.trim().length
  const errs = {
    title: !f.title.trim() ? 'Give your petition a short title.' : f.title.length > TITLE_MAX ? `Keep the title under ${TITLE_MAX} characters.` : null,
    text: len < TEXT_MIN ? `Please describe the problem in at least ${TEXT_MIN} characters (${len}/${TEXT_MIN}).` : len > TEXT_MAX ? `Please keep it under ${TEXT_MAX} characters.` : null,
    location: !f.location_name.trim() || f.latitude == null ? 'Choose a location from the list or click on the map.' : null,
    confirm: !f.confirm ? 'Please confirm the details are accurate.' : null,
  }
  const stepValid = [!errs.title && !errs.text, !errs.location, !errs.confirm]
  const suggestions = useMemo(() => searchLocations(locQuery).slice(0, 6), [locQuery])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [step])

  const next = () => {
    setTouched((t) => ({ ...t, [step]: true }))
    if (stepValid[step]) setStep((s) => s + 1)
  }

  const pickLocation = (name: string, lat: number, lng: number, demo = true) => {
    setF((x) => ({ ...x, location_name: name, latitude: lat, longitude: lng, location_is_demo: demo }))
    setLocQuery(name)
  }

  const applyExample = (e: (typeof EXAMPLES)[number]) => {
    const loc = DEMO_LOCATIONS.find((l) => l.name === e.loc)!
    setF((x) => ({ ...x, title: e.title, text: e.text, location_name: loc.name, latitude: loc.lat + 0.0006, longitude: loc.lng - 0.0004, location_is_demo: true }))
    setLocQuery(loc.name)
  }

  async function submit() {
    setTouched((t) => ({ ...t, 2: true }))
    if (!stepValid[2]) return
    setSubmitting(true)
    setError(null)
    try {
      const p = await petitionService.create({
        title: f.title.trim(), text: f.text.trim(), department: f.department || null,
        location_name: f.location_name.trim(), latitude: f.latitude!, longitude: f.longitude!, location_is_demo: f.location_is_demo,
      })
      setResult(p)
      upsert(p)
      setStep(3)
      petitionService.duplicates(p).then(setMatches).catch(() => setMatches([]))
    } catch (e) {
      setError(getErrorMessage(e))
      toast('error', 'Submission failed', getErrorMessage(e))
    } finally {
      setSubmitting(false)
    }
  }

  const reset = () => {
    setF(EMPTY)
    setTouched({})
    setLocQuery('')
    setResult(null)
    setMatches(null)
    setStep(0)
  }

  return (
    <div className="relative">
      <div className="grid-bg pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(black,transparent)]" />
      <div className="relative mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
        <p className="eyebrow">Citizen portal</p>
        <h1 className="mt-1.5 text-3xl font-semibold sm:text-4xl">Submit a petition</h1>
        <p className="mt-2 max-w-2xl text-muted">Describe the problem in your own words. It will be routed to the right department and prioritised. An official reviews every petition.</p>

        <div className="panel mt-8 p-4 sm:p-5"><Stepper step={step} /></div>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="mt-5">
            {/* STEP 1 */}
            {step === 0 && (
              <div className="panel space-y-5 p-5 sm:p-7">
                <div>
                  <label htmlFor="title" className="label">Petition title <span className="text-crit">*</span></label>
                  <input id="title" className={clsx('field', touched[0] && errs.title && 'border-crit/60')} value={f.title} maxLength={TITLE_MAX + 20} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Water pipe leaking near Central Bus Stand" />
                  {touched[0] && <FieldError msg={errs.title} />}
                </div>
                <div>
                  <label htmlFor="text" className="label">What is the problem? <span className="text-crit">*</span></label>
                  <textarea id="text" rows={7} className={clsx('field resize-y leading-relaxed', touched[0] && errs.text && 'border-crit/60')} value={f.text} onChange={(e) => set('text', e.target.value)}
                    placeholder="Describe what is happening, since when, and who is affected." />
                  <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
                    <span>{touched[0] && <FieldError msg={errs.text} />}</span>
                    <span className={clsx('shrink-0 tabular-nums', len > TEXT_MAX ? 'text-crit' : len >= TEXT_MIN ? 'text-ok' : 'text-dim')}>{len} / {TEXT_MAX}</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="dept" className="label">Department <span className="font-normal text-dim">(optional)</span></label>
                  <select id="dept" className="field" value={f.department} onChange={(e) => set('department', e.target.value as Department | '')}>
                    <option value="">I’m not sure: let CivicPulse classify it</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                  <p className="mt-1.5 text-xs text-dim">Your choice is used as a hint. The department is confirmed by an official.</p>
                </div>
                <div>
                  <p className="label">Need inspiration? Try an example</p>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLES.map((e) => (
                      <button key={e.title} type="button" onClick={() => applyExample(e)} className="rounded-full border border-line-2 bg-white/[0.03] px-3 py-1.5 text-xs text-muted transition-colors hover:border-cyan/50 hover:text-fg">
                        <PenLine className="mr-1.5 inline size-3" />{e.title}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 1 && (
              <div className="panel overflow-hidden">
                <div className="grid lg:grid-cols-[340px_1fr]">
                  <div className="space-y-4 border-b border-line p-5 sm:p-6 lg:border-r lg:border-b-0">
                    <div>
                      <label htmlFor="loc" className="label">Search a locality <span className="text-crit">*</span></label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
                        <input id="loc" className="field pl-9" value={locQuery} onChange={(e) => setLocQuery(e.target.value)} placeholder="e.g. Gandhipuram" autoComplete="off" />
                      </div>
                    </div>
                    <ul className="max-h-56 space-y-1 overflow-auto" aria-label="Matching localities">
                      {suggestions.map((l) => (
                        <li key={l.name}>
                          <button type="button" onClick={() => pickLocation(l.name, l.lat, l.lng)}
                            className={clsx('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors', f.location_name === l.name ? 'bg-cyan/10 text-fg' : 'text-muted hover:bg-white/5 hover:text-fg')}>
                            <MapPin className="size-3.5 shrink-0" />{l.name}
                          </button>
                        </li>
                      ))}
                      {!suggestions.length && <li className="px-3 py-2 text-sm text-dim">No match. Click on the map to drop a pin.</li>}
                    </ul>
                    <button type="button" className="btn btn-ghost btn-sm w-full" onClick={() => pickLocation(CITY.name.replace(' (demo city)', ' city centre'), CITY.lat, CITY.lng)}>
                      <Crosshair className="size-3.5" /> Use demo location (city centre)
                    </button>
                    <div className="rounded-xl border border-line bg-bg-2/60 p-3 text-xs">
                      <p className="text-muted">Selected</p>
                      <p className="mt-0.5 font-medium">{f.location_name || '—'}</p>
                      {f.latitude != null && <p className="mt-0.5 font-mono text-[11px] text-dim">{f.latitude.toFixed(5)}, {f.longitude!.toFixed(5)}</p>}
                      <p className="mt-2 text-[11px] text-med/90">Demo locations are approximate and for demonstration only.</p>
                    </div>
                    {touched[1] && <FieldError msg={errs.location} />}
                  </div>
                  <div className="h-[340px] lg:h-[460px]">
                    <LocationPicker lat={f.latitude} lng={f.longitude} onPick={(lat, lng) => {
                      const near = nearestLocation(lat, lng)
                      pickLocation(`Near ${near.name}`, lat, lng)
                    }} />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 2 && (
              <div className="panel p-5 sm:p-7">
                <h2 className="text-lg font-semibold">Review your petition</h2>
                <dl className="mt-5 divide-y divide-line rounded-xl border border-line">
                  {[
                    { k: 'Title', v: f.title, edit: 0 },
                    { k: 'Description', v: <span className="whitespace-pre-line">{f.text}</span>, edit: 0 },
                    { k: 'Department', v: f.department || 'Let CivicPulse classify', edit: 0 },
                    { k: 'Location', v: <>{f.location_name}<span className="ml-2 font-mono text-xs text-dim">{f.latitude?.toFixed(4)}, {f.longitude?.toFixed(4)}</span></>, edit: 1 },
                  ].map((r) => (
                    <div key={r.k} className="grid gap-1 p-4 sm:grid-cols-[140px_1fr_auto] sm:gap-4">
                      <dt className="text-sm text-muted">{r.k}</dt>
                      <dd className="text-sm">{r.v}</dd>
                      <dd><button type="button" onClick={() => setStep(r.edit)} className="text-xs font-medium text-cyan hover:underline">Edit</button></dd>
                    </div>
                  ))}
                </dl>
                <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm">
                  <input type="checkbox" checked={f.confirm} onChange={(e) => set('confirm', e.target.checked)} className="mt-0.5 size-4 accent-[#53E0D0]" />
                  <span className="text-muted">I confirm these details are accurate to the best of my knowledge.</span>
                </label>
                {touched[2] && <FieldError msg={errs.confirm} />}
                {error && <p className="mt-4 rounded-xl border border-crit/30 bg-crit/10 px-4 py-3 text-sm text-crit">{error}</p>}
              </div>
            )}

            {/* STEP 4 */}
            {step === 3 && result && <Success p={result} matches={matches} onReset={reset} />}
          </motion.div>
        </AnimatePresence>

        {step < 3 && (
          <div className="mt-5 flex items-center justify-between">
            <button type="button" className="btn btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || submitting}><ArrowLeft className="size-4" /> Back</button>
            {step < 2 ? (
              <button type="button" className="btn btn-primary" onClick={next}>Continue <ArrowRight className="size-4" /></button>
            ) : (
              <button type="button" className="btn btn-primary min-w-44" onClick={submit} disabled={submitting}>
                {submitting ? <><Loader2 className="size-4 animate-spin" /> Analysing petition…</> : <>Submit petition <ArrowRight className="size-4" /></>}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Success({ p, matches, onReset }: { p: Petition; matches: DuplicateMatch[] | null; onReset: () => void }) {
  const toast = useToast()
  const copy = () => navigator.clipboard?.writeText(p.reference_code).then(() => toast('success', 'Reference copied', p.reference_code), () => toast('info', 'Your reference number', p.reference_code))
  return (
    <div className="space-y-5">
      <div className="panel relative overflow-hidden p-6 text-center sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(61,220,151,0.16),transparent_60%)]" />
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="relative mx-auto grid size-16 place-items-center rounded-full bg-ok/15 ring-1 ring-ok/40">
          <motion.svg viewBox="0 0 24 24" className="size-8 text-ok" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} />
          </motion.svg>
        </motion.div>
        <h2 className="relative mt-4 text-2xl font-semibold">Petition submitted</h2>
        <p className="relative mt-1 text-muted">Keep this reference number to track progress.</p>
        <div className="relative mt-4 inline-flex items-center gap-3 rounded-xl border border-line-2 bg-bg-2 px-4 py-2.5">
          <span className="font-mono text-xl font-medium tracking-wider text-cyan">{p.reference_code}</span>
          <button onClick={copy} className="text-dim hover:text-fg" aria-label="Copy reference number"><Copy className="size-4" /></button>
        </div>
        <div className="relative mt-3 flex justify-center"><StatusBadge status={p.status} /></div>
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Sparkles className="size-4 text-cyan" />
          <h3 className="font-semibold">Automatic analysis</h3>
          {p.simulated && <DemoTag label="Demo simulation" title="Keyword rules running in the browser in demo mode, not the CivicPulse AI model." />}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5">
            <p className="text-xs text-dim">Department</p>
            <div className="mt-1.5"><DepartmentBadge department={p.department} /></div>
            {p.department_confidence != null && <p className="mt-1 text-xs text-muted">{pct(p.department_confidence)} confidence</p>}
          </div>
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5">
            <p className="text-xs text-dim">Urgency</p>
            <div className="mt-1.5"><UrgencyBadge urgency={p.urgency} /></div>
          </div>
          <div className="rounded-xl border border-line bg-bg-2/50 p-3.5">
            <p className="text-xs text-dim">Location</p>
            <p className="mt-1.5 text-sm">{p.location_name}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs text-dim">Summary</p><p className="mt-1 text-sm font-medium">{p.summary}</p></div>
          <div><p className="text-xs text-dim">Why this urgency</p><p className="mt-1 text-sm text-muted">{p.urgency_reason}</p></div>
        </div>
        <div className="mt-5 rounded-xl border border-line bg-bg-2/50 p-4">
          <p className="flex items-center gap-2 text-sm font-medium"><GitMerge className="size-4 text-cyan" /> Similar earlier petitions</p>
          {matches == null ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Loader2 className="size-3.5 animate-spin" /> Checking for related petitions…</p>
          ) : matches.length ? (
            <ul className="mt-3 space-y-2">
              {matches.slice(0, 5).map((m) => (
                <li key={m.reference_code} className="flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0"><span className="font-mono text-xs text-dim">{m.reference_code}</span> <span className="ml-1">{m.summary}</span></span>
                  <span className="shrink-0 font-mono text-xs text-cyan">{Math.round(m.similarity * 100)}%</span>
                </li>
              ))}
              <li className="pt-1 text-xs text-muted">Your report has been linked so officials can see the problem is recurring.</li>
            </ul>
          ) : (
            <p className="mt-2 text-sm text-muted">No similar petitions found. This looks like a new issue.</p>
          )}
        </div>
        {IS_MOCK && <p className="mt-4 text-xs text-dim">In demo mode, results come from simple keyword rules. With the backend connected, the CivicPulse models produce them.</p>}
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <Link to={`/track/${p.reference_code}`} className="btn btn-primary"><FileText className="size-4" /> Track this petition</Link>
        <button onClick={onReset} className="btn btn-ghost"><RotateCcw className="size-4" /> Submit another</button>
        <Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-quiet">Open in official view <ArrowRight className="size-4" /></Link>
      </div>
    </div>
  )
}
