import type { ComplaintStatus, Urgency } from '../types/complaint'

export const URGENCY_META: Record<Urgency, { label: string; badge: string; dot: string; chart: string; rank: number }> = {
  critical: { label: 'Critical', badge: 'bg-red-50 text-red-700 ring-red-200', dot: 'bg-red-600', chart: '#dc2626', rank: 0 },
  high: { label: 'High', badge: 'bg-orange-50 text-orange-700 ring-orange-200', dot: 'bg-orange-500', chart: '#f97316', rank: 1 },
  medium: { label: 'Medium', badge: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-400', chart: '#f59e0b', rank: 2 },
  low: { label: 'Low', badge: 'bg-slate-100 text-slate-600 ring-slate-200', dot: 'bg-slate-400', chart: '#94a3b8', rank: 3 },
}

export const STATUS_META: Record<ComplaintStatus, { label: string; badge: string }> = {
  pending: { label: 'Pending', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
  in_review: { label: 'In review', badge: 'bg-sky-50 text-sky-700 ring-sky-200' },
  in_progress: { label: 'In progress', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  resolved: { label: 'Resolved', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  rejected: { label: 'Rejected', badge: 'bg-zinc-100 text-zinc-500 ring-zinc-200' },
}

export const URGENCIES = Object.keys(URGENCY_META) as Urgency[]
export const STATUSES = Object.keys(STATUS_META) as ComplaintStatus[]
