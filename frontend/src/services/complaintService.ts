/**
 * The ONLY place components get complaint data from.
 * Switches between the live FastAPI backend and labelled sample data via VITE_USE_MOCK.
 * If the backend's response shapes differ from types/complaint.ts, map them here.
 */
import { api, USE_MOCK } from './api'
import { mockComplaints, sampleSimilarFor } from './mock/mockData'
import type {
  Complaint,
  ComplaintFilters,
  CreateComplaintRequest,
  CreateComplaintResponse,
  DashboardStats,
  HealthResponse,
  SimilarComplaint,
  UpdateStatusRequest,
  Urgency,
} from '../types/complaint'

// ---------------------------------------------------------------------------
// Live API
// ---------------------------------------------------------------------------
const live = {
  health: async () => (await api.get<HealthResponse>('/api/health')).data,
  list: async (f: ComplaintFilters = {}) =>
    (await api.get<Complaint[]>('/api/petitions', { params: clean(f) })).data,
  get: async (id: string) => (await api.get<Complaint>(`/api/petitions/${encodeURIComponent(id)}`)).data,
  similar: async (id: string) =>
    (await api.get<SimilarComplaint[]>(`/api/petitions/${encodeURIComponent(id)}/duplicates`)).data,
  create: async (body: CreateComplaintRequest) =>
    (await api.post<CreateComplaintResponse>('/api/petitions', body)).data,
  updateStatus: async (id: string, body: UpdateStatusRequest) =>
    (await api.patch<Complaint>(`/api/petitions/${encodeURIComponent(id)}/status`, body)).data,
  stats: async () => (await api.get<DashboardStats>('/api/dashboard/stats')).data,
}

// ---------------------------------------------------------------------------
// Mock (sample data, in-memory; resets on page reload)
// ---------------------------------------------------------------------------
const store: Complaint[] = structuredClone(mockComplaints)
const delay = <T,>(v: T, ms = 350) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms))

const mock = {
  health: () => delay({ status: 'mock' }),
  list: (f: ComplaintFilters = {}) => delay(applyFilters(store, f)),
  get: (id: string) => {
    const c = store.find((x) => x.id === id)
    return c ? delay(c) : Promise.reject(new Error(`Complaint ${id} not found`))
  },
  similar: (id: string) => delay(sampleSimilarFor(id, store)),
  create: (body: CreateComplaintRequest): Promise<CreateComplaintResponse> => {
    // No AI runs in the frontend. Mock submissions get explicit placeholder values.
    const next = Math.max(...store.map((c) => Number(c.id.slice(3)))) + 1
    const c: Complaint = {
      id: `CP-${next}`,
      text: body.text,
      summary: body.text.length > 90 ? body.text.slice(0, 87).trimEnd() + '…' : body.text,
      department: 'Unassigned',
      department_confidence: null,
      urgency: 'medium',
      urgency_reason: 'Mock mode: no AI analysis was performed. Connect the backend to get the real department, urgency and reason.',
      locality: body.locality,
      status: 'pending',
      language: body.language,
      reference: body.reference ?? null,
      created_at: new Date().toISOString(),
      similar_count: null,
    }
    store.unshift(c)
    return delay({ ...c, similar: [] }, 900)
  },
  updateStatus: (id: string, body: UpdateStatusRequest) => {
    const c = store.find((x) => x.id === id)
    if (!c) return Promise.reject(new Error(`Complaint ${id} not found`))
    c.status = body.status
    c.updated_at = new Date().toISOString()
    return delay(c)
  },
  stats: () => delay(computeStats(store)),
}

export const complaintService = USE_MOCK ? mock : live

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
function clean(f: ComplaintFilters) {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== ''))
}

/** Client-side filtering; also used by the list page for instant search on fetched data. */
export function applyFilters(list: Complaint[], f: ComplaintFilters): Complaint[] {
  const q = f.search?.trim().toLowerCase()
  return list.filter(
    (c) =>
      (!f.department || c.department === f.department) &&
      (!f.urgency || c.urgency === f.urgency) &&
      (!f.status || c.status === f.status) &&
      (!q || [c.id, c.summary, c.text, c.locality, c.department].some((v) => v.toLowerCase().includes(q))),
  )
}

function computeStats(list: Complaint[]): DashboardStats {
  const count = <K extends string>(keyOf: (c: Complaint) => K) => {
    const m = new Map<K, number>()
    list.forEach((c) => m.set(keyOf(c), (m.get(keyOf(c)) ?? 0) + 1))
    return [...m].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count)
  }
  const groups = new Map<string, Complaint[]>()
  list.forEach((c) => {
    const k = `${c.locality}|${c.department}`
    groups.set(k, [...(groups.get(k) ?? []), c])
  })
  const urgencyOrder: Urgency[] = ['critical', 'high', 'medium', 'low']
  return {
    total: list.length,
    pending: list.filter((c) => c.status === 'pending' || c.status === 'in_review').length,
    high_priority: list.filter((c) => c.urgency === 'critical' || c.urgency === 'high').length,
    resolved: list.filter((c) => c.status === 'resolved').length,
    by_department: count((c) => c.department),
    by_urgency: urgencyOrder.map((u) => ({ key: u, count: list.filter((c) => c.urgency === u).length })),
    repeat_hotspots: [...groups.values()]
      .filter((g) => g.length >= 3)
      .map((g) => ({ locality: g[0].locality, department: g[0].department, count: g.length, latest_summary: g[0].summary }))
      .sort((a, b) => b.count - a.count),
  }
}
