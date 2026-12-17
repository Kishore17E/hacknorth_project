import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown, Languages } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { setLanguage } from '../../i18n'
import { langByCode, LANGUAGES } from '../../i18n/languages'

export function LanguageSelector({ compact, align = 'right' }: { compact?: boolean; align?: 'left' | 'right' }) {
  const { i18n, t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = langByCode(i18n.language)
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', on)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', on); document.removeEventListener('keydown', key) }
  }, [])
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`${t('common.language')}: ${current.english}`}
        className="btn btn-ghost btn-sm h-9 gap-1.5 px-2.5">
        <Languages className="size-4" />
        {!compact && <span className="max-w-24 truncate">{current.native}</span>}
        <ChevronDown className="size-3.5 opacity-60" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul role="listbox" aria-label={t('common.language')} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className={clsx('panel-solid absolute z-[1300] mt-2 max-h-[70vh] w-64 overflow-auto p-1.5 shadow-2xl', align === 'right' ? 'right-0' : 'left-0')}>
            {LANGUAGES.map((l) => (
              <li key={l.code}>
                <button role="option" aria-selected={l.code === current.code} onClick={() => { void setLanguage(l.code); setOpen(false) }}
                  className={clsx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-tint/5', l.code === current.code && 'bg-cyan/10')}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium" lang={l.code}>{l.native}</span>
                    <span className="text-[11px] text-dim">{l.english}{l.coverage === 'partial' && ' · partial'}</span>
                  </span>
                  {l.code === current.code && <Check className="size-4 text-cyan" />}
                </button>
              </li>
            ))}
            <li className="border-t border-line px-3 pt-2 pb-1 text-[11px] leading-snug text-dim">Interface translations only. Complaint text is shown as written; translations of complaints come from the backend.</li>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Shown on pages when the active language does not translate every string. */
export function PartialTranslationNotice() {
  const { i18n, t } = useTranslation()
  if (langByCode(i18n.language).coverage === 'full') return null
  return <div className="border-b border-azure/20 bg-azure/[0.07] px-4 py-1.5 text-center text-xs text-azure">{t('common.partialTranslation')}</div>
}
