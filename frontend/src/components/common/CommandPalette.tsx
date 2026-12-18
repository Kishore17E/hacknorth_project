import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Clock, FileText, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { officialUrgency } from '../../utils/analytics'
import { URGENCY_META } from '../../utils/meta'

const PAGES = [
  { to: '/admin', key: 'nav.dashboard' }, { to: '/admin/emergency', key: 'nav.emergency' }, { to: '/admin/pending', key: 'nav.pending' }, { to: '/admin/history', key: 'nav.history' }, { to: '/admin/petitions', key: 'nav.petitions' }, { to: '/admin/map', key: 'nav.map' },
  { to: '/admin/evidence', key: 'nav.evidence' }, { to: '/admin/analytics', key: 'nav.analytics' }, { to: '/admin/recommendations', key: 'nav.recommendations' },
  { to: '/admin/departments', key: 'nav.departments' }, { to: '/admin/settings', key: 'nav.settings' }, { to: '/submit', key: 'nav.report' }, { to: '/help', key: 'nav.help' },
]

/** Ctrl/⌘+K search across petitions and pages. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { petitions } = usePetitions()
  const { recent } = useWorkspace()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) { setQ(''); setActive(0); setTimeout(() => input.current?.focus(), 30) }
  }, [open])

  const results = useMemo(() => {
    const s = q.trim().toLowerCase()
    const pages = PAGES.filter((p) => !s || t(p.key).toLowerCase().includes(s)).map((p) => ({ type: 'page' as const, id: p.to, label: t(p.key), to: p.to }))
    const pet = s
      ? petitions.filter((p) => [p.reference_code, p.summary, p.location_name ?? '', p.department ?? ''].some((v) => v.toLowerCase().includes(s))).slice(0, 8)
      : recent.map((r) => petitions.find((p) => p.reference_code === r)).filter((p): p is NonNullable<typeof p> => !!p).slice(0, 5)
    return [...pet.map((p) => ({ type: 'petition' as const, id: p.reference_code, label: p.summary, to: `/admin/petitions/${p.reference_code}`, sub: `${p.reference_code} · ${p.location_name ?? ''}`, color: URGENCY_META[officialUrgency(p)].color })), ...pages.slice(0, s ? 5 : 6)]
  }, [q, petitions, recent, t])

  const go = (to: string) => { onClose(); navigate(to) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    if (e.key === 'Enter' && results[active]) go(results[active].to)
    if (e.key === 'Escape') onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[1600] flex items-start justify-center p-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#0d1210]/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div role="dialog" aria-label="Search" initial={{ y: -10, scale: 0.98 }} animate={{ y: 0, scale: 1 }} className="panel-solid relative w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 text-dim" />
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }} onKeyDown={onKey} placeholder={t('nav.searchPlaceholder')} aria-label={t('common.search')}
                className="h-14 flex-1 bg-transparent text-sm outline-none placeholder:text-dim" />
              <kbd className="rounded border border-line-2 px-1.5 py-0.5 font-mono text-[10px] text-dim">Esc</kbd>
            </div>
            <ul className="max-h-[50vh] overflow-auto p-2" role="listbox">
              {!q && recent.length > 0 && <li className="kicker px-3 pt-1 pb-2">Recently viewed</li>}
              {results.map((r, i) => (
                <li key={r.type + r.id}>
                  <button role="option" aria-selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(r.to)}
                    className={clsx('flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm', i === active ? 'bg-cyan/10' : 'hover:bg-tint/5')}>
                    {r.type === 'petition' ? (!q ? <Clock className="size-4 text-dim" /> : <span className="size-2 shrink-0 rounded-full" style={{ background: r.color }} />) : <FileText className="size-4 text-dim" />}
                    <span className="min-w-0 flex-1"><span className="block truncate">{r.label}</span>{'sub' in r && <span className="block truncate text-xs text-dim">{r.sub}</span>}</span>
                    <ArrowRight className="size-3.5 text-dim" />
                  </button>
                </li>
              ))}
              {!results.length && <li className="p-6 text-center text-sm text-muted">No results for “{q}”.</li>}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
