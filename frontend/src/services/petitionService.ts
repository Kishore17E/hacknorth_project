/**
 * Petitions API service. Components call these functions only, never axios or mock data directly.
 * Mode is chosen by VITE_DATA_MODE (see services/config.ts).
 */
import { AxiosError } from 'axios'
import type { DuplicateMatch, Evidence, NewPetitionInput, Petition, ReviewInput } from '../types/petition'
import { adaptDuplicates, adaptPetition, adaptPetitionList, mediaUrl, toBackendStatus } from './adapters/backendAdapter'
import { EndpointUnavailableError, http, IS_MOCK, isMissingEndpoint, optional } from './config'
import { mockBackend, mockUploadEvidence } from './mockBackend'

export interface ReviewResult {
  petition: Petition
  /** false when the backend has no endpoint for part of this change (kept for this session only) */
  persisted: boolean
  /** other petitions changed by the same action (members of a merged incident) */
  related?: Petition[]
}

const enc = encodeURIComponent

/** Resolves a reference code to the backend's id (the backend may key petitions by numeric id). */
async function apiGetByRef(ref: string): Promise<Petition> {
  try {
    return adaptPetition((await http.get(`/api/petitions/${enc(ref)}`)).data)
  } catch (e) {
    const code = e instanceof AxiosError ? e.response?.status : undefined
    if (code !== 404 && code !== 422) throw e
    const all = adaptPetitionList((await http.get('/api/petitions')).data)
    const hit = all.find((p) => p.reference_code.toUpperCase() === ref.trim().toUpperCase())
    if (!hit) throw new Error(`No petition found with reference ${ref}.`)
    return String(hit.id) === ref ? hit : adaptPetition((await http.get(`/api/petitions/${enc(String(hit.id))}`)).data)
  }
}

export const petitionService = {
  async list(): Promise<Petition[]> {
    if (IS_MOCK) return mockBackend.list()
    return adaptPetitionList((await http.get('/api/petitions')).data)
  },

  async get(ref: string): Promise<Petition> {
    if (IS_MOCK) return mockBackend.get(ref)
    return apiGetByRef(ref)
  },

  async duplicates(p: Pick<Petition, 'id' | 'reference_code'>): Promise<DuplicateMatch[]> {
    if (IS_MOCK) return mockBackend.duplicates(p.reference_code)
    return adaptDuplicates((await http.get(`/api/petitions/${enc(String(p.id))}/duplicates`)).data)
  },

  async create(input: NewPetitionInput): Promise<Petition> {
    if (IS_MOCK) return mockBackend.create(input)
    const body = {
      text: input.title ? `${input.title}. ${input.text}` : input.text,
      title: input.title,
      department_hint: input.department ?? null,
      location_name: input.location_name,
      address: input.address || null,
      latitude: input.latitude,
      longitude: input.longitude,
      language: input.language,
    }
    return adaptPetition((await http.post('/api/petitions', body)).data)
  },

  /**
   * Officer decision on one petition. When the petition belongs to a merged incident,
   * team and status changes are applied to every petition in that incident too.
   */
  async review(p: Petition, input: ReviewInput, author: string, siblings: Petition[] = []): Promise<ReviewResult> {
    const res = await this.reviewOne(p, input, author.trim() || 'Demo officer')
    const shared = input.status || input.assignee
    const members = p.incident_id && shared ? siblings.filter((x) => x.incident_id === p.incident_id && x.reference_code !== p.reference_code && !['Resolved', 'Closed'].includes(x.status)) : []
    if (!members.length) return res
    if (!IS_MOCK) {
      const refs = new Set(members.map(m => m.reference_code))
      return { ...res, related: (await this.list()).filter(item => refs.has(item.reference_code)) }
    }
    const sub: ReviewInput = { status: input.status, assignee: input.assignee, note: `${input.note ?? 'Updated'} (via incident ${p.incident_id}, lead ${p.reference_code})` }
    const related = await Promise.all(members.map((m) => this.reviewOne(m, sub, author)))
    return { ...res, related: related.map((r) => r.petition), persisted: res.persisted && related.every((r) => r.persisted) }
  },

  async reviewOne(p: Petition, input: ReviewInput, author: string): Promise<ReviewResult> {
    if (IS_MOCK) return { petition: await mockBackend.review(p.reference_code, input, author), persisted: true }

    const res = await http.patch(`/api/petitions/${enc(String(p.id))}/review`, {
      status: input.status ? toBackendStatus(input.status) : undefined,
      department: input.department,
      urgency: input.urgency?.toLowerCase(),
      note: input.note,
      duplicate_reference: input.duplicate?.reference_code,
      duplicate_decision: input.duplicate?.decision,
      assignee: input.assignee,
      escalation_acknowledged: input.ackEscalation || undefined,
      author,
    })
    return { petition: adaptPetition(res.data), persisted: true }
  },

  /**
   * Merge confirmed duplicates into one incident. API mode uses
   * POST /api/incidents { lead_reference, member_references }. Without it the link is kept
   * for this session only.
   */
  async mergeIncident(lead: Petition, members: Petition[], author: string): Promise<{ petitions: Petition[]; persisted: boolean }> {
    if (IS_MOCK) return { petitions: await mockBackend.mergeIncident(lead.reference_code, members.map((m) => m.reference_code), author), persisted: true }
    try {
      const res = await optional('POST /api/incidents', () => http.post('/api/incidents', { lead_reference: lead.reference_code, member_references: members.map((m) => m.reference_code), author: author || 'Demo officer' }))
      const arr = (Array.isArray(res.data) ? res.data : res.data?.petitions) as unknown[] | undefined
      if (arr?.length) return { petitions: arr.map((x) => adaptPetition(x as Parameters<typeof adaptPetition>[0])), persisted: true }
    } catch (e) {
      if (!(e instanceof EndpointUnavailableError)) throw e
    }
    const id = lead.incident_id ?? `INC-${lead.reference_code.replace(/^CP-/, '')}`
    return {
      petitions: [lead, ...members].map((p) => ({ ...p, incident_id: id, incident_primary: lead.reference_code, assignee: p === lead ? p.assignee : lead.assignee ?? p.assignee })),
      persisted: false,
    }
  },

  async unlinkIncident(p: Petition, author: string): Promise<{ petition: Petition; persisted: boolean }> {
    if (IS_MOCK) return { petition: await mockBackend.unlinkIncident(p.reference_code, author), persisted: true }
    try {
      const res = await optional('DELETE /api/incidents/{id}/members/{ref}', () => http.delete(`/api/incidents/${enc(String(p.incident_id))}/members/${enc(p.reference_code)}`))
      return { petition: res.data ? adaptPetition(res.data) : { ...p, incident_id: null, incident_primary: null }, persisted: true }
    } catch (e) {
      if (!(e instanceof EndpointUnavailableError)) throw e
      return { petition: { ...p, incident_id: null, incident_primary: null }, persisted: false }
    }
  },

  /** Citizen feedback / reopen. API mode: POST /api/petitions/{id}/feedback. */
  async feedback(p: Petition, rating: 1 | 2 | 3 | 4 | 5 | null, comment: string, reopen: boolean): Promise<{ petition: Petition; persisted: boolean }> {
    if (IS_MOCK) return { petition: await mockBackend.feedback(p.reference_code, rating, comment, reopen), persisted: true }
    try {
      const res = await optional('POST /api/petitions/{id}/feedback', () => http.post(`/api/petitions/${enc(String(p.id))}/feedback`, { rating, comment: comment || null, reopen }))
      return { petition: adaptPetition(res.data), persisted: true }
    } catch (e) {
      if (!(e instanceof EndpointUnavailableError)) throw e
      const now = new Date().toISOString()
      return {
        petition: { ...p, feedback: { rating, comment: comment || undefined, reopened: reopen, at: now }, ...(reopen ? { status: 'Under Review' as const, reopened_count: (p.reopened_count ?? 0) + 1, timeline: [...(p.timeline ?? []), { status: 'Under Review' as const, at: now, note: 'Reopened by the citizen: issue not fixed.' }] } : {}) },
        persisted: false,
      }
    }
  },

  /**
   * Evidence upload. API mode: multipart/form-data to
   * POST /api/petitions/{id}/evidence (field "files"). If the backend has not implemented it,
   * files are kept in this browser only (local_only) and `persisted` is false.
   */
  async uploadEvidence(p: Pick<Petition, 'id' | 'reference_code'>, files: File[], onProgress: (pct: number) => void): Promise<{ evidence: Evidence[]; persisted: boolean }> {
    if (IS_MOCK) return { evidence: await mockUploadEvidence(p.reference_code, files, onProgress), persisted: true }
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    try {
      const res = await http.post(`/api/petitions/${enc(String(p.id))}/evidence`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000,
        onUploadProgress: (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)),
      })
      const arr = (Array.isArray(res.data) ? res.data : res.data?.evidence ?? []) as Record<string, unknown>[]
      return {
        evidence: arr.map((r, i) => ({ id: String(r.id ?? i), kind: String(r.kind ?? 'image') === 'video' ? 'video' : 'image', url: mediaUrl(r.url), thumb_url: r.thumb_url ? String(r.thumb_url) : undefined, file_name: String(r.file_name ?? files[i]?.name ?? 'file'), size_bytes: Number(r.size_bytes ?? files[i]?.size) || null, uploaded_at: String(r.uploaded_at ?? new Date().toISOString()) })),
        persisted: true,
      }
    } catch (e) {
      if (!isMissingEndpoint(e)) throw e
      onProgress(100)
      const now = new Date().toISOString()
      return { evidence: files.map((f, i) => ({ id: `local-${Date.now()}-${i}`, kind: f.type.startsWith('video') ? 'video' : 'image', url: URL.createObjectURL(f), file_name: f.name, size_bytes: f.size, uploaded_at: now, local_only: true })), persisted: false }
    }
  },
}
