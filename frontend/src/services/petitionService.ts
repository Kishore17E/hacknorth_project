/**
 * Petitions API service. Components call these functions only, never axios or mock data directly.
 * Mode is chosen by VITE_DATA_MODE (see services/config.ts).
 */
import { AxiosError } from 'axios'
import type { DuplicateMatch, Evidence, NewPetitionInput, Petition, ReviewInput } from '../types/petition'
import { adaptDuplicates, adaptPetition, adaptPetitionList, toBackendStatus } from './adapters/backendAdapter'
import { http, IS_MOCK, isMissingEndpoint } from './config'
import { mockBackend, mockUploadEvidence } from './mockBackend'

export interface ReviewResult {
  petition: Petition
  /** false when the backend has no endpoint for part of this change (kept for this session only) */
  persisted: boolean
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
   * Officer decisions. Status uses PATCH /api/petitions/{id}/status (initial contract).
   * Department / urgency overrides, duplicate decisions and notes use the proposed
   * PATCH /api/petitions/{id}/review; if the backend lacks it, the change is applied
   * for this session only and `persisted` is false so the UI can say so.
   */
  async review(p: Petition, input: ReviewInput, author: string): Promise<ReviewResult> {
    if (IS_MOCK) return { petition: await mockBackend.review(p.reference_code, input, author), persisted: true }

    let current = p
    if (input.status && input.status !== p.status) {
      const res = await http.patch(`/api/petitions/${enc(String(p.id))}/status`, { status: toBackendStatus(input.status), note: input.note })
      current = { ...adaptPetition(res.data), review: p.review, notes: p.notes }
    }
    const extra = input.department || input.urgency || input.duplicate || input.assignee || (input.note && !input.status)
    if (!extra) return { petition: current, persisted: true }

    try {
      const res = await http.patch(`/api/petitions/${enc(String(p.id))}/review`, {
        department: input.department,
        urgency: input.urgency?.toLowerCase(),
        note: input.note,
        duplicate_reference: input.duplicate?.reference_code,
        duplicate_decision: input.duplicate?.decision,
        assignee: input.assignee,
        author,
      })
      return { petition: adaptPetition(res.data), persisted: true }
    } catch (e) {
      if (!isMissingEndpoint(e)) throw e
      const now = new Date().toISOString()
      const review = { ...current.review, reviewed_at: now }
      if (input.department) review.department = input.department
      if (input.urgency) review.urgency = input.urgency
      if (input.assignee) current = { ...current, assignee: input.assignee }
      if (input.duplicate) review.duplicate_decisions = { ...review.duplicate_decisions, [input.duplicate.reference_code]: input.duplicate.decision }
      const notes = input.note ? [...(current.notes ?? []), { text: input.note, at: now, author }] : current.notes
      return { petition: { ...current, review, notes }, persisted: false }
    }
  },

  /**
   * Evidence upload. API mode: multipart/form-data to the PROPOSED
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
        evidence: arr.map((r, i) => ({ id: String(r.id ?? i), kind: String(r.kind ?? 'image') === 'video' ? 'video' : 'image', url: String(r.url), thumb_url: r.thumb_url ? String(r.thumb_url) : undefined, file_name: String(r.file_name ?? files[i]?.name ?? 'file'), size_bytes: Number(r.size_bytes ?? files[i]?.size) || null, uploaded_at: String(r.uploaded_at ?? new Date().toISOString()) })),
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
