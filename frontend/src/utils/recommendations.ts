/**
 * Rule-based recommendations derived from petition patterns (hotspots and open critical
 * petitions). Transparent rules running in the browser, labelled as such in the UI.
 * They are suggestions for officials, never automatic actions.
 */
import type { Department, Petition, Recommendation, Urgency } from '../types/petition'
import { hotspots, isOpen, officialDepartment, officialUrgency } from './analytics'

const CLUSTER_ACTION: Record<Department, { title: string; action: string }> = {
  Water: { title: 'Joint pipeline inspection', action: 'Send one water-board crew to inspect the shared pipeline segment and fix all reported leaks in a single visit.' },
  Roads: { title: 'Prioritised road inspection', action: 'Schedule a road-condition survey of the stretch and patch the reported potholes as one work order.' },
  Electricity: { title: 'Feeder and streetlight circuit audit', action: 'Audit the local feeder and streetlight circuit rather than replacing individual lamps.' },
  Sanitation: { title: 'Area-level sanitation review', action: 'Review the collection route and bin capacity for the whole locality; consider an extra pickup slot.' },
  Health: { title: 'Vector-control drive', action: 'Run fogging and clear breeding sites across the locality; alert the nearest health centre.' },
  Police: { title: 'Increase evening patrols', action: 'Add patrol coverage in the reported hours and review CCTV coverage for the area.' },
}

const CRITICAL_ACTION: Record<Department, string> = {
  Water: 'Dispatch emergency water supply (tanker) and inspect the source today.',
  Roads: 'Barricade the hazard immediately and schedule an emergency repair.',
  Electricity: 'Isolate the line and send a safety inspection crew immediately.',
  Sanitation: 'Send an emergency desilting / suction crew and inform the health team.',
  Health: 'Alert the health officer for an immediate field visit.',
  Police: 'Notify the local station for an immediate response.',
}

export function buildRecommendations(ps: Petition[]): Recommendation[] {
  const recs: Recommendation[] = []
  const inHotspot = new Set<string>()

  for (const h of hotspots(ps.filter(isOpen), 2)) {
    if (h.open_count < 2) continue
    h.petition_refs.forEach((r) => inHotspot.add(r))
    const priority: Urgency = h.top_urgency === 'Critical' || h.open_count >= 4 ? 'Critical' : h.top_urgency === 'Low' ? 'Medium' : 'High'
    const a = CLUSTER_ACTION[h.department]
    recs.push({
      id: `cluster-${h.key}`,
      title: `${a.title}: ${h.location_name}`,
      department: h.department,
      priority,
      reason: `${h.open_count} open ${h.department.toLowerCase()} petitions from ${h.location_name} describe related problems. Handling them together avoids repeat visits.`,
      action: a.action,
      related: h.petition_refs,
      requires_approval: true,
      location_name: h.location_name,
      source: 'rules',
    })
  }

  for (const p of ps) {
    const d = officialDepartment(p)
    if (!d || !isOpen(p) || officialUrgency(p) !== 'Critical' || inHotspot.has(p.reference_code)) continue
    recs.push({
      id: `critical-${p.reference_code}`,
      title: `Immediate safety response: ${p.location_name ?? p.reference_code}`,
      department: d,
      priority: 'Critical',
      reason: `Critical petition: “${p.summary}”. ${p.urgency_reason}`,
      action: CRITICAL_ACTION[d],
      related: [p.reference_code],
      requires_approval: true,
      location_name: p.location_name ?? undefined,
      source: 'rules',
    })
  }

  const rank: Record<Urgency, number> = { Critical: 0, High: 1, Medium: 2, Low: 3 }
  return recs.sort((a, b) => rank[a.priority] - rank[b.priority] || b.related.length - a.related.length)
}

export function recommendationsFor(p: Petition, all: Petition[]) {
  return buildRecommendations(all).filter((r) => r.related.includes(p.reference_code))
}
