import { Construction, Droplets, HeartPulse, ShieldAlert, Trash2, Zap, type LucideIcon } from 'lucide-react'
import type { Department, Status, Urgency } from '../types/petition'

export const DEPT_META: Record<Department, { icon: LucideIcon; color: string; blurb: string }> = {
  Water: { icon: Droplets, color: '#2B7FD6', blurb: 'Supply outages, leaks, contamination, pressure.' },
  Roads: { icon: Construction, color: '#D07A1F', blurb: 'Potholes, signals, footpaths, unfinished works.' },
  Electricity: { icon: Zap, color: '#7C5CD6', blurb: 'Outages, live wires, transformers, streetlights.' },
  Sanitation: { icon: Trash2, color: '#1F9D6B', blurb: 'Garbage collection, drains, sewage, dumping.' },
  Health: { icon: HeartPulse, color: '#D6457A', blurb: 'Disease outbreaks, clinics, vector control.' },
  Police: { icon: ShieldAlert, color: '#3F63C9', blurb: 'Theft, harassment, nuisance, public safety.' },
}

export const URGENCY_META: Record<Urgency, { color: string; cls: string; rank: number }> = {
  Critical: { color: '#DC2626', cls: 'bg-crit/18 text-crit ring-crit/45', rank: 0 },
  High: { color: '#EA6A0C', cls: 'bg-high/18 text-high ring-high/45', rank: 1 },
  Unassessed: { color: '#64748B', cls: 'bg-muted/10 text-muted ring-line', rank: 4 },
  Medium: { color: '#CA8A04', cls: 'bg-med/18 text-med ring-med/30', rank: 2 },
  Low: { color: '#6B7C74', cls: 'bg-low/15 text-low ring-low/45', rank: 3 },
}

export const STATUS_META: Record<Status, { color: string; cls: string }> = {
  Submitted: { color: '#8A978F', cls: 'bg-tint/[0.06] text-muted ring-tint/15' },
  'Under Review': { color: '#3F7FD0', cls: 'bg-info/15 text-info ring-info/40' },
  Assigned: { color: '#7C5CD6', cls: 'bg-violet/18 text-violet ring-violet/45' },
  'In Progress': { color: '#D08A2C', cls: 'bg-gold/18 text-gold ring-gold/30' },
  Resolved: { color: '#1F9D6B', cls: 'bg-ok/18 text-ok ring-ok/45' },
  Closed: { color: '#6B7C74', cls: 'bg-tint/[0.08] text-dim ring-tint/20' },
}
