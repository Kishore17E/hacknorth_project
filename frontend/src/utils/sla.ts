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

export type EscalationLevel = 'Department head' | 'Supervisor'
export interface Escalation { level: EscalationLevel; reason: string; overdueH: number; acknowledged: boolean }

/**
 * DEMO escalation rule: an open petition past its demo SLA goes to a supervisor; past twice
 * the SLA it goes to the department head. A petition reopened by the citizen also escalates.
 */
export function escalationOf(p: Petition, now = Date.now()): Escalation | null {
  const s = slaInfo(p, now)
  if (s.closed) return null
  const acknowledged = !!p.review?.escalation_ack_at
  const overdueH = Math.max(0, -s.remainingH)
  if (s.overdue && overdueH >= s.hours) return { level: 'Department head', reason: `More than twice the ${s.hours}h demo target`, overdueH, acknowledged }
  if (s.overdue) return { level: 'Supervisor', reason: `Past the ${s.hours}h demo target`, overdueH, acknowledged }
  if ((p.reopened_count ?? 0) > 0) return { level: 'Supervisor', reason: 'Reopened by the citizen: issue not fixed', overdueH: 0, acknowledged }
  return null
}
