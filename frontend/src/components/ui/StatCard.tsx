import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

export function StatCard({ label, value, icon: Icon, color, hint, onClick, i = 0 }: { label: string; value: number; icon: LucideIcon; color: string; hint?: string; onClick?: () => void; i?: number }) {
  const Comp = onClick ? motion.button : motion.div
  return (
    <Comp onClick={onClick} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
      className={`panel group relative overflow-hidden p-4 text-left ${onClick ? 'cursor-pointer transition-colors hover:border-line-2' : ''}`}>
      <div className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-35" style={{ background: color }} />
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${color}1c`, color }}><Icon className="size-3.5" /></span>
      </div>
      <p className="mt-2 font-display text-[28px] leading-none font-semibold tabular-nums"><AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} /></p>
      {hint && <p className="mt-1.5 text-[11px] text-dim">{hint}</p>}
    </Comp>
  )
}
