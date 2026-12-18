import clsx from 'clsx'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

export interface TabItem<T extends string> { id: T; label: string; icon?: LucideIcon; count?: number; tone?: string }

/** Underline tab bar: the active tab is ink with a 2px rule beneath; counts sit beside the label. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  const id = useId()
  return (
    <div role="tablist" aria-label={label} className="flex gap-6 overflow-x-auto border-b border-line">
      {tabs.map((t) => {
        const on = t.id === value
        return (
          <button key={t.id} role="tab" aria-selected={on} onClick={() => onChange(t.id)}
            className={clsx('relative inline-flex min-h-10 shrink-0 items-center gap-2 px-1 pb-2.5 pt-2 text-[15px] font-medium transition-colors', on ? 'text-fg' : 'text-muted hover:text-fg')}>
            {on && <motion.span layoutId={`tab-${id}`} className="absolute inset-x-0 -bottom-px h-0.5 bg-fg" transition={{ duration: 0.18 }} />}
            {t.icon && <t.icon className="relative size-4" />}
            <span className="relative">{t.label}</span>
            {t.count != null && <span className={clsx('relative tabular-nums text-[13px]', on ? 'text-fg' : 'text-dim')}>{t.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
