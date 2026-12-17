import { ArrowLeft, CalendarDays, Clock, FileText, Lightbulb, MapPin, Tag } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { AIAnalysisPanel } from '../../components/petitions/AIAnalysisPanel'
import { DuplicatePanel } from '../../components/petitions/DuplicatePanel'
import { HumanReviewPanel } from '../../components/petitions/HumanReviewPanel'
import { RecommendationCard } from '../../components/petitions/RecommendationCard'
import { StatusTimeline } from '../../components/petitions/StatusTimeline'
import { DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Panel } from '../../components/ui/Panel'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { useConfirm } from '../../context/ConfirmContext'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import { recommendationService } from '../../services/recommendationService'
import type { DuplicateDecision, DuplicateMatch, Petition, Recommendation, ReviewInput } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDateTime, timeAgo } from '../../utils/format'

export default function PetitionDetail() {
  const { ref = '' } = useParams()
  const { petitions, upsert } = usePetitions()
  const { settings } = useSettings()
  const toast = useToast()
  const confirm = useConfirm()
  const [p, setP] = useState<Petition | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [matches, setMatches] = useState<DuplicateMatch[] | null>(null)
  const [dupLoading, setDupLoading] = useState(true)
  const [dupError, setDupError] = useState<string | null>(null)
  const [recs, setRecs] = useState<Recommendation[] | null>(null)
  const [saving, setSaving] = useState(false)
  const [busyDup, setBusyDup] = useState<string | null>(null)

  const loadDuplicates = useCallback((pet: Petition) => {
    setDupLoading(true)
    setDupError(null)
    petitionService.duplicates(pet).then(setMatches).catch((e) => setDupError(getErrorMessage(e))).finally(() => setDupLoading(false))
  }, [])

  const load = useCallback(() => {
    setLoading(true)
    setError(null)
    setMatches(null)
    setRecs(null)
    petitionService
      .get(ref)
      .then((pet) => {
        setP(pet)
        loadDuplicates(pet)
      })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [ref, loadDuplicates])

  useEffect(load, [load])

  useEffect(() => {
    if (!p) return
    recommendationService.forPetition(p, petitions.length ? petitions : [p]).then(setRecs).catch(() => setRecs([]))
  }, [p, petitions])

  async function applyReview(input: ReviewInput, summary: string) {
    if (!p) return
    setSaving(true)
    try {
      const res = await petitionService.review(p, input, settings.name)
      setP(res.petition)
      upsert(res.petition)
      if (!res.persisted) toast('warn', 'Saved for this session only', 'The backend does not support saving this yet (PATCH /api/petitions/{id}/review). Status changes are saved.')
      else if (settings.notifyStatus || !input.status) toast('success', 'Decision recorded', summary)
    } catch (e) {
      toast('error', 'Could not save', getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  async function decideDuplicate(m: DuplicateMatch, d: DuplicateDecision) {
    if (!p) return
    if (d === 'confirmed') {
      const ok = await confirm({ title: 'Confirm duplicate?', body: <>Mark <span className="font-mono text-cyan">{m.reference_code}</span> as describing the same incident as <span className="font-mono text-cyan">{p.reference_code}</span>. Both stay open; they will be handled together.</>, confirmLabel: 'Confirm duplicate' })
      if (!ok) return
    }
    setBusyDup(m.reference_code)
    await applyReview({ duplicate: { reference_code: m.reference_code, decision: d } }, d === 'confirmed' ? `${m.reference_code} confirmed as duplicate` : `${m.reference_code} marked as not duplicate`)
    setBusyDup(null)
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Link to="/admin/petitions" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> All petitions</Link>
        <div className="panel"><ErrorState message={error} onRetry={load} /></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/petitions" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> All petitions</Link>

      {/* header */}
      {loading || !p ? (
        <div className="space-y-3"><Skeleton className="h-5 w-48" /><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4 w-80" /></div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-cyan">{p.reference_code}</span>
            <StatusBadge status={p.status} />
            <UrgencyBadge urgency={officialUrgency(p)} />
            <DepartmentBadge department={officialDepartment(p)} />
          </div>
          <h1 className="mt-2 text-2xl font-semibold sm:text-[28px]">{p.title || p.summary}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{p.location_name ?? 'No location'}{p.location_is_demo && <span className="text-[11px] text-med">(approx. demo location)</span>}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{fmtDateTime(p.created_at)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />Updated {timeAgo(p.updated_at ?? p.created_at)}</span>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-6">
          <Panel title="Original petition" icon={<FileText className="size-4 text-muted" />} subtitle="As submitted by the citizen">
            {loading || !p ? <div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div> : (
              <p className="leading-relaxed whitespace-pre-line text-fg/90">{p.text}</p>
            )}
          </Panel>
          <AIAnalysisPanel p={p} loading={loading} />
          {p && <DuplicatePanel p={p} matches={matches} loading={dupLoading} error={dupError} onRetry={() => loadDuplicates(p)} onDecide={decideDuplicate} busy={busyDup} showBanner={settings.notifyDuplicates} />}
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          {p ? <HumanReviewPanel p={p} onSave={applyReview} saving={saving} /> : <Skeleton className="h-96 rounded-2xl" />}
          {p && <Panel title="Lifecycle" icon={<Tag className="size-4 text-muted" />}><StatusTimeline p={p} /></Panel>}
          <Panel title="Recommended actions" icon={<Lightbulb className="size-4 text-med" />} bodyClass="p-4">
            {recs == null ? <Skeleton className="h-28" /> : recs.length ? (
              <div className="space-y-3">{recs.map((r) => <RecommendationCard key={r.id} r={r} compact />)}</div>
            ) : <p className="p-2 text-sm text-muted">No pattern-based recommendation for this petition.</p>}
            <Link to="/admin/recommendations" className="mt-3 inline-block text-xs text-cyan hover:underline">All recommendations →</Link>
          </Panel>
          {p?.latitude != null && p.longitude != null && (
            <Panel title="Location" icon={<MapPin className="size-4 text-muted" />} bodyClass="p-0">
              <div className="h-56"><BaseMap center={[p.latitude, p.longitude]} zoom={15} scrollWheelZoom={false}><ClusteredMarkers petitions={[p]} selected={p.reference_code} /></BaseMap></div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
