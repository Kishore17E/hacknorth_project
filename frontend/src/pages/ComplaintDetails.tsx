import { ArrowLeft, CalendarDays, MapPin, Tag } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { StatusBadge, UrgencyBadge } from '../components/common/Badges'
import { ErrorState, LoadingState } from '../components/common/States'
import { AIAnalysisPanel } from '../components/complaints/AIAnalysisPanel'
import { OfficerReviewPanel } from '../components/complaints/OfficerReviewPanel'
import { SimilarComplaints } from '../components/complaints/SimilarComplaints'
import { useAsync } from '../hooks/useAsync'
import { complaintService } from '../services/complaintService'
import { formatDateTime } from '../utils/format'

export default function ComplaintDetails() {
  const { id = '' } = useParams()
  const complaint = useAsync(() => complaintService.get(id), [id])
  const similar = useAsync(() => complaintService.similar(id), [id])
  const c = complaint.data

  return (
    <div className="animate-fade-in">
      <Link to="/complaints" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900">
        <ArrowLeft className="size-4" /> All complaints
      </Link>

      {complaint.loading && !c ? (
        <LoadingState label="Loading complaint…" />
      ) : complaint.error ? (
        <div className="card">
          <ErrorState message={complaint.error} onRetry={complaint.reload} />
        </div>
      ) : c ? (
        <>
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-ink-500">{c.id}</span>
              <UrgencyBadge urgency={c.urgency} />
              <StatusBadge status={c.status} />
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{c.summary}</h1>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" /> {c.locality}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4" /> {formatDateTime(c.created_at)}
              </span>
              {c.reference && (
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="size-4" /> Ref: {c.reference}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <section className="card p-5">
                <h2 className="text-xs font-medium tracking-wide text-ink-500 uppercase">Complaint as submitted by citizen</h2>
                <p className="mt-2 leading-relaxed whitespace-pre-line text-ink-800">{c.text}</p>
              </section>
              <AIAnalysisPanel complaint={c} />
              <SimilarComplaints items={similar.data} locality={c.locality} loading={similar.loading} error={similar.error} onRetry={similar.reload} />
            </div>
            <div className="lg:sticky lg:top-6 lg:self-start">
              <OfficerReviewPanel key={c.id} complaint={c} onUpdated={(u) => complaint.setData(u)} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
