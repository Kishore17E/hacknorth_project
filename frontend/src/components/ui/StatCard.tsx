import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

/** `i` was an entrance-stagger index; kept so existing callers still type-check. */
export function StatCard({ label, value, icon: Icon, color, hint, onClick }: { label: string; value: number; icon: LucideIcon; color: string; hint?: string; onClick?: () => void; i?: number }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick}
      className={`panel group relative p-4 text-left ${onClick ? 'cursor-pointer transition-colors hover:bg-card-2' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-[14px] font-medium text-muted">{label}</span>
        <Icon className="size-[18px] shrink-0" style={{ color }} />
      </div>
      <p className="mt-2 font-display text-[32px] leading-none font-bold tabular-nums"><AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} /></p>
      {hint && <p className="mt-2 text-[13px] text-dim">{hint}</p>}
    </Comp>
  )
}
