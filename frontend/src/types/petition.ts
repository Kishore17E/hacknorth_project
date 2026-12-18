/**
 * The frontend's internal data model. Every backend response is converted into these
 * shapes by services/adapters/backendAdapter.ts, so components never see raw API data.
 */

export const DEPARTMENTS = ['Water', 'Roads', 'Electricity', 'Sanitation', 'Health', 'Police'] as const
export type Department = (typeof DEPARTMENTS)[number]

export const URGENCIES = ['Critical', 'High', 'Medium', 'Low', 'Unassessed'] as const
export type Urgency = (typeof URGENCIES)[number]

export const STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Closed'] as const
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
  /** supervisor acknowledged the overdue escalation */
  escalation_ack_at?: string
  escalation_ack_by?: string
}

/** Citizen feedback after resolution. */
export interface CitizenFeedback {
  /** Null when the citizen reopened without rating the fix. */
  rating: 1 | 2 | 3 | 4 | 5 | null
  comment?: string
  reopened: boolean
  at: string
}

export interface InternalNote {
  text: string
  at: string
  author: string
}

/** Photo / video evidence attached to a petition. */
export interface Evidence {
  id: string
  kind: 'image' | 'video'
  url: string // object URL (session upload), backend URL, or data: URL for illustrative placeholders
  thumb_url?: string
  file_name: string
  size_bytes?: number | null
  width?: number | null
  height?: number | null
  uploaded_at: string
  /** true for generated illustrative placeholders in the demo dataset (never real photographs) */
  illustrative?: boolean
  /** session-only upload that the backend has not stored */
  local_only?: boolean
}

export interface Petition {
  id: number | string
  reference_code: string
  title?: string | null
  /** original citizen text, in the citizen's language */
  text: string
  /** ISO 639-1 code of the original text ("en", "ta", "hi", ...) */
  language?: string | null
  /** English translation of `text`, when the backend (or dataset) provides one */
  translated_text?: string | null
  /** short complaint type within a department, e.g. "Pipeline leak" */
  category?: string | null
  /** team or officer the petition is assigned to (official decision) */
  assignee?: string | null
  evidence?: Evidence[]
  address?: string | null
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
  analysis_method?: string
  matching_method?: 'minilm' | 'tfidf'
  duplicate_count?: number | null
  timeline?: TimelineEvent[]
  review?: HumanReview
  notes?: InternalNote[]
  resolution_note?: string | null
  /** set when the AI fields come from the in-browser demo simulator, not the backend */
  simulated?: boolean
  /** shared incident id when an officer confirmed several petitions describe the same incident */
  incident_id?: string | null
  /** reference of the incident's lead petition */
  incident_primary?: string | null
  feedback?: CitizenFeedback | null
  reopened_count?: number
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
  language: string
  address?: string
  files?: File[]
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
  assignee?: string
  duplicate?: { reference_code: string; decision: DuplicateDecision }
  /** supervisor acknowledges an overdue escalation */
  ackEscalation?: boolean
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
  /** short description of the rule that produced it */
  rule?: string
}

export type ThemeMode = 'auto' | 'light' | 'dark'
export type DemoRole = 'admin' | 'officer'

export interface Settings {
  name: string
  role: string
  email: string
  /** demo sign-in only: no real authentication */
  demoRole: DemoRole
  demoDepartment: Department | null
  signedIn: boolean
  theme: ThemeMode
  mapStyle: 'auto' | 'streets' | 'dark' | 'light'
  reduceMotion: boolean
  highContrast: boolean
  underlineLinks: boolean
  fontScale: 100 | 112 | 125
  defaultRange: 7 | 30 | 90
  density: 'comfortable' | 'compact'
  myDepartments: Department[]
  notifyStatus: boolean
  notifyCritical: boolean
  notifyDuplicates: boolean
}
