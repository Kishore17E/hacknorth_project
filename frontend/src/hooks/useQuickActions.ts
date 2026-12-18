import { useState } from 'react'
import { usePetitions } from '../context/PetitionsContext'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { getErrorMessage } from '../services/config'
import { petitionService } from '../services/petitionService'
import type { Petition, ReviewInput, Status } from '../types/petition'
import { STATUSES } from '../types/petition'

/** One-click officer actions used on queue cards. Each is a recorded human decision. */
export function useQuickActions() {
  const { upsert, allPetitions } = usePetitions()
  const { settings } = useSettings()
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)

  const run = async (p: Petition, input: ReviewInput, msg: string) => {
    setBusy(p.reference_code)
    try {
      const r = await petitionService.review(p, input, settings.name, allPetitions)
      upsert(r.petition); r.related?.forEach(upsert)
      toast(r.persisted ? 'success' : 'warn', msg, r.persisted ? (r.related?.length ? `${p.reference_code} + ${r.related.length} linked petition(s) in ${p.incident_id}` : p.reference_code) : 'Saved for this session only (backend endpoint missing).')
    } catch (e) {
      toast('error', 'Action failed', getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  return {
    busy,
    assign: (p: Petition, team: string) => run(p, { assignee: team, status: ['Submitted', 'Under Review'].includes(p.status) ? 'Assigned' : undefined, note: `Assigned to ${team}` }, `Assigned to ${team}`),
    setStatus: (p: Petition, s: Status) => run(p, { status: s, note: `Status changed to ${s}` }, `Moved to ${s}`),
    advance: (p: Petition) => {
      const next = STATUSES[Math.min(STATUSES.indexOf(p.status) + 1, STATUSES.length - 1)]
      return run(p, { status: next, note: `Status changed to ${next}` }, `Moved to ${next}`)
    },
    acceptAI: (p: Petition) => run(p, { department: p.department ?? undefined, urgency: p.urgency, status: p.status === 'Submitted' ? 'Under Review' : undefined, note: 'AI suggestion accepted by officer.' }, 'AI suggestion accepted'),
    acknowledge: (p: Petition) => run(p, { ackEscalation: true, note: 'Escalation acknowledged by supervisor.' }, 'Escalation acknowledged'),
    escalate: (p: Petition) => run(p, { urgency: 'Critical', note: 'Escalated to Critical by officer.' }, 'Escalated to Critical'),
  }
}
