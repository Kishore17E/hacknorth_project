import { ArrowLeft, Bookmark, CalendarDays, Clock, FileText, GitMerge, History as HistoryIcon, Images, Languages, LayoutList, Lightbulb, MapPin, Tag, UserCog } from 'lucide-react'
import { Tabs } from '../../components/ui/Tabs'
import { Link as RLink } from 'react-router-dom'
import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { EvidencePanel } from '../../components/evidence/EvidencePanel'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { AIAnalysisPanel } from '../../components/petitions/AIAnalysisPanel'
import { DecisionExplainer } from '../../components/petitions/DecisionExplainer'
import { IncidentPanel } from '../../components/petitions/IncidentPanel'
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
import { useWorkspace } from '../../context/WorkspaceContext'
import { langByCode } from '../../i18n/languages'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import { recommendationService } from '../../services/recommendationService'
import type { DuplicateDecision, DuplicateMatch, Petition, Recommendation, ReviewInput } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDateTime, timeAgo } from '../../utils/format'

export default function PetitionDetail() {
  const { ref = '' } = useParams()
  const { petitions, upsert, allPetitions } = usePetitions()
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
  const { search } = useLocation()
  const [tab, setTab] = useState<'overview' | 'duplicates' | 'evidence' | 'history' | 'location'>(() => (new URLSearchParams(search).get('tab') as 'duplicates') || 'overview')
  useEffect(() => { const q = new URLSearchParams(search).get('tab'); if (q) setTab(q as 'duplicates') }, [search])
  const { isBookmarked, toggleBookmark, markViewed } = useWorkspace()
  useEffect(() => { if (ref) markViewed(ref) }, [ref, markViewed])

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
      const res = await petitionService.review(p, input, settings.name, allPetitions)
      setP(res.petition)
      upsert(res.petition)
      res.related?.forEach(upsert)
      if (res.related?.length) toast('info', `Also updated ${res.related.length} linked petition(s)`, `Incident ${p.incident_id}`)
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
            <span className="ref-mark text-[16px]">{p.reference_code}</span>
            <StatusBadge status={p.status} />
            <UrgencyBadge urgency={officialUrgency(p)} />
            <DepartmentBadge department={officialDepartment(p)} />
            {p.incident_id && <button onClick={() => setTab('duplicates')} className="inline-flex items-center gap-1 rounded-full bg-violet/15 px-2.5 py-0.5 text-xs font-medium text-violet ring-1 ring-violet/40"><GitMerge className="size-3" />{p.incident_id}</button>}
            {(p.reopened_count ?? 0) > 0 && <span className="rounded-full bg-crit/15 px-2.5 py-0.5 text-xs font-medium text-crit ring-1 ring-crit/40">Reopened by citizen</span>}
            <button onClick={() => { toggleBookmark(p.reference_code); toast('info', isBookmarked(p.reference_code) ? 'Bookmark removed' : 'Bookmarked', p.reference_code) }} aria-pressed={isBookmarked(p.reference_code)} className="btn btn-ghost btn-sm ml-auto">
              <Bookmark className={`size-3.5 ${isBookmarked(p.reference_code) ? 'fill-current text-cyan' : ''}`} />{isBookmarked(p.reference_code) ? 'Bookmarked' : 'Bookmark'}
            </button>
          </div>
          <h1 className="mt-2 text-2xl font-semibold sm:text-[28px]">{p.title || p.summary}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{p.location_name ?? 'No location'}{p.location_is_demo && <span className="text-[11px] text-med">(approx. demo location)</span>}</span>
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" />{fmtDateTime(p.created_at)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />Updated {timeAgo(p.updated_at ?? p.created_at)}</span>
            {p.assignee && <span className="inline-flex items-center gap-1.5"><UserCog className="size-4" />{p.assignee}</span>}
          </div>
        </div>
      )}

      {p && (
        <Tabs label="Petition sections" value={tab} onChange={setTab} tabs={[
          { id: 'overview', label: 'Overview & AI', icon: LayoutList },
          { id: 'duplicates', label: 'Duplicates', icon: GitMerge, count: matches?.length, tone: 'var(--cp-violet)' },
          { id: 'evidence', label: 'Evidence', icon: Images, count: p.evidence?.length ?? 0 },
          { id: 'history', label: 'History & previous', icon: HistoryIcon, count: (p.timeline?.length ?? 0) + (p.notes?.length ?? 0) },
          { id: 'location', label: 'Location', icon: MapPin },
        ]} />
      )}
      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div className="min-w-0 space-y-6">
          {tab === 'overview' && (
            <>
          <Panel title="Original petition" icon={<FileText className="size-4 text-muted" />} subtitle="As submitted by the citizen"
            actions={p && <span className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-xs text-muted"><Languages className="size-3.5" />{(() => { const l = langByCode(p.language ?? 'en'); return l.native === l.english ? l.english : `${l.native} (${l.english})` })()}</span>}>
            {loading || !p ? <div className="space-y-2"><Skeleton className="h-4" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div> : (
              <>
                <p className="leading-relaxed whitespace-pre-line text-fg/90" dir="auto" lang={p.language ?? undefined}>{p.text}</p>
                {p.address && <p className="mt-3 text-xs text-muted">Address / landmark (staff only): {p.address}</p>}
                {p.language && p.language !== 'en' && (
                  <div className="mt-4 rounded-lg border border-line bg-bg-2/60 p-4">
                    <p className="kicker flex items-center gap-1.5"><Languages className="size-3" /> English translation</p>
                    {p.translated_text
                      ? <><p className="mt-1.5 text-sm leading-relaxed">{p.translated_text}</p><p className="mt-1.5 text-[11px] text-dim">{IS_MOCK ? 'Hand-written translation in the synthetic dataset.' : 'Provided by the backend.'}</p></>
                      : <p className="mt-1.5 text-sm text-med">Translation unavailable. {IS_MOCK ? 'Demo mode does not translate new submissions.' : 'The backend did not return a translation.'}</p>}
                  </div>
                )}
              </>
            )}
          </Panel>
          {p && <DecisionExplainer p={p} />}
          <AIAnalysisPanel p={p} loading={loading} nextAction={recs?.[0] ? { text: recs[0].action, source: recs[0].source === 'backend' ? 'backend recommendation' : `rule: ${recs[0].rule}` } : p ? { text: p.status === 'Submitted' ? 'Review the AI suggestion and confirm the department and urgency.' : p.status === 'Under Review' || !p.assignee ? 'Assign the petition to a field team.' : 'Follow up with the assigned team and update the status.', source: 'workflow default' } : null} />
            </>
          )}
          {tab === 'duplicates' && (
            <>
          {p && <IncidentPanel p={p} matches={matches} onChanged={setP} />}
          {p && <DuplicatePanel p={p} matches={matches} loading={dupLoading} error={dupError} onRetry={() => loadDuplicates(p)} onDecide={decideDuplicate} busy={busyDup} showBanner={settings.notifyDuplicates} />}
            </>
          )}
          {tab === 'evidence' && (
            <>
          {p && <EvidencePanel p={p} onAdded={(ev) => { const np = { ...p, evidence: [...(p.evidence ?? []), ...ev] }; setP(np); upsert(np) }} />}
            </>
          )}
          {tab === 'history' && p && (
            <>
          {p && <Panel title="Status history" icon={<Tag className="size-4 text-muted" />}><StatusTimeline p={p} /></Panel>}
              <Panel title="Internal notes" icon={<FileText className="size-4 text-muted" />}>
                {p.notes?.length ? <ul className="space-y-2">{[...p.notes].reverse().map((n, i) => <li key={i} className="rounded-lg bg-bg-2/60 p-3 text-sm"><p>{n.text}</p><p className="mt-1 text-[11px] text-dim">{n.author}, {fmtDateTime(n.at)}</p></li>)}</ul> : <p className="text-sm text-muted">No notes yet. Add one from Officer review.</p>}
              </Panel>
              <Panel title="Previous petitions from this area" subtitle={`${p.location_name?.split(',')[0]}, ${officialDepartment(p) ?? 'all departments'}`} bodyClass="p-0">
                <ul className="divide-y divide-line">
                  {petitions.filter((x) => x.reference_code !== p.reference_code && x.location_name === p.location_name && officialDepartment(x) === officialDepartment(p) && x.created_at < p.created_at).slice(0, 8).map((x) => (
                    <li key={x.reference_code}><RLink to={`/admin/petitions/${x.reference_code}`} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-tint/[0.03]"><span className="font-mono text-xs text-cyan">{x.reference_code}</span><span className="min-w-0 flex-1 truncate">{x.summary}</span><StatusBadge status={x.status} /><span className="text-xs text-dim">{timeAgo(x.created_at)}</span></RLink></li>
                  ))}
                  {!petitions.some((x) => x.reference_code !== p.reference_code && x.location_name === p.location_name && officialDepartment(x) === officialDepartment(p) && x.created_at < p.created_at) && <li className="px-5 py-6 text-center text-sm text-muted">No earlier petitions of this department from this area.</li>}
                </ul>
              </Panel>
            </>
          )}
          {tab === 'location' && p && (
            <Panel title="Location" icon={<MapPin className="size-4 text-muted" />} subtitle={`${p.location_name ?? ''}${p.location_is_demo ? ', approximate demo location' : ''}`} bodyClass="p-0">
              {p.latitude != null && p.longitude != null ? <div className="h-[420px]"><BaseMap center={[p.latitude, p.longitude]} zoom={15}><ClusteredMarkers petitions={petitions.filter((x) => x.location_name === p.location_name)} selected={p.reference_code} /></BaseMap></div> : <p className="p-6 text-sm text-muted">No coordinates provided.</p>}
            </Panel>
          )}
        </div>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          {p ? <HumanReviewPanel p={p} onSave={applyReview} saving={saving} /> : <Skeleton className="h-96 rounded-[10px]" />}
          <Panel title="Recommended actions" icon={<Lightbulb className="size-4 text-med" />} bodyClass="p-4">
            {recs == null ? <Skeleton className="h-28" /> : recs.length ? (
              <div className="space-y-3">{recs.map((r) => <RecommendationCard key={r.id} r={r} compact />)}</div>
            ) : <p className="p-2 text-sm text-muted">No pattern-based recommendation for this petition.</p>}
            <Link to="/admin/recommendations" className="mt-3 inline-block text-xs text-cyan hover:underline">All recommendations →</Link>
          </Panel>
        </div>
      </div>
    </div>
  )
}
