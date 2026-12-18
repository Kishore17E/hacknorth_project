import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

export function StatCard({ label, value, icon: Icon, color, hint, onClick, i = 0 }: { label: string; value: number; icon: LucideIcon; color: string; hint?: string; onClick?: () => void; i?: number }) {
  const Comp = onClick ? motion.button : motion.div
  return (
    <Comp onClick={onClick} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
      className={`panel group relative p-4 text-left ${onClick ? 'cursor-pointer transition-all hover:-translate-y-0.5 hover:border-cyan/40 hover:shadow-md' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-medium text-muted">{label}</span>
        <Icon className="size-[18px] shrink-0" style={{ color }} />
      </div>
      <p className="mt-2 font-display text-[30px] leading-none font-bold tabular-nums"><AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} /></p>
      {hint && <p className="mt-2 text-xs text-dim">{hint}</p>}
    </Comp>
  )
}
