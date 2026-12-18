import { Construction, Droplets, HeartPulse, ShieldAlert, Trash2, Zap, type LucideIcon } from 'lucide-react'
import type { Department, Status, Urgency } from '../types/petition'

export const DEPT_META: Record<Department, { icon: LucideIcon; color: string; blurb: string }> = {
  Water: { icon: Droplets, color: 'var(--cp-fg)', blurb: 'Supply outages, leaks, contamination, pressure.' },
  Roads: { icon: Construction, color: 'var(--cp-fg)', blurb: 'Potholes, signals, footpaths, unfinished works.' },
  Electricity: { icon: Zap, color: 'var(--cp-fg)', blurb: 'Outages, live wires, transformers, streetlights.' },
  Sanitation: { icon: Trash2, color: 'var(--cp-fg)', blurb: 'Garbage collection, drains, sewage, dumping.' },
  Health: { icon: HeartPulse, color: 'var(--cp-fg)', blurb: 'Disease outbreaks, clinics, vector control.' },
  Police: { icon: ShieldAlert, color: 'var(--cp-fg)', blurb: 'Theft, harassment, nuisance, public safety.' },
}

export const URGENCY_META: Record<Urgency, { color: string; cls: string; rank: number }> = {
  // Ink: urgency is told by weight and the word itself, never by colour alone.
  Critical: { color: 'var(--cp-crit)', cls: 'tag-on', rank: 0 },
  High: { color: 'var(--cp-high)', cls: 'tag-out text-fg', rank: 1 },
  Medium: { color: 'var(--cp-med)', cls: 'tag-out', rank: 2 },
  Low: { color: 'var(--cp-low)', cls: 'tag-quiet', rank: 3 },
}

export const STATUS_META: Record<Status, { color: string; cls: string }> = {
  // Teal means the one good state; everything still open is an outline.
  Submitted: { color: 'var(--cp-low)', cls: 'tag-out' },
  'Under Review': { color: 'var(--cp-med)', cls: 'tag-out' },
  Assigned: { color: 'var(--cp-high)', cls: 'tag-out text-fg' },
  'In Progress': { color: 'var(--cp-fg)', cls: 'tag-out text-fg' },
  Resolved: { color: 'var(--cp-ok)', cls: 'tag-in' },
  Closed: { color: 'var(--cp-dim)', cls: 'tag-quiet' },
}
