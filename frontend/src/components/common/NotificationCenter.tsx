import { useMinuteClock } from '../../hooks/useMinuteClock'
import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { AlarmClock, Bell, GitMerge, Siren } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { isOpen, officialUrgency } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { fmtRemaining, slaInfo } from '../../utils/sla'

/** In-app alerts derived from the petitions currently loaded. Nothing here is invented. */
export function useNotifications() {
  const { petitions } = usePetitions()
  const now = useMinuteClock()
  return useMemo(() => {
    const out: { id: string; kind: 'critical' | 'overdue' | 'duplicate'; title: string; body: string; ref: string; at: string }[] = []
    for (const p of petitions) {
      if (!isOpen(p)) continue
      const sla = slaInfo(p, now)
      if (officialUrgency(p) === 'Critical') out.push({ id: `crit-${p.reference_code}`, kind: 'critical', title: 'Critical petition open', body: p.summary, ref: p.reference_code, at: p.created_at })
      if (sla.overdue) out.push({ id: `sla-${p.reference_code}`, kind: 'overdue', title: `Past demo SLA (${fmtRemaining(sla.remainingH)})`, body: p.summary, ref: p.reference_code, at: new Date(sla.due).toISOString() })
      if ((p.duplicate_count ?? 0) >= 2 && now - new Date(p.created_at).getTime() < 72 * 3_600_000)
        out.push({ id: `dup-${p.reference_code}`, kind: 'duplicate', title: `${p.duplicate_count} similar petitions found`, body: p.summary, ref: p.reference_code, at: p.created_at })
    }
    return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 40)
  }, [petitions, now])
}

const ICON = { critical: Siren, overdue: AlarmClock, duplicate: GitMerge }
const TONE = { critical: 'text-crit bg-crit/10', overdue: 'text-high bg-high/10', duplicate: 'text-violet bg-violet/10' }

export function NotificationCenter() {
  const { t } = useTranslation()
  const items = useNotifications()
  const { readNotifications, markRead } = useWorkspace()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const unread = items.filter((n) => !readNotifications.includes(n.id))
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="btn btn-ghost btn-sm relative size-9 p-0" aria-label={`${t('nav.notifications')} (${unread.length})`} aria-expanded={open}>
        <Bell className="size-4" />
        {unread.length > 0 && <span className="absolute -top-1 -right-1 grid min-w-4.5 place-items-center rounded-full bg-crit px-1 text-[10px] font-semibold text-white">{unread.length > 9 ? '9+' : unread.length}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="panel-solid absolute right-0 z-[1300] mt-2 w-[min(380px,calc(100vw-2rem))] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold">{t('notif.title')}</p>
              {unread.length > 0 && <button onClick={() => markRead(items.map((n) => n.id))} className="text-xs text-cyan hover:underline">{t('notif.markAll')}</button>}
            </div>
            <ul className="max-h-[60vh] divide-y divide-line overflow-auto">
              {items.length ? items.map((n) => {
                const Icon = ICON[n.kind]
                const isUnread = !readNotifications.includes(n.id)
                return (
                  <li key={n.id}>
                    <Link to={`/admin/petitions/${n.ref}`} onClick={() => { markRead([n.id]); setOpen(false) }} className={clsx('flex gap-3 px-4 py-3 hover:bg-tint/[0.04]', isUnread && 'bg-cyan/[0.04]')}>
                      <span className={clsx('grid size-8 shrink-0 place-items-center rounded-lg', TONE[n.kind])}><Icon className="size-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-medium">{n.title}{isUnread && <span className="size-1.5 rounded-full bg-cyan" />}</span>
                        <span className="block truncate text-xs text-muted">{n.body}</span>
                        <span className="text-[11px] text-dim">{n.ref} · {timeAgo(n.at)}</span>
                      </span>
                    </Link>
                  </li>
                )
              }) : <li className="p-8 text-center text-sm text-muted">{t('notif.empty')}</li>}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
