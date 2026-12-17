import { Construction, Droplets, HeartPulse, ShieldAlert, Trash2, Zap, type LucideIcon } from 'lucide-react'
import type { Department, Status, Urgency } from '../types/petition'

export const DEPT_META: Record<Department, { icon: LucideIcon; color: string; blurb: string }> = {
  Water: { icon: Droplets, color: '#4FA3FF', blurb: 'Supply outages, leaks, contamination, pressure.' },
  Roads: { icon: Construction, color: '#A78BFA', blurb: 'Potholes, signals, footpaths, unfinished works.' },
  Electricity: { icon: Zap, color: '#FFC857', blurb: 'Outages, live wires, transformers, streetlights.' },
  Sanitation: { icon: Trash2, color: '#3DDC97', blurb: 'Garbage collection, drains, sewage, dumping.' },
  Health: { icon: HeartPulse, color: '#FF7AA2', blurb: 'Disease outbreaks, clinics, vector control.' },
  Police: { icon: ShieldAlert, color: '#53E0D0', blurb: 'Theft, harassment, nuisance, public safety.' },
}

export const URGENCY_META: Record<Urgency, { color: string; cls: string; rank: number }> = {
  Critical: { color: '#FF5D6C', cls: 'bg-crit/12 text-crit ring-crit/35', rank: 0 },
  High: { color: '#FF9A4D', cls: 'bg-high/12 text-high ring-high/35', rank: 1 },
  Medium: { color: '#F5C84C', cls: 'bg-med/12 text-med ring-med/30', rank: 2 },
  Low: { color: '#7F92A8', cls: 'bg-low/15 text-low ring-low/35', rank: 3 },
}

export const STATUS_META: Record<Status, { color: string; cls: string }> = {
  Submitted: { color: '#92A4B8', cls: 'bg-tint/[0.06] text-muted ring-tint/15' },
  'Under Review': { color: '#579BFF', cls: 'bg-azure/12 text-azure ring-azure/35' },
  Assigned: { color: '#A78BFA', cls: 'bg-violet/12 text-violet ring-violet/35' },
  'In Progress': { color: '#FFC857', cls: 'bg-gold/12 text-gold ring-gold/30' },
  Resolved: { color: '#3DDC97', cls: 'bg-ok/12 text-ok ring-ok/35' },
  Closed: { color: '#64748B', cls: 'bg-tint/[0.08] text-dim ring-tint/20' },
}
