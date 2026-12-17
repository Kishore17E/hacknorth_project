import type { Petition } from '../types/petition'
import { officialDepartment, officialUrgency } from './analytics'

const esc = (v: unknown) => {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Exports petitions as CSV. Addresses and evidence are left out on purpose (privacy). */
export function exportPetitionsCsv(ps: Petition[], name = 'civicpulse-petitions') {
  const head = ['reference', 'created_at', 'status', 'department_official', 'department_ai', 'confidence', 'urgency_official', 'urgency_ai', 'category', 'locality', 'latitude', 'longitude', 'language', 'summary', 'urgency_reason', 'assignee', 'similar_count']
  const rows = ps.map((p) => [p.reference_code, p.created_at, p.status, officialDepartment(p), p.department, p.department_confidence, officialUrgency(p), p.urgency, p.category, p.location_name, p.latitude?.toFixed(5), p.longitude?.toFixed(5), p.language, p.summary, p.urgency_reason, p.assignee, p.duplicate_count])
  const csv = '\uFEFF' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
