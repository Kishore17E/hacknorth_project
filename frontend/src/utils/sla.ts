import type { Petition, Urgency } from '../types/petition'
import { officialUrgency } from './analytics'

/**
 * DEMO service-level targets (hours to resolution) used to flag overdue petitions.
 * These are illustrative values for the demo, not an official government policy.
 */
export const DEMO_SLA_HOURS: Record<Exclude<Urgency, 'Unassessed'>, number> = { Critical: 24, High: 72, Medium: 168, Low: 336 }

export function slaInfo(p: Petition, now = Date.now()) {
  const urgency = officialUrgency(p)
  const hours = urgency === 'Unassessed' ? Infinity : DEMO_SLA_HOURS[urgency]
  const due = new Date(p.created_at).getTime() + hours * 3_600_000
  const closed = p.status === 'Resolved' || p.status === 'Closed'
  const remainingH = (due - now) / 3_600_000
  return { due, hours, closed, overdue: !closed && remainingH < 0, remainingH, nearing: !closed && remainingH >= 0 && remainingH < hours * 0.25 }
}

export function fmtRemaining(h: number) {
  if (!Number.isFinite(h)) return 'pending review'
  const a = Math.abs(h)
  const s = a < 1 ? `${Math.round(a * 60)}m` : a < 48 ? `${Math.round(a)}h` : `${Math.round(a / 24)}d`
  return h < 0 ? `${s} overdue` : `${s} left`
}
