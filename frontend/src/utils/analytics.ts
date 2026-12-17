/**
 * Aggregations computed from whatever petitions are loaded (mock dataset or backend list).
 * Used for charts, insight cards and hotspots, and as the fallback when the backend's
 * /api/analytics/* endpoints are not available yet. Nothing here is hardcoded.
 */
import { DEPARTMENTS, STATUSES, URGENCIES, type Department, type Hotspot, type Petition, type Status, type Urgency } from '../types/petition'

export const officialDepartment = (p: Petition) => p.review?.department ?? p.department
export const officialUrgency = (p: Petition) => p.review?.urgency ?? p.urgency
export const isOpen = (p: Petition) => p.status !== 'Resolved' && p.status !== 'Closed'

const H = 3_600_000
const urgencyRank: Record<Urgency, number> = { Critical: 0, High: 1, Medium: 2, Low: 3, Unassessed: 4 }

export interface Filters {
  rangeDays?: number | null
  departments?: Department[]
}

export function applyRange(ps: Petition[], f: Filters, now = Date.now()) {
  return ps.filter(
    (p) =>
      (!f.rangeDays || now - new Date(p.created_at).getTime() <= f.rangeDays * 24 * H) &&
      (!f.departments?.length || (officialDepartment(p) && f.departments.includes(officialDepartment(p)!))),
  )
}

export function overview(ps: Petition[], now = Date.now()) {
  return {
    total: ps.length,
    fresh: ps.filter((p) => now - new Date(p.created_at).getTime() <= 24 * H).length,
    critical: ps.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical').length,
    resolved: ps.filter((p) => !isOpen(p)).length,
    inProgress: ps.filter((p) => p.status === 'In Progress').length,
    high: ps.filter((p) => isOpen(p) && officialUrgency(p) === 'High').length,
    pending: ps.filter(isOpen).length,
    duplicates: ps.filter((p) => (p.duplicate_count ?? 0) > 0).length,
  }
}

export function byDepartment(ps: Petition[]) {
  return DEPARTMENTS.map((d) => {
    const list = ps.filter((p) => officialDepartment(p) === d)
    return { department: d, total: list.length, open: list.filter(isOpen).length, resolved: list.length - list.filter(isOpen).length }
  })
}

export function byUrgency(ps: Petition[]) {
  return URGENCIES.map((u) => ({ urgency: u, count: ps.filter((p) => officialUrgency(p) === u).length }))
}

export function byStatus(ps: Petition[]) {
  return STATUSES.map((s: Status) => ({ status: s, count: ps.filter((p) => p.status === s).length }))
}

export function workload(ps: Petition[]) {
  return DEPARTMENTS.map((d) => {
    const open = ps.filter((p) => isOpen(p) && officialDepartment(p) === d)
    return { department: d, Critical: 0, High: 0, Medium: 0, Low: 0, ...Object.fromEntries(URGENCIES.map((u) => [u, open.filter((p) => officialUrgency(p) === u).length])) } as { department: Department } & Record<Urgency, number>
  })
}

/** Daily, weekly or 30-day buckets of submitted vs resolved over the last `days`. */
export function timeSeries(ps: Petition[], days: number, bucket: 'day' | 'week' | 'month', now = Date.now()) {
  const size = bucket === 'day' ? 24 * H : bucket === 'week' ? 7 * 24 * H : 30 * 24 * H
  const n = Math.max(1, Math.ceil((days * 24 * H) / size))
  const end = new Date(now)
  end.setHours(23, 59, 59, 999)
  const start = end.getTime() - n * size
  const rows = Array.from({ length: n }, (_, i) => {
    const t = new Date(start + (i + 1) * size)
    return { label: t.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), submitted: 0, resolved: 0 }
  })
  for (const p of ps) {
    const ci = Math.floor((new Date(p.created_at).getTime() - start) / size)
    if (ci >= 0 && ci < n) rows[ci].submitted++
    if (p.resolved_at) {
      const ri = Math.floor((new Date(p.resolved_at).getTime() - start) / size)
      if (ri >= 0 && ri < n) rows[ri].resolved++
    }
  }
  return rows
}

export function resolutionPerformance(ps: Petition[]) {
  return DEPARTMENTS.map((d) => {
    const list = ps.filter((p) => officialDepartment(p) === d)
    const done = list.filter((p) => p.resolved_at)
    const avgH = done.length ? done.reduce((s, p) => s + (new Date(p.resolved_at!).getTime() - new Date(p.created_at).getTime()) / H, 0) / done.length : null
    return { department: d, rate: list.length ? Math.round((done.length / list.length) * 100) : 0, avgDays: avgH == null ? null : Math.round((avgH / 24) * 10) / 10, resolved: done.length, total: list.length }
  })
}

/** Locality + department groups with at least `min` petitions. */
export function hotspots(ps: Petition[], min = 3): Hotspot[] {
  const groups = new Map<string, Petition[]>()
  for (const p of ps) {
    const d = officialDepartment(p)
    if (!d || !p.location_name || p.latitude == null || p.longitude == null) continue
    const k = `${p.location_name}|${d}`
    groups.set(k, [...(groups.get(k) ?? []), p])
  }
  return [...groups.entries()]
    .filter(([, g]) => g.length >= min)
    .map(([key, g]) => ({
      key,
      location_name: g[0].location_name!,
      department: officialDepartment(g[0])!,
      count: g.length,
      open_count: g.filter(isOpen).length,
      latitude: g.reduce((s, p) => s + p.latitude!, 0) / g.length,
      longitude: g.reduce((s, p) => s + p.longitude!, 0) / g.length,
      top_urgency: g.map(officialUrgency).sort((a, b) => urgencyRank[a] - urgencyRank[b])[0],
      petition_refs: g.map((p) => p.reference_code),
    }))
    .sort((a, b) => b.open_count - a.open_count || b.count - a.count)
}

/** Plain-language observations derived from the numbers currently on screen. */
export function insights(ps: Petition[]): { tone: 'info' | 'warn' | 'good'; text: string }[] {
  if (!ps.length) return []
  const out: { tone: 'info' | 'warn' | 'good'; text: string }[] = []
  const dept = byDepartment(ps).sort((a, b) => b.total - a.total)
  const share = Math.round((dept[0].total / ps.length) * 100)
  out.push({ tone: 'info', text: `${dept[0].department}-related petitions are the largest share of this dataset (${share}%, ${dept[0].total} of ${ps.length}).` })
  const crit = ps.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical')
  if (crit.length) {
    const cd = byDepartment(crit).sort((a, b) => b.total - a.total)[0]
    out.push({ tone: 'warn', text: `${crit.length} critical petition${crit.length > 1 ? 's are' : ' is'} still open; ${cd.department} has the most (${cd.total}).` })
  }
  const hs = hotspots(ps)
  if (hs.length) out.push({ tone: 'warn', text: `${hs[0].location_name} has ${hs[0].count} related ${hs[0].department.toLowerCase()} petitions, the strongest repeat-complaint hotspot.` })
  const perf = resolutionPerformance(ps).filter((p) => p.avgDays != null).sort((a, b) => a.avgDays! - b.avgDays!)
  if (perf.length >= 2) out.push({ tone: 'good', text: `${perf[0].department} resolves fastest (avg ${perf[0].avgDays} days); ${perf[perf.length - 1].department} is slowest (avg ${perf[perf.length - 1].avgDays} days).` })
  const dup = ps.filter((p) => (p.duplicate_count ?? 0) > 0).length
  if (dup) out.push({ tone: 'info', text: `${Math.round((dup / ps.length) * 100)}% of petitions have at least one similar petition, a sign of repeated reports of the same problems.` })
  return out
}

export function duplicateStats(ps: Petition[]) {
  const confirmed = ps.reduce((n, p) => n + Object.values(p.review?.duplicate_decisions ?? {}).filter((d) => d === 'confirmed').length, 0)
  return {
    withMatches: ps.filter((p) => (p.duplicate_count ?? 0) > 0).length,
    confirmed,
    byDepartment: DEPARTMENTS.map((d) => {
      const list = ps.filter((p) => officialDepartment(p) === d)
      const dup = list.filter((p) => (p.duplicate_count ?? 0) > 0).length
      return { department: d, share: list.length ? Math.round((dup / list.length) * 100) : 0, count: dup }
    }),
  }
}
