import { GitMerge, Link2Off, Loader2, Network, Star } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import type { DuplicateMatch, Petition } from '../../types/petition'
import { officialDepartment } from '../../utils/analytics'
import { StatusBadge } from '../ui/Badges'
import { Modal } from '../ui/Modal'

/**
 * Turns confirmed duplicates into one incident: one lead petition, one team, one status.
 * Each citizen keeps their own reference and sees the shared progress.
 */
export function IncidentPanel({ p, matches, onChanged }: { p: Petition; matches: DuplicateMatch[] | null; onChanged: (lead: Petition) => void }) {
  const { allPetitions, upsert, reload } = usePetitions()
  const { settings } = useSettings()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const members = p.incident_id ? allPetitions.filter((x) => x.incident_id === p.incident_id) : []
  const candidates = (matches ?? []).filter((m) => !members.some((x) => x.reference_code === m.reference_code))
  const [pick, setPick] = useState<Set<string>>(new Set())
  const leadRef = p.incident_primary ?? p.reference_code
  const lead = allPetitions.find((x) => x.reference_code === leadRef) ?? p

  const openMerge = () => {
    setPick(new Set(candidates.filter((m) => p.review?.duplicate_decisions?.[m.reference_code] === 'confirmed').map((m) => m.reference_code)))
    setOpen(true)
  }

  const merge = async () => {
    const chosen = [...pick].map((r) => allPetitions.find((x) => x.reference_code === r)).filter(Boolean) as Petition[]
    if (!chosen.length) return
    setBusy(true)
    try {
      const res = await petitionService.mergeIncident(lead, chosen, settings.name)
      res.petitions.forEach(upsert)
      const updatedSelf = res.petitions.find((x) => x.reference_code === p.reference_code)
      if (updatedSelf) onChanged(updatedSelf)
      toast(res.persisted ? 'success' : 'warn', `Merged ${chosen.length} petition(s) into one incident`, res.persisted ? `Led by ${lead.reference_code}. One team, one status.` : 'Kept for this session only (backend has no incidents endpoint yet).')
      setOpen(false)
    } catch (e) {
      toast('error', 'Merge failed', getErrorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const unlink = async (m: Petition) => {
    try {
      const res = await petitionService.unlinkIncident(m, settings.name)
      upsert(res.petition)
      if (m.reference_code === p.reference_code) onChanged(res.petition)
      else if (res.persisted) onChanged(await petitionService.get(p.reference_code))
      if (res.persisted) reload()
      toast(res.persisted ? 'success' : 'warn', `${m.reference_code} removed from the incident`, res.persisted ? undefined : 'Session only.')
    } catch (e) {
      toast('error', 'Could not remove', getErrorMessage(e))
    }
  }

  return (
    <section className="panel overflow-hidden" data-tour="merge">
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3.5">
        <Network className="size-4 text-violet" />
        <h2 className="text-[15px] font-semibold">{p.incident_id ? `Incident ${p.incident_id}` : 'Merge into one incident'}</h2>
        {p.incident_id && <span className="rounded-md bg-violet/15 px-1.5 py-0.5 text-[10px] font-semibold text-violet uppercase">{members.length} petitions</span>}
        {candidates.length > 0 && <button onClick={openMerge} className="btn btn-primary btn-sm ml-auto"><GitMerge className="size-3.5" />{p.incident_id ? 'Add similar petitions' : 'Confirm same incident & merge'}</button>}
      </header>
      {p.incident_id ? (
        <>
          <p className="px-5 pt-4 text-sm text-muted">These petitions describe the same incident. Assigning a team or changing the status of any of them updates every open petition here, so one crew handles it and every citizen sees the same progress.</p>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {members.sort((a) => (a.reference_code === leadRef ? -1 : 1)).map((m) => (
              <li key={m.reference_code} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                {m.reference_code === leadRef ? <Star className="size-4 fill-current text-gold" aria-label="Lead petition" /> : <span className="size-4" />}
                <Link to={`/admin/petitions/${m.reference_code}`} className="font-mono text-xs text-cyan hover:underline">{m.reference_code}</Link>
                <span className="min-w-0 flex-1 truncate">{m.summary}</span>
                <span className="text-xs text-dim">{m.location_name?.split(',')[0]}</span>
                <StatusBadge status={m.status} />
                {m.reference_code !== leadRef && <button onClick={() => unlink(m)} className="btn btn-quiet btn-sm" title="Remove from incident"><Link2Off className="size-3.5" /></button>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="p-5 text-sm text-muted">{matches == null ? 'Looking for similar petitions…' : candidates.length ? `${candidates.length} similar petition(s) found. If they report the same problem, merge them so one team handles everything together. Each citizen keeps their own reference number.` : 'No similar petitions to merge.'}</p>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Merge into one incident" wide>
        <p className="text-sm text-muted">Lead petition: <span className="font-mono text-cyan">{lead.reference_code}</span>. Selected petitions take its team{lead.assignee ? ` (${lead.assignee})` : ''} and status ({lead.status}). Nothing is deleted.</p>
        <ul className="mt-4 max-h-80 space-y-2 overflow-auto">
          {candidates.map((m) => {
            const full = allPetitions.find((x) => x.reference_code === m.reference_code)
            return (
              <li key={m.reference_code}>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 hover:border-cyan/40">
                  <input type="checkbox" className="mt-1 size-4 accent-[var(--cp-accent)]" checked={pick.has(m.reference_code)} onChange={(e) => setPick((s) => { const n = new Set(s); if (e.target.checked) n.add(m.reference_code); else n.delete(m.reference_code); return n })} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono text-cyan">{m.reference_code}</span><span className="rounded bg-violet/15 px-1.5 font-mono text-violet">{Math.round(m.similarity * 100)}% similar</span>{p.review?.duplicate_decisions?.[m.reference_code] === 'confirmed' && <span className="text-ok">confirmed duplicate</span>}{full?.incident_id && <span className="text-med">already in {full.incident_id}</span>}</span>
                    <span className="mt-1 block text-sm">{m.summary}</span>
                    <span className="text-xs text-dim">{m.location_name} · {full ? officialDepartment(full) : m.department} · {m.status}</span>
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setOpen(false)} className="btn btn-ghost">Cancel</button>
          <button onClick={merge} disabled={!pick.size || busy} className="btn btn-primary">{busy ? <Loader2 className="size-4 animate-spin" /> : <GitMerge className="size-4" />} Merge {pick.size || ''} into incident</button>
        </div>
      </Modal>
    </section>
  )
}
