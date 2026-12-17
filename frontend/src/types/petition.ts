/**
 * The frontend's internal data model. Every backend response is converted into these
 * shapes by services/adapters/backendAdapter.ts, so components never see raw API data.
 */

export const DEPARTMENTS = ['Water', 'Roads', 'Electricity', 'Sanitation', 'Health', 'Police'] as const
export type Department = (typeof DEPARTMENTS)[number]

export const URGENCIES = ['Critical', 'High', 'Medium', 'Low'] as const
export type Urgency = (typeof URGENCIES)[number]

export const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'] as const
export type Status = (typeof STATUSES)[number]

export type DataSource = 'mock' | 'api'

export interface TimelineEvent {
  status: Status
  at: string // ISO
  note?: string
}

export type DuplicateDecision = 'confirmed' | 'rejected'

export interface HumanReview {
  department?: Department
  urgency?: Urgency
  duplicate_decisions?: Record<string, DuplicateDecision> // keyed by matching reference_code
  reviewed_at?: string
}

export interface InternalNote {
  text: string
  at: string
  author: string
}

export interface Petition {
  id: number | string
  reference_code: string
  title?: string | null
  text: string
  /** AI-predicted department (null when the backend could not classify) */
  department: Department | null
  department_confidence?: number | null
  urgency: Urgency
  urgency_reason: string
  summary: string
  status: Status
  latitude?: number | null
  longitude?: number | null
  location_name?: string | null
  /** true when the location is a synthetic / approximate demo location */
  location_is_demo?: boolean
  created_at: string
  updated_at?: string | null
  resolved_at?: string | null
  duplicate_count?: number | null
  timeline?: TimelineEvent[]
  review?: HumanReview
  notes?: InternalNote[]
  resolution_note?: string | null
  /** set when the AI fields come from the in-browser demo simulator, not the backend */
  simulated?: boolean
}

export interface DuplicateMatch {
  id: number | string
  reference_code: string
  similarity: number // 0..1
  department: Department | null
  summary: string
  status?: Status | null
  location_name?: string | null
  latitude?: number | null
  longitude?: number | null
  created_at?: string | null
}

export interface NewPetitionInput {
  title: string
  text: string
  department?: Department | null // optional citizen hint
  location_name: string
  latitude: number
  longitude: number
  location_is_demo: boolean
}

export interface ReviewInput {
  department?: Department
  urgency?: Urgency
  status?: Status
  note?: string
  duplicate?: { reference_code: string; decision: DuplicateDecision }
}

export interface Hotspot {
  key: string
  location_name: string
  department: Department
  count: number
  latitude: number
  longitude: number
  open_count: number
  top_urgency: Urgency
  petition_refs: string[]
}

export interface Recommendation {
  id: string
  title: string
  department: Department
  priority: Urgency
  reason: string
  action: string
  related: string[] // reference codes
  requires_approval: boolean
  location_name?: string
  source: 'backend' | 'rules'
}

export interface Settings {
  name: string
  role: string
  email: string
  theme: 'midnight' | 'graphite'
  reduceMotion: boolean
  defaultRange: 7 | 30 | 90
  density: 'comfortable' | 'compact'
  myDepartments: Department[]
  notifyStatus: boolean
  notifyCritical: boolean
  notifyDuplicates: boolean
}
