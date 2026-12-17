import { ArrowRight, CheckCircle2, Loader2, RotateCcw, Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/common/PageHeader'
import { AIAnalysisPanel } from '../components/complaints/AIAnalysisPanel'
import { SimilarComplaints } from '../components/complaints/SimilarComplaints'
import { getErrorMessage, USE_MOCK } from '../services/api'
import { complaintService } from '../services/complaintService'
import type { CreateComplaintResponse } from '../types/complaint'

const MIN = 20
const MAX = 2000
// Suggestions only; citizens may type any locality.
const LOCALITIES = ['Adyar', 'Anna Nagar', 'Guindy', 'Mylapore', 'Porur', 'T. Nagar', 'Tambaram', 'Velachery']

export default function SubmitComplaint() {
  const [text, setText] = useState('')
  const [locality, setLocality] = useState('')
  const [reference, setReference] = useState('')
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CreateComplaintResponse | null>(null)

  const len = text.trim().length
  const textError = len < MIN ? `Please describe the problem in at least ${MIN} characters.` : len > MAX ? `Please keep it under ${MAX} characters.` : null
  const localityError = !locality.trim() ? 'Please enter the locality or area.' : null
  const valid = !textError && !localityError

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setTouched(true)
    if (!valid) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await complaintService.create({
        text: text.trim(),
        locality: locality.trim(),
        language: 'en',
        reference: reference.trim() || undefined,
      })
      setResult(res)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setText('')
    setLocality('')
    setReference('')
    setTouched(false)
    setResult(null)
    setError(null)
  }

  if (result) {
    return (
      <div className="animate-fade-in mx-auto max-w-3xl space-y-6">
        <div className="card flex flex-col gap-4 border-emerald-200 bg-emerald-50/60 p-5 sm:flex-row sm:items-center">
          <CheckCircle2 className="size-8 shrink-0 text-emerald-600" />
          <div className="flex-1">
            <p className="font-semibold text-ink-900">Complaint registered</p>
            <p className="text-sm text-ink-600">
              Reference number <span className="font-mono font-medium text-ink-900">{result.id}</span>. Keep it to track the status.
            </p>
          </div>
          <div className="flex gap-2">
            <button onClick={reset} className="btn btn-secondary">
              <RotateCcw className="size-4" /> Submit another
            </button>
            <Link to={`/complaints/${result.id}`} className="btn btn-primary">
              Officer review <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        <AIAnalysisPanel complaint={result} />
        <SimilarComplaints items={result.similar ?? []} locality={result.locality} />
      </div>
    )
  }

  const field = 'transition-colors'
  return (
    <div className="animate-fade-in mx-auto max-w-3xl">
      <PageHeader title="Submit a complaint" description="Describe the problem in your own words. It will be analysed and routed to the right department." />
      <form onSubmit={onSubmit} noValidate className="card space-y-5 p-5 sm:p-6">
        <div>
          <label htmlFor="text" className="label">
            Complaint description <span className="text-red-600">*</span>
          </label>
          <textarea
            id="text"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX + 200}
            className={`input resize-y ${field} ${touched && textError ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
            placeholder="e.g. There has been no water supply on our street for three days. Elderly residents are struggling…"
          />
          <div className="mt-1.5 flex justify-between text-xs">
            <span className="text-red-600">{touched && textError}</span>
            <span className={len > MAX ? 'text-red-600' : len >= MIN ? 'text-ink-500' : 'text-ink-400'}>
              {len} / {MAX}
            </span>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="locality" className="label">
              Locality / area <span className="text-red-600">*</span>
            </label>
            <input
              id="locality"
              list="localities"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className={`input ${touched && localityError ? 'border-red-400' : ''}`}
              placeholder="e.g. Velachery"
            />
            <datalist id="localities">
              {LOCALITIES.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
            {touched && localityError && <p className="mt-1.5 text-xs text-red-600">{localityError}</p>}
          </div>
          <div>
            <label htmlFor="reference" className="label">
              Reference <span className="font-normal text-ink-400">(optional)</span>
            </label>
            <input id="reference" value={reference} onChange={(e) => setReference(e.target.value)} className="input" placeholder="Ward no., landmark or earlier ref." />
          </div>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</p>}

        <div className="flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ink-500">
            {USE_MOCK ? 'Sample data mode: the complaint is stored in this browser only and no AI analysis runs.' : 'Your complaint is analysed automatically and reviewed by an officer.'}
          </p>
          <button type="submit" disabled={submitting} className="btn btn-primary sm:w-44">
            {submitting ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {submitting ? 'Analysing…' : 'Submit complaint'}
          </button>
        </div>
      </form>
    </div>
  )
}
