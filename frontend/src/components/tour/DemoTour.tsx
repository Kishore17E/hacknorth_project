import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Flag, PlayCircle, X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import type { Petition } from '../../types/petition'
import { isOpen, officialUrgency } from '../../utils/analytics'

interface Step { route: (refs: Refs) => string; target: string; title: string; body: string }
interface Refs { critical: string; resolved: string }

/** The 2-minute judge walkthrough: citizen → AI triage → duplicates → escalation → citizen. */
const STEPS: Step[] = [
  { route: () => '/', target: 'hero', title: 'A citizen reports a problem', body: 'Anyone can report in 11 Indian languages, by typing or speaking. No account needed.' },
  { route: () => '/submit', target: 'stepper', title: 'Five short steps', body: 'Petition details, description, photos (phone photos are resized automatically), a map pin, then review. The citizen gets a reference number to track it.' },
  { route: () => '/admin', target: 'kpis', title: 'Municipal Triage Overview', body: 'Officials see what needs attention now: new submissions, critical cases, pending work and duplicates across the 6 departments.' },
  { route: () => '/admin', target: 'urgent', title: 'Urgent triage queue', body: 'Critical and high petitions come first, each with the reason for its urgency, time left against the target, and one-click actions.' },
  { route: (r) => `/admin/petitions/${r.critical}`, target: 'explain', title: 'Why this decision', body: 'The words that drove the department and urgency are highlighted, with confidence and the runner-up department, so an officer can verify the AI in seconds.' },
  { route: (r) => `/admin/petitions/${r.critical}?tab=duplicates`, target: 'merge', title: 'Duplicates become one incident', body: 'Similar reports are found automatically. The officer confirms they are the same incident and merges them: one team, one status, every citizen kept informed.' },
  { route: () => '/admin/escalations', target: 'escalations', title: 'Nothing slips through', body: 'Petitions past their target go to a supervisor, then the department head. Petitions a citizen reopened escalate too.' },
  { route: () => '/admin/map', target: 'hotspots', title: 'City hotspot map', body: 'Repeat complaints cluster into hotspots, pointing to root causes such as a shared pipeline or a dangerous road stretch.' },
  { route: (r) => `/track/${r.resolved}`, target: 'feedback', title: 'The citizen closes the loop', body: 'The citizen tracks progress and rates the fix. If it is not fixed, one click reopens it and it jumps back up the queue.' },
  { route: () => '/transparency', target: 'transparency', title: 'Public transparency', body: 'Anyone can see how each department performs: resolution rate, time to fix and satisfaction, with no personal data.' },
]

interface TourCtx { start: () => void; active: boolean }
const Ctx = createContext<TourCtx>({ start: () => {}, active: false })
export const useTour = () => useContext(Ctx)

function pickRefs(ps: Petition[]): Refs {
  const crit = ps.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical').sort((a, b) => (b.duplicate_count ?? 0) - (a.duplicate_count ?? 0))
  const resolved = ps.find((p) => p.status === 'Resolved' && !p.feedback) ?? ps.find((p) => !isOpen(p))
  return { critical: crit[0]?.reference_code ?? ps[0]?.reference_code ?? '', resolved: resolved?.reference_code ?? ps[0]?.reference_code ?? '' }
}

export function TourProvider({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<number | null>(null)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { allPetitions } = usePetitions()
  const { settings, update } = useSettings()
  const refs = useMemo(() => pickRefs(allPetitions), [allPetitions])

  const start = useCallback(() => {
    if (!settings.signedIn || settings.demoRole !== 'admin') update({ signedIn: true, demoRole: 'admin', demoDepartment: null })
    setStep(0)
  }, [settings.signedIn, settings.demoRole, update])

  const s = step == null ? null : STEPS[step]
  const target = s ? s.route(refs) : null

  useEffect(() => {
    if (target && `${pathname}${search}` !== target) navigate(target)
  }, [target]) // eslint-disable-line react-hooks/exhaustive-deps

  // highlight the step's element, re-applying it if the page re-renders that part
  useEffect(() => {
    if (!s) return
    let scrolled = false
    const timer = setInterval(() => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${s.target}"]`)
      if (!el) return
      if (!el.classList.contains('tour-highlight')) {
        document.querySelectorAll('.tour-highlight').forEach((x) => x !== el && x.classList.remove('tour-highlight'))
        el.classList.add('tour-highlight')
      }
      if (!scrolled) { scrolled = true; el.scrollIntoView({ behavior: 'smooth', block: 'center' }) }
    }, 200)
    return () => { clearInterval(timer); document.querySelectorAll('.tour-highlight').forEach((x) => x.classList.remove('tour-highlight')) }
  }, [s, pathname, search])

  useEffect(() => {
    if (step == null) return
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStep(null)
      if (e.key === 'ArrowRight') setStep((x) => (x == null ? x : Math.min(STEPS.length - 1, x + 1)))
      if (e.key === 'ArrowLeft') setStep((x) => (x == null ? x : Math.max(0, x - 1)))
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [step])

  return (
    <Ctx.Provider value={{ start, active: step != null }}>
      {children}
      <AnimatePresence>
        {s && step != null && (
          <motion.div data-tour-overlay role="dialog" aria-label="Guided demo tour" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed right-4 bottom-4 z-[1600] w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-cyan/50 bg-card p-5 shadow-2xl shadow-black/40">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-cyan px-2 py-0.5 font-mono text-[11px] font-semibold text-on-accent">{step + 1} / {STEPS.length}</span>
              <span className="text-[11px] font-semibold tracking-wide text-dim uppercase">Guided demo</span>
              <button onClick={() => setStep(null)} className="ml-auto text-dim hover:text-fg" aria-label="Exit tour"><X className="size-4" /></button>
            </div>
            <h2 className="mt-3 text-lg font-semibold">{s.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{s.body}</p>
            <div className="mt-4 flex gap-1">{STEPS.map((_, i) => <button key={i} onClick={() => setStep(i)} aria-label={`Go to step ${i + 1}`} className={`h-1.5 flex-1 rounded-full transition ${i <= step ? 'bg-cyan' : 'bg-tint/15'}`} />)}</div>
            <div className="mt-4 flex items-center justify-between">
              <button onClick={() => setStep(step - 1)} disabled={step === 0} className="btn btn-ghost btn-sm"><ArrowLeft className="size-3.5" /> Back</button>
              {step < STEPS.length - 1
                ? <button onClick={() => setStep(step + 1)} className="btn btn-primary btn-sm">Next <ArrowRight className="size-3.5" /></button>
                : <button onClick={() => { setStep(null); navigate('/admin') }} className="btn btn-primary btn-sm"><Flag className="size-3.5" /> Finish</button>}
            </div>
            <p className="mt-3 text-[11px] text-dim">Use ← → keys · Esc to exit · runs on synthetic demo data</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}

export function TourButton({ className = 'btn btn-ghost btn-sm', label = 'Demo tour', iconOnly }: { className?: string; label?: string; iconOnly?: boolean }) {
  const { start, active } = useTour()
  return <button onClick={start} disabled={active} className={className} title={label} aria-label={label}><PlayCircle className="size-4" />{iconOnly ? <span className="hidden 2xl:inline">{label}</span> : label}</button>
}
