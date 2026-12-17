import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, CheckCircle2, Clock, Loader2, MapPin, MessageSquare, Search } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StatusTimeline } from '../../components/petitions/StatusTimeline'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { ErrorState } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { trackingService } from '../../services/trackingService'
import type { Petition } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate, fmtDateTime, timeAgo } from '../../utils/format'

export default function TrackPetition() {
  const { ref } = useParams()
  const navigate = useNavigate()
  const { petitions } = usePetitions()
  const [input, setInput] = useState(ref ?? '')
  const [p, setP] = useState<Petition | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ref) {
      setP(null)
      setError(null)
      return
    }
    setInput(ref)
    let alive = true
    setLoading(true)
    setError(null)
    trackingService
      .byReference(ref)
      .then((r) => alive && setP(r))
      .catch((e) => alive && (setP(null), setError(getErrorMessage(e))))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [ref])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = input.trim().toUpperCase()
    if (v) navigate(`/track/${encodeURIComponent(v)}`)
  }

  const samples = useMemo(() => [...petitions].filter((x) => x.status !== 'Submitted').slice(0, 3).map((x) => x.reference_code), [petitions])
  const latest = p?.timeline?.[p.timeline.length - 1]

  return (
    <div className="relative">
      <div className="grid-bg pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(black,transparent)]" />
      <div className="relative mx-auto max-w-4xl px-4 pt-8 pb-20 sm:px-6">
        <p className="eyebrow">Citizen portal</p>
        <h1 className="mt-1.5 text-3xl font-semibold sm:text-4xl">Track your petition</h1>
        <p className="mt-2 text-muted">Enter the reference number you received when you submitted your petition.</p>

        <form onSubmit={submit} className="panel mt-8 flex flex-col gap-3 p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-dim" />
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. CP-26A1B2" aria-label="Reference number" className="field h-12 pl-10 font-mono tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case" />
          </div>
          <button className="btn btn-primary h-12 px-6" disabled={!input.trim() || loading}>{loading ? <Loader2 className="size-4 animate-spin" /> : <>Track <ArrowRight className="size-4" /></>}</button>
        </form>
        {IS_MOCK && samples.length > 0 && !ref && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-dim">
            <DemoTag /> Try a demo reference:
            {samples.map((s) => <Link key={s} to={`/track/${s}`} className="font-mono text-cyan hover:underline">{s}</Link>)}
          </p>
        )}

        {loading && (
          <div className="panel mt-6 flex items-center justify-center gap-2 p-10 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> Looking up {ref}…</div>
        )}
        {!loading && error && (
          <div className="panel mt-6"><ErrorState message={error.includes('No petition') ? `We couldn’t find a petition with reference ${ref}. Check the number and try again.` : error} /></div>
        )}

        {!loading && p && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-5">
            <div className="panel p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm text-cyan">{p.reference_code}</span>
                <StatusBadge status={p.status} />
                <UrgencyBadge urgency={officialUrgency(p)} />
              </div>
              <h2 className="mt-3 text-xl font-semibold">{p.summary}</h2>
              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div><p className="text-xs text-dim">Assigned department</p><div className="mt-1"><DepartmentBadge department={officialDepartment(p)} /></div></div>
                <div><p className="text-xs text-dim">Submitted</p><p className="mt-1 flex items-center gap-1.5"><CalendarDays className="size-3.5 text-dim" />{fmtDate(p.created_at)}</p></div>
                <div><p className="text-xs text-dim">Location</p><p className="mt-1 flex items-center gap-1.5"><MapPin className="size-3.5 text-dim" />{p.location_name ?? '—'}</p></div>
              </div>
              <div className="mt-6 border-t border-line pt-6"><StatusTimeline p={p} orientation="horizontal" /></div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="panel p-5">
                <p className="flex items-center gap-2 text-sm font-semibold"><MessageSquare className="size-4 text-cyan" /> Latest update</p>
                {latest ? (
                  <>
                    <p className="mt-3 text-sm">{latest.note ?? `Status changed to ${latest.status}.`}</p>
                    <p className="mt-1 text-xs text-dim">{fmtDateTime(latest.at)} · {timeAgo(latest.at)}</p>
                  </>
                ) : <p className="mt-3 text-sm text-muted">Your petition has been received.</p>}
              </div>
              <div className="panel p-5">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  {p.status === 'Resolved' ? <CheckCircle2 className="size-4 text-ok" /> : <Clock className="size-4 text-med" />} Resolution
                </p>
                {p.status === 'Resolved' ? (
                  <>
                    <p className="mt-3 text-sm">{p.resolution_note ?? 'Marked as resolved.'}</p>
                    <p className="mt-1 text-xs text-dim">Resolved {fmtDateTime(p.resolved_at)}{p.resolved_at && ` · ${Math.max(1, Math.round((new Date(p.resolved_at).getTime() - new Date(p.created_at).getTime()) / 86_400_000))} day(s) after submission`}</p>
                  </>
                ) : (
                  <p className="mt-3 text-sm text-muted">Not resolved yet. You’ll see the outcome here once the department completes the work.</p>
                )}
              </div>
            </div>

            <details className="panel group p-5">
              <summary className="cursor-pointer text-sm font-semibold">Full history & your original text</summary>
              <div className="mt-5 grid gap-6 md:grid-cols-2">
                <StatusTimeline p={p} />
                <p className="rounded-xl border border-line bg-bg-2/50 p-4 text-sm leading-relaxed whitespace-pre-line text-muted">{p.text}</p>
              </div>
            </details>
          </motion.div>
        )}

        {!ref && !loading && (
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              { t: 'Where is my number?', d: 'It’s shown right after you submit, and starts with “CP-”.' },
              { t: 'How long does it take?', d: 'Critical petitions are handled first. Urgency is shown on your tracking page.' },
              { t: 'Lost your number?', d: 'Submit a new petition. Similar reports are linked automatically.' },
            ].map((x) => (
              <div key={x.t} className="panel p-4"><p className="text-sm font-medium">{x.t}</p><p className="mt-1 text-sm text-muted">{x.d}</p></div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
