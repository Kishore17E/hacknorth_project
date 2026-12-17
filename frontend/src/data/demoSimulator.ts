/**
 * DEMO SIMULATOR: used ONLY in mock mode (VITE_DATA_MODE=mock).
 *
 * This is NOT the CivicPulse AI model. It is a small set of transparent keyword rules
 * so the citizen → officer demo flow can run without the backend. Every petition it
 * analyses is flagged `simulated: true`, and the UI labels those results "Demo simulation".
 * In API mode none of this runs: classification, urgency, summaries and duplicate
 * detection come from the FastAPI backend.
 */
import type { Department, Urgency } from '../types/petition'
import { distanceKm } from './locations'

export const DEPT_KEYWORDS: Record<Department, string[]> = {
  Water: ['water', 'pipe', 'pipeline', 'tap', 'leak', 'supply', 'tanker', 'drinking', 'borewell', 'valve', 'pressure'],
  Roads: ['road', 'pothole', 'footpath', 'pavement', 'traffic', 'signal', 'speed breaker', 'bridge', 'divider', 'asphalt', 'flyover'],
  Electricity: ['power', 'electric', 'current', 'wire', 'transformer', 'streetlight', 'street light', 'voltage', 'outage', 'meter', 'eb '],
  Sanitation: ['garbage', 'waste', 'drain', 'sewage', 'dustbin', 'trash', 'toilet', 'dump', 'manhole', 'litter', 'clean'],
  Health: ['hospital', 'dengue', 'mosquito', 'clinic', 'fever', 'health', 'ambulance', 'medicine', 'dog bite', 'disease', 'doctor'],
  Police: ['theft', 'police', 'harass', 'fight', 'drunk', 'chain', 'snatch', 'robbery', 'illegal', 'noise', 'stalk', 'gambling'],
}

export const URGENCY_RULES: { level: Urgency; words: string[]; reason: string }[] = [
  { level: 'Critical', words: ['live wire', 'electrocut', 'fire', 'collapsed', 'sewage entering', 'injured', 'outbreak', 'assault', 'unconscious', 'sparking'], reason: 'Describes an immediate danger to life or a public-health emergency.' },
  { level: 'High', words: ['no water', 'days', 'accident', 'unsafe', 'leak', 'overflow', 'contaminat', 'dark', 'dengue', 'children', 'elderly', 'snatch', 'theft'], reason: 'Describes a harmful or prolonged disruption of an essential service, or a safety risk to vulnerable residents.' },
  { level: 'Low', words: ['request', 'suggest', 'please add', 'minor', 'improve', 'repaint', 'beautif'], reason: 'An improvement request with no service failure or safety risk described.' },
]

const STOP = new Set('a an the is are was were be been of on in at to for and or near our my we i it its this that there has have had since from with by very please not no'.split(' '))

export function simulateClassification(text: string, hint?: Department | null) {
  const t = ` ${text.toLowerCase()} `
  const scores = (Object.keys(DEPT_KEYWORDS) as Department[]).map((d) => ({
    d,
    s: DEPT_KEYWORDS[d].reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0) + (hint === d ? 0.5 : 0),
  }))
  scores.sort((a, b) => b.s - a.s)
  const total = scores.reduce((n, x) => n + x.s, 0)
  if (!scores[0].s) return { department: hint ?? null, confidence: hint ? 0.5 : null }
  const share = scores[0].s / total
  return { department: scores[0].d, confidence: Math.min(0.96, Math.round((0.5 + share * 0.45) * 100) / 100) }
}

export function simulateUrgency(text: string): { urgency: Urgency; reason: string } {
  const t = text.toLowerCase()
  for (const r of URGENCY_RULES) {
    const hit = r.words.find((w) => t.includes(w))
    if (hit) return { urgency: r.level, reason: `${r.reason} (Demo rule matched “${hit.trim()}”.)` }
  }
  return { urgency: 'Medium', reason: 'A service problem without signs of immediate danger. (Demo default rule.)' }
}

export function simulateSummary(text: string, title?: string) {
  const first = (title?.trim() || text.split(/(?<=[.!?])\s/)[0] || text).replace(/\s+/g, ' ').trim()
  const s = first.charAt(0).toUpperCase() + first.slice(1)
  return s.length > 96 ? s.slice(0, 93).trimEnd() + '…' : s.replace(/[.!?]$/, '')
}

const stemCache = new Map<string, Set<string>>()
function stems(text: string) {
  const hit = stemCache.get(text)
  if (hit) return hit
  const out = new Set(
    text
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => w.slice(0, 4)),
  )
  stemCache.set(text, out)
  return out
}

/** Dice overlap of word stems, nudged by department and distance. Demo only. */
export function simulateSimilarity(
  a: { text: string; translated_text?: string | null; department: Department | null; latitude?: number | null; longitude?: number | null },
  b: { text: string; translated_text?: string | null; department: Department | null; latitude?: number | null; longitude?: number | null },
) {
  // non-English petitions are compared through their English translation when one exists
  const A = stems(a.translated_text || a.text)
  const B = stems(b.translated_text || b.text)
  if (!A.size || !B.size) return 0
  let inter = 0
  A.forEach((w) => B.has(w) && inter++)
  const text = (2 * inter) / (A.size + B.size)
  // context bonuses only count when the wording itself already overlaps
  let score = text
  if (text >= 0.25) {
    if (a.department && a.department === b.department) score += 0.1
    if (a.latitude != null && a.longitude != null && b.latitude != null && b.longitude != null) {
      const km = distanceKm(a.latitude, a.longitude, b.latitude, b.longitude)
      if (km < 0.6) score += 0.14
      else if (km > 1.2) score -= 0.5 // similar wording in a different area is a different incident
    }
  } else score *= 0.6
  return Math.max(0, Math.min(0.97, Math.round(score * 100) / 100))
}

export const SIMILARITY_THRESHOLD = 0.55
