import { Construction, Droplets, HeartPulse, ShieldAlert, Trash2, Zap, type LucideIcon } from 'lucide-react'
import type { Department, Status, Urgency } from '../types/petition'

/** Astryx Token colours, plus the matching Stone icon colour for charts and map markers. */
type TokenColor = 'default' | 'red' | 'orange' | 'yellow' | 'green' | 'teal' | 'cyan' | 'blue' | 'purple' | 'pink' | 'gray'

export const DEPT_META: Record<Department, { icon: LucideIcon; color: string; token: TokenColor; blurb: string }> = {
  Water: { icon: Droplets, color: 'var(--color-icon-blue)', token: 'blue', blurb: 'Supply outages, leaks, contamination, pressure.' },
  Roads: { icon: Construction, color: 'var(--color-icon-orange)', token: 'orange', blurb: 'Potholes, signals, footpaths, unfinished works.' },
  Electricity: { icon: Zap, color: 'var(--color-icon-yellow)', token: 'yellow', blurb: 'Outages, live wires, transformers, streetlights.' },
  Sanitation: { icon: Trash2, color: 'var(--color-icon-green)', token: 'green', blurb: 'Garbage collection, drains, sewage, dumping.' },
  Health: { icon: HeartPulse, color: 'var(--color-icon-pink)', token: 'pink', blurb: 'Disease outbreaks, clinics, vector control.' },
  Police: { icon: ShieldAlert, color: 'var(--color-icon-purple)', token: 'purple', blurb: 'Theft, harassment, nuisance, public safety.' },
}

export const URGENCY_META: Record<Urgency, { color: string; token: TokenColor; cls: string; rank: number }> = {
  Critical: { color: 'var(--color-icon-red)', token: 'red', cls: 'tag-on', rank: 0 },
  High: { color: 'var(--color-icon-orange)', token: 'orange', cls: 'tag-out', rank: 1 },
  Medium: { color: 'var(--color-icon-yellow)', token: 'yellow', cls: 'tag-out', rank: 2 },
  Low: { color: 'var(--color-icon-gray)', token: 'gray', cls: 'tag-quiet', rank: 3 },
}

export const STATUS_META: Record<Status, { color: string; token: TokenColor; cls: string }> = {
  Submitted: { color: 'var(--color-icon-gray)', token: 'gray', cls: 'tag-quiet' },
  'Under Review': { color: 'var(--color-icon-blue)', token: 'blue', cls: 'tag-out' },
  Assigned: { color: 'var(--color-icon-purple)', token: 'purple', cls: 'tag-out' },
  'In Progress': { color: 'var(--color-icon-orange)', token: 'orange', cls: 'tag-out' },
  Resolved: { color: 'var(--color-icon-green)', token: 'green', cls: 'tag-in' },
  Closed: { color: 'var(--color-icon-teal)', token: 'teal', cls: 'tag-quiet' },
}
