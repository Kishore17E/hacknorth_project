/**
 * In-memory stand-in for the FastAPI backend, used when VITE_DATA_MODE=mock.
 * Data comes from data/mockPetitions.ts (synthetic). New petitions are analysed by the
 * labelled demo simulator (data/demoSimulator.ts), never presented as the real AI model.
 * State lives in memory only and resets when the page reloads (no localStorage database).
 */
import { MOCK_PETITIONS } from '../data/mockPetitions'
import { SIMILARITY_THRESHOLD, simulateClassification, simulateSimilarity, simulateSummary, simulateUrgency } from '../data/demoSimulator'
import type { DuplicateMatch, Evidence, NewPetitionInput, Petition, ReviewInput } from '../types/petition'

const store: Petition[] = structuredClone(MOCK_PETITIONS)
const wait = <T,>(v: T, ms = 380): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), ms + Math.random() * 180))

function findByRef(ref: string) {
  const r = ref.trim().toUpperCase()
  return store.find((p) => p.reference_code.toUpperCase() === r || String(p.id) === ref)
}

function matchesFor(p: Petition): DuplicateMatch[] {
  return store
    .filter((o) => o.reference_code !== p.reference_code)
    .map((o) => ({ o, s: simulateSimilarity(p, o) }))
    .filter((x) => x.s >= SIMILARITY_THRESHOLD)
    .sort((a, b) => b.s - a.s)
    .slice(0, 6)
    .map(({ o, s }) => ({
      id: o.id, reference_code: o.reference_code, similarity: s, department: o.department, summary: o.summary,
      status: o.status, location_name: o.location_name, latitude: o.latitude, longitude: o.longitude, created_at: o.created_at,
    }))
}

// precompute duplicate counts for the seed data
store.forEach((p) => (p.duplicate_count = matchesFor(p).length))

let nextRef = 0
// unique per page load, so references never collide even if the demo is reloaded
const SESSION = Math.random().toString(36).slice(2, 4).toUpperCase()
export const mockBackend = {
  list: () => wait(store, 450),
  get: (ref: string) => {
    const p = findByRef(ref)
    return p ? wait(p) : Promise.reject(new Error(`No petition found with reference ${ref}.`))
  },
  duplicates: (ref: string) => {
    const p = findByRef(ref)
    return p ? wait(matchesFor(p), 650) : Promise.reject(new Error('Petition not found.'))
  },
  create: (input: NewPetitionInput) => {
    const fullText = input.title ? `${input.title}. ${input.text}` : input.text
    const english = input.language === 'en'
    // demo rules only read English; other languages need the backend's translation/model
    const cls = english ? simulateClassification(fullText, input.department) : { department: input.department ?? null, confidence: null }
    const urg = english ? simulateUrgency(fullText) : { urgency: 'Medium' as const, reason: 'Not assessed: demo rules read English only and no translation is available in demo mode. An officer must set the urgency.' }
    const now = new Date().toISOString()
    nextRef++
    const p: Petition = {
      id: 10_000 + nextRef,
      reference_code: `CP-${SESSION}${String(nextRef).padStart(4, '0')}`,
      title: input.title,
      text: input.text,
      language: input.language,
      translated_text: null,
      address: input.address ?? null,
      category: null,
      evidence: [],
      department: cls.department,
      department_confidence: cls.confidence,
      urgency: urg.urgency,
      urgency_reason: urg.reason,
      summary: english ? simulateSummary(input.text, input.title) : input.title,
      status: 'Submitted',
      latitude: input.latitude,
      longitude: input.longitude,
      location_name: input.location_name,
      location_is_demo: input.location_is_demo,
      created_at: now,
      updated_at: now,
      timeline: [{ status: 'Submitted', at: now, note: 'Petition received and analysed (demo simulation).' }],
      notes: [],
      simulated: true,
    }
    p.duplicate_count = matchesFor(p).length
    store.unshift(p)
    return wait(p, 1400)
  },
  review: (ref: string, input: ReviewInput, author: string) => {
    const p = findByRef(ref)
    if (!p) return Promise.reject(new Error('Petition not found.'))
    const now = new Date().toISOString()
    p.review = { ...p.review, reviewed_at: now }
    if (input.department) p.review.department = input.department
    if (input.assignee) p.assignee = input.assignee
    if (input.urgency) p.review.urgency = input.urgency
    if (input.duplicate) p.review.duplicate_decisions = { ...p.review.duplicate_decisions, [input.duplicate.reference_code]: input.duplicate.decision }
    if (input.status && input.status !== p.status) {
      p.status = input.status
      p.timeline = [...(p.timeline ?? []), { status: input.status, at: now, note: input.note || `Status changed to ${input.status} by ${author}.` }]
      if (input.status === 'Resolved' || input.status === 'Closed') {
        p.resolved_at = now
        p.resolution_note = input.note || 'Marked resolved by the reviewing officer.'
      }
    }
    if (input.ackEscalation) p.review = { ...p.review, escalation_ack_at: now, escalation_ack_by: author }
    if (input.note) p.notes = [...(p.notes ?? []), { text: input.note, at: now, author }]
    p.updated_at = now
    return wait(p, 500)
  },
  /** Officer confirmed these petitions describe one incident: link them and align team + status with the lead petition. */
  mergeIncident: (primaryRef: string, memberRefs: string[], author: string) => {
    const lead = findByRef(primaryRef)
    if (!lead) return Promise.reject(new Error('Petition not found.'))
    const id = lead.incident_id ?? `INC-${lead.reference_code.replace(/^CP-/, '')}`
    const now = new Date().toISOString()
    const touched: Petition[] = []
    for (const ref of [primaryRef, ...memberRefs]) {
      const p = findByRef(ref)
      if (!p) continue
      const joining = p.incident_id !== id
      p.incident_id = id
      p.incident_primary = lead.reference_code
      if (p !== lead) {
        if (lead.assignee) p.assignee = lead.assignee
        if (p.status !== lead.status && !['Resolved', 'Closed'].includes(p.status)) {
          p.status = lead.status
          p.timeline = [...(p.timeline ?? []), { status: lead.status, at: now, note: `Linked to incident ${id} (same issue as ${lead.reference_code}).` }]
        }
        p.review = { ...p.review, duplicate_decisions: { ...p.review?.duplicate_decisions, [lead.reference_code]: 'confirmed' }, reviewed_at: now }
      }
      if (joining) p.notes = [...(p.notes ?? []), { text: p === lead ? `Lead petition of incident ${id}.` : `Merged into incident ${id} led by ${lead.reference_code}.`, at: now, author }]
      p.updated_at = now
      touched.push(p)
    }
    return wait(touched, 500)
  },
  unlinkIncident: (ref: string, author: string) => {
    const p = findByRef(ref)
    if (!p) return Promise.reject(new Error('Petition not found.'))
    const now = new Date().toISOString()
    p.notes = [...(p.notes ?? []), { text: `Removed from incident ${p.incident_id}.`, at: now, author }]
    p.incident_id = null
    p.incident_primary = null
    return wait(p, 300)
  },
  feedback: (ref: string, rating: 1 | 2 | 3 | 4 | 5 | null, comment: string, reopen: boolean) => {
    const p = findByRef(ref)
    if (!p) return Promise.reject(new Error('Petition not found.'))
    const now = new Date().toISOString()
    p.feedback = { rating, comment: comment || undefined, reopened: reopen, at: now }
    if (reopen) {
      p.status = 'Under Review'
      p.resolved_at = null
      p.reopened_count = (p.reopened_count ?? 0) + 1
      p.timeline = [...(p.timeline ?? []), { status: 'Under Review', at: now, note: `Reopened by the citizen: issue not fixed.${comment ? ` “${comment}”` : ''}` }]
    }
    p.updated_at = now
    return wait(p, 500)
  },
}

/** Demo upload: progress is simulated here in the mock layer; files stay in this browser (object URLs). */
export function mockUploadEvidence(ref: string, files: File[], onProgress: (pct: number) => void): Promise<Evidence[]> {
  const p = findByRef(ref)
  if (!p) return Promise.reject(new Error('Petition not found.'))
  return new Promise((resolve) => {
    let pct = 0
    const timer = setInterval(() => {
      pct = Math.min(100, pct + 12 + Math.random() * 18)
      onProgress(Math.round(pct))
      if (pct >= 100) {
        clearInterval(timer)
        const now = new Date().toISOString()
        const ev: Evidence[] = files.map((f, i) => ({ id: `up-${Date.now()}-${i}`, kind: f.type.startsWith('video') ? 'video' : 'image', url: URL.createObjectURL(f), file_name: f.name, size_bytes: f.size, uploaded_at: now, local_only: true }))
        p.evidence = [...(p.evidence ?? []), ...ev]
        resolve(structuredClone(ev).map((e, i) => ({ ...e, url: ev[i].url })))
      }
    }, 140)
  })
}
