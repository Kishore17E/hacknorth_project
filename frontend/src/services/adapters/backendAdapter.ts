/**
 * Maps raw FastAPI responses into the frontend model (types/petition.ts).
 * The backend contract is not final, so this file is deliberately forgiving:
 * it accepts snake_case variants, lowercase enums, `{matches: [...]}` or bare arrays, etc.
 * When the backend contract is confirmed, adjust ONLY this file.
 */
import { DEPARTMENTS, type Department, type DuplicateMatch, type Hotspot, type Petition, type Recommendation, type Status, type TimelineEvent, type Urgency } from '../../types/petition'

import { API_BASE_URL } from '../config'

export function mediaUrl(value: unknown) {
  const url = String(value ?? '')
  return url.startsWith('/api/evidence/') ? API_BASE_URL + url : url
}

type Raw = Record<string, unknown>
const str = (v: unknown) => (v == null ? '' : String(v))
const num = (v: unknown) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v))

const DEPT_ALIASES: Record<string, Department> = {
  water: 'Water', 'water supply': 'Water', 'water board': 'Water',
  roads: 'Roads', road: 'Roads', 'roads & transport': 'Roads', 'roads and transport': 'Roads', transport: 'Roads', highways: 'Roads',
  electricity: 'Electricity', power: 'Electricity', 'street lighting': 'Electricity', eb: 'Electricity',
  sanitation: 'Sanitation', drainage: 'Sanitation', 'solid waste': 'Sanitation', garbage: 'Sanitation',
  health: 'Health', 'public health': 'Health', hospital: 'Health',
  police: 'Police', 'law and order': 'Police', 'law & order': 'Police', safety: 'Police',
}

export function toDepartment(v: unknown): Department | null {
  const s = str(v).trim().toLowerCase()
  if (!s) return null
  return DEPT_ALIASES[s] ?? DEPARTMENTS.find((d) => d.toLowerCase() === s) ?? null
}

export function toUrgency(v: unknown): Urgency {
  const s = str(v).trim().toLowerCase()
  if (s === 'critical' || s === 'urgent' || s === 'p0') return 'Critical'
  if (s === 'high' || s === 'p1') return 'High'
  if (s === 'low' || s === 'p3') return 'Low'
  if (s === 'medium' || s === 'p2') return 'Medium'
  return 'Unassessed'
}

export function toStatus(v: unknown): Status {
  const s = str(v).trim().toLowerCase().replace(/[\s-]+/g, '_')
  if (['under_review', 'in_review', 'review', 'reviewing'].includes(s)) return 'Under Review'
  if (['assigned', 'forwarded'].includes(s)) return 'Assigned'
  if (['in_progress', 'progress', 'working', 'ongoing'].includes(s)) return 'In Progress'
  if (['resolved', 'done', 'completed', 'fixed'].includes(s)) return 'Resolved'
  if (['closed', 'archived'].includes(s)) return 'Closed'
  return 'Submitted' // "new", "submitted", "open", "pending", unknown
}

/** Status value sent to the backend. Change here if the backend expects another format. */
export function toBackendStatus(s: Status): string {
  return s.toLowerCase().replace(/\s+/g, '_') // "In Progress" -> "in_progress"
}

function confidence(v: unknown) {
  const n = num(v)
  if (n == null) return null
  return n > 1 ? n / 100 : n // accept 0.91 or 91
}

export function adaptPetition(r: Raw): Petition {
  const review = r.review as Raw | null | undefined
  const timelineRaw = (r.timeline ?? r.history) as Raw[] | undefined
  const timeline: TimelineEvent[] | undefined = Array.isArray(timelineRaw)
    ? timelineRaw.map((e) => ({ status: toStatus(e.status), at: str(e.at ?? e.timestamp ?? e.created_at), note: e.note ? str(e.note) : undefined }))
    : undefined
  const text = str(r.text ?? r.description ?? r.complaint)
  return {
    id: (r.id as number | string) ?? str(r.reference_code),
    reference_code: str(r.reference_code ?? r.reference ?? r.ref ?? r.id),
    title: r.title ? str(r.title) : null,
    text,
    language: r.language ? str(r.language) : null,
    translated_text: r.translated_text || r.text_en ? str(r.translated_text ?? r.text_en) : null,
    category: r.category ? str(r.category) : null,
    review: review ? {
      department: toDepartment(review.department) ?? undefined,
      urgency: review.urgency ? toUrgency(review.urgency) : undefined,
      reviewed_at: str(review.reviewed_at),
      duplicate_decisions: review.duplicate_decisions as Record<string, 'confirmed' | 'rejected'>,
      escalation_ack_at: review.escalation_ack_at ? str(review.escalation_ack_at) : undefined,
      escalation_ack_by: review.escalation_ack_by ? str(review.escalation_ack_by) : undefined,
    } : undefined,
    assignee: r.assignee || r.assigned_to ? str(r.assignee ?? r.assigned_to) : null,
    address: r.address ? str(r.address) : null,
    evidence: Array.isArray(r.evidence ?? r.attachments) ? ((r.evidence ?? r.attachments) as Raw[]).map((e, i) => ({
      id: str(e.id ?? i), kind: str(e.kind ?? e.type) === 'video' ? 'video' as const : 'image' as const, url: mediaUrl(e.url), thumb_url: e.thumb_url ? str(e.thumb_url) : undefined,
      file_name: str(e.file_name ?? e.name ?? 'file'), size_bytes: num(e.size_bytes ?? e.size), width: num(e.width), height: num(e.height), uploaded_at: str(e.uploaded_at ?? e.created_at),
    })) : [],
    department: toDepartment(r.department ?? r.predicted_department),
    department_confidence: confidence(r.department_confidence ?? r.confidence),
    urgency: toUrgency(r.urgency ?? r.urgency_level ?? r.priority),
    urgency_reason: str(r.urgency_reason ?? r.urgency_explanation ?? r.reason),
    summary: str(r.summary ?? r.one_line_summary) || text.slice(0, 96),
    status: toStatus(r.status),
    latitude: num(r.latitude ?? r.lat),
    longitude: num(r.longitude ?? r.lng ?? r.lon),
    location_name: r.location_name || r.locality || r.location ? str(r.location_name ?? r.locality ?? r.location) : null,
    location_is_demo: Boolean(r.location_is_demo),
    created_at: str(r.created_at ?? r.submitted_at) || new Date().toISOString(),
    updated_at: r.updated_at ? str(r.updated_at) : null,
    resolved_at: r.resolved_at ? str(r.resolved_at) : null,
    matching_method: r.matching_method === 'minilm' || r.matching_method === 'tfidf' ? r.matching_method : undefined,
    duplicate_count: num(r.duplicate_count ?? r.similar_count),
    timeline,
    resolution_note: r.resolution_note ? str(r.resolution_note) : null,
    notes: Array.isArray(r.notes) ? (r.notes as Raw[]).map((n) => ({ text: str(n.text ?? n.note), at: str(n.at ?? n.created_at), author: str(n.author ?? 'Officer') })) : [],
    analysis_method: str(r.analysis_method),
    incident_id: r.incident_id ? str(r.incident_id) : null,
    incident_primary: r.incident_primary ? str(r.incident_primary) : null,
    feedback: r.feedback as Petition['feedback'],
    reopened_count: num(r.reopened_count) ?? 0,
    simulated: false,
  }
}

export function adaptPetitionList(data: unknown): Petition[] {
  const arr = Array.isArray(data) ? data : ((data as Raw)?.items ?? (data as Raw)?.petitions ?? (data as Raw)?.results ?? [])
  return (arr as Raw[]).map(adaptPetition)
}

export function adaptDuplicates(data: unknown): DuplicateMatch[] {
  const arr = Array.isArray(data) ? data : ((data as Raw)?.matches ?? (data as Raw)?.duplicates ?? [])
  return (arr as Raw[])
    .map((m) => ({
      id: (m.id as number | string) ?? str(m.reference_code),
      reference_code: str(m.reference_code ?? m.id),
      similarity: confidence(m.similarity ?? m.score) ?? 0,
      department: toDepartment(m.department),
      summary: str(m.summary ?? m.text),
      status: m.status ? toStatus(m.status) : null,
      location_name: m.location_name ? str(m.location_name) : null,
      latitude: num(m.latitude),
      longitude: num(m.longitude),
      created_at: m.created_at ? str(m.created_at) : null,
    }))
    .sort((a, b) => b.similarity - a.similarity)
}

export function adaptHotspots(data: unknown): Hotspot[] {
  const arr = Array.isArray(data) ? data : ((data as Raw)?.hotspots ?? [])
  return (arr as Raw[]).flatMap((h, i) => {
    const department = toDepartment(h.department)
    const lat = num(h.latitude ?? h.lat)
    const lng = num(h.longitude ?? h.lng)
    if (!department || lat == null || lng == null) return []
    return [{
      key: str(h.id ?? `hs-${i}`),
      location_name: str(h.location_name ?? h.locality ?? h.area ?? 'Unknown area'),
      department,
      count: num(h.count) ?? 0,
      open_count: num(h.open_count) ?? num(h.count) ?? 0,
      latitude: lat,
      longitude: lng,
      top_urgency: toUrgency(h.top_urgency ?? h.urgency),
      petition_refs: Array.isArray(h.petition_refs ?? h.petitions) ? ((h.petition_refs ?? h.petitions) as unknown[]).map(str) : [],
    }]
  })
}

export function adaptRecommendations(data: unknown): Recommendation[] {
  const arr = Array.isArray(data) ? data : ((data as Raw)?.recommendations ?? [])
  return (arr as Raw[]).map((r, i) => ({
    id: str(r.id ?? `rec-${i}`),
    title: str(r.title ?? r.action ?? 'Recommendation'),
    department: toDepartment(r.department) ?? 'Water',
    priority: toUrgency(r.priority ?? r.urgency),
    reason: str(r.reason),
    action: str(r.action ?? r.suggested_action),
    related: Array.isArray(r.related) ? (r.related as unknown[]).map(str) : [],
    requires_approval: r.requires_approval !== false,
    location_name: r.location_name ? str(r.location_name) : undefined,
    source: 'backend' as const,
  }))
}
