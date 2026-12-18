import { DEPT_KEYWORDS, URGENCY_RULES } from '../data/demoSimulator'
import { DEPARTMENTS, type Department, type Petition, type Urgency } from '../types/petition'

export type Mark = { start: number; end: number; word: string } & ({ kind: 'dept'; department: Department } | { kind: 'urgency'; level: Urgency })

export interface Explanation {
  /** the text that was checked (English translation for non-English petitions) */
  text: string
  usedTranslation: boolean
  marks: Mark[]
  /** distinct keyword hits per department, highest first */
  departments: { department: Department; hits: string[] }[]
  urgencyHits: { level: Urgency; words: string[] }[]
  runnerUp: Department | null
}

const esc = (s: string) => s.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Transparent keyword check that shows WHICH words in a petition support its department and
 * urgency. It runs in the browser and is shown as supporting evidence, not as the model itself.
 */
export function explainDecision(p: Pick<Petition, 'text' | 'translated_text' | 'language' | 'department'>): Explanation {
  const usedTranslation = !!(p.language && p.language !== 'en' && p.translated_text)
  const text = usedTranslation ? p.translated_text! : p.text
  const marks: Mark[] = []
  const find = (word: string, mk: (s: number, e: number) => Mark) => {
    const re = new RegExp(`(^|[^a-z])(${esc(word)}[a-z]*)`, 'gi')
    for (const m of text.matchAll(re)) {
      const start = (m.index ?? 0) + m[1].length
      marks.push(mk(start, start + m[2].length))
    }
  }
  const urgencyHits: Explanation['urgencyHits'] = []
  for (const r of URGENCY_RULES) {
    const words = r.words.filter((w) => new RegExp(`(^|[^a-z])${esc(w)}`, 'i').test(text))
    if (words.length) urgencyHits.push({ level: r.level, words })
    words.forEach((w) => find(w, (s, e) => ({ start: s, end: e, word: text.slice(s, e), kind: 'urgency', level: r.level })))
  }
  const departments = DEPARTMENTS.map((d) => {
    const hits = DEPT_KEYWORDS[d].filter((w) => new RegExp(`(^|[^a-z])${esc(w)}`, 'i').test(text))
    hits.forEach((w) => find(w, (s, e) => ({ start: s, end: e, word: text.slice(s, e), kind: 'dept', department: d })))
    return { department: d, hits }
  }).filter((x) => x.hits.length).sort((a, b) => b.hits.length - a.hits.length)

  // keep the first mark at each position; urgency marks win ties
  marks.sort((a, b) => a.start - b.start || (a.kind === 'urgency' ? -1 : 1))
  const clean: Mark[] = []
  for (const m of marks) if (!clean.length || m.start >= clean[clean.length - 1].end) clean.push(m)

  const runnerUp = departments.find((d) => d.department !== p.department)?.department ?? null
  return { text, usedTranslation, marks: clean, departments, urgencyHits, runnerUp }
}
