/**
 * CivicPulse API types.
 *
 * PROVISIONAL: there is no docs/API_CONTRACT.md in the repo yet. These shapes are the
 * frontend's *proposal* (see frontend/docs/API_CONTRACT_PROPOSAL.md). Field names must be confirmed
 * with the backend developer before switching VITE_USE_MOCK=false. If the backend differs,
 * adapt it in services/complaintService.ts (mapping layer), not in components.
 */

export type Urgency = 'critical' | 'high' | 'medium' | 'low'

export type ComplaintStatus = 'pending' | 'in_review' | 'in_progress' | 'resolved' | 'rejected'

export type Language = 'en' | 'ta'

export interface Complaint {
  id: string
  text: string
  summary: string
  department: string
  /** 0–1 classifier confidence, if the backend provides it */
  department_confidence?: number | null
  urgency: Urgency
  urgency_reason: string
  locality: string
  status: ComplaintStatus
  language: Language
  reference?: string | null
  created_at: string // ISO 8601
  updated_at?: string | null
  /** number of semantically similar earlier complaints, if the backend provides it */
  similar_count?: number | null
}

export interface SimilarComplaint {
  id: string
  summary: string
  locality: string
  /** cosine similarity 0–1 from the backend; never computed in the frontend */
  similarity: number
  status?: ComplaintStatus | null
  created_at?: string | null
}

export interface CreateComplaintRequest {
  text: string
  locality: string
  language: Language
  reference?: string
}

/** POST /api/petitions returns the analysed complaint plus its matches */
export interface CreateComplaintResponse extends Complaint {
  similar?: SimilarComplaint[]
}

export interface UpdateStatusRequest {
  status: ComplaintStatus
  note?: string
}

export interface ComplaintFilters {
  search?: string
  department?: string
  urgency?: Urgency
  status?: ComplaintStatus
}

export interface CountItem<K extends string = string> {
  key: K
  count: number
}

export interface RepeatHotspot {
  locality: string
  department: string
  count: number
  latest_summary: string
}

export interface DashboardStats {
  total: number
  pending: number
  high_priority: number
  resolved: number
  by_department: CountItem[]
  by_urgency: CountItem<Urgency>[]
  repeat_hotspots: RepeatHotspot[]
}

export interface HealthResponse {
  status: string
}
