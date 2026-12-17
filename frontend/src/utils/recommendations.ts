/**
 * Transparent, rule-based recommendations built from department, urgency and petition
 * history. They run in the browser over the loaded petitions, are labelled "Rule-based",
 * and are suggestions for officials: nothing is executed automatically.
 *
 * Rule table (agreed with the team):
 *   Critical electricity complaint          → Immediate safety inspection
 *   Multiple water complaints in same area  → Inspect shared pipeline
 *   Repeated pothole / road complaints      → Prioritise road inspection
 *   Multiple sanitation complaints          → Schedule area-level cleaning
 *   Similar health complaints               → Request public health assessment
 *   Critical health / sanitation / police   → Faster human review
 */
import type { Department, Petition, Recommendation, Urgency } from '../types/petition'
import { isOpen, officialDepartment, officialUrgency } from './analytics'

const rank: Record<Urgency, number> = { Critical: 0, High: 1, Medium: 2, Low: 3, Unassessed: 4 }
const top = (ps: Petition[]) => ps.map(officialUrgency).sort((a, b) => rank[a] - rank[b])[0]

const CLUSTER: Partial<Record<Department, { title: string; action: string; rule: string; min: number }>> = {
  Water: { title: 'Inspect shared pipeline', rule: 'Multiple water complaints in the same area', min: 2, action: 'Send one water-board crew to inspect the shared pipeline segment and fix all reported faults in a single visit.' },
  Roads: { title: 'Prioritise road inspection', rule: 'Repeated pothole / road complaints in the same area', min: 2, action: 'Schedule a road-condition survey of the stretch and handle the reported potholes as one work order.' },
  Sanitation: { title: 'Schedule area-level cleaning', rule: 'Multiple sanitation complaints in the same area', min: 2, action: 'Schedule an area-wide cleaning drive and review the collection route and bin capacity for the locality.' },
  Health: { title: 'Request public health assessment', rule: 'Similar health complaints in the same area', min: 2, action: 'Ask the health officer for a public-health assessment of the locality (e.g. vector-control survey).' },
}

export function buildRecommendations(ps: Petition[]): Recommendation[] {
  const open = ps.filter(isOpen)
  const recs: Recommendation[] = []
  const covered = new Set<string>()

  // area clusters
  const groups = new Map<string, Petition[]>()
  for (const p of open) {
    const d = officialDepartment(p)
    if (!d || !CLUSTER[d] || !p.location_name) continue
    const k = `${p.location_name}|${d}`
    groups.set(k, [...(groups.get(k) ?? []), p])
  }
  for (const [k, g] of groups) {
    const d = officialDepartment(g[0])!
    const c = CLUSTER[d]!
    if (g.length < c.min) continue
    const potholes = d === 'Roads' && g.some((p) => /pothole/i.test(`${p.category} ${p.translated_text ?? p.text}`))
    g.forEach((p) => covered.add(p.reference_code))
    const t = top(g)
    recs.push({
      id: `cluster-${k}`,
      title: `${c.title}: ${g[0].location_name}`,
      department: d,
      priority: t === 'Critical' || g.length >= 4 ? 'Critical' : t === 'Low' ? 'Medium' : 'High',
      reason: `${g.length} open ${d.toLowerCase()} petitions${potholes ? ' mentioning potholes' : ''} come from ${g[0].location_name}. Handling them together avoids repeat site visits and may reveal a shared root cause.`,
      action: c.action,
      related: g.map((p) => p.reference_code),
      requires_approval: true,
      location_name: g[0].location_name ?? undefined,
      source: 'rules',
      rule: c.rule,
    })
  }

  // critical single petitions
  for (const p of open) {
    const d = officialDepartment(p)
    if (!d || officialUrgency(p) !== 'Critical') continue
    if (d === 'Electricity') {
      recs.push({ id: `safety-${p.reference_code}`, title: `Immediate safety inspection: ${p.location_name ?? p.reference_code}`, department: d, priority: 'Critical', reason: `Critical electricity petition: “${p.summary}”. ${p.urgency_reason}`, action: 'Isolate the line if needed and send a safety inspection crew immediately.', related: [p.reference_code], requires_approval: true, location_name: p.location_name ?? undefined, source: 'rules', rule: 'Critical electricity complaint' })
    } else if (!covered.has(p.reference_code)) {
      recs.push({ id: `review-${p.reference_code}`, title: `Faster human review: ${p.location_name ?? p.reference_code}`, department: d, priority: 'Critical', reason: `Critical ${d.toLowerCase()} petition: “${p.summary}”. ${p.urgency_reason}`, action: 'Review this petition today and decide on an immediate response.', related: [p.reference_code], requires_approval: true, location_name: p.location_name ?? undefined, source: 'rules', rule: `Critical ${d.toLowerCase()} complaint` })
    }
  }

  return recs.sort((a, b) => rank[a.priority] - rank[b.priority] || b.related.length - a.related.length)
}

export function recommendationsFor(p: Petition, all: Petition[]) {
  return buildRecommendations(all).filter((r) => r.related.includes(p.reference_code))
}
