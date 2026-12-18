import clsx from 'clsx'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'

export interface TabItem<T extends string> { id: T; label: string; icon?: LucideIcon; count?: number; tone?: string }

/** Pill tab bar with counts and an animated active indicator. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  const id = useId()
  return (
    <div role="tablist" aria-label={label} className="flex gap-1.5 overflow-x-auto pb-1">
      {tabs.map((t) => {
        const on = t.id === value
        return (
          <button key={t.id} role="tab" aria-selected={on} onClick={() => onChange(t.id)}
            className={clsx('relative inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors', on ? 'border-transparent text-on-accent' : 'border-line bg-card text-muted hover:border-line-2 hover:text-fg')}>
            {on && <motion.span layoutId={`tab-${id}`} className="tab-active absolute inset-0 rounded-lg" transition={{ type: 'spring', damping: 30, stiffness: 400 }} />}
            {t.icon && <t.icon className="relative size-4" style={t.tone && !on ? { color: t.tone } : undefined} />}
            <span className="relative">{t.label}</span>
            {t.count != null && <span className={clsx('relative rounded-full px-1.5 py-0.5 font-mono text-[11px]', on ? 'bg-black/20' : 'bg-tint/[0.08]')}>{t.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
