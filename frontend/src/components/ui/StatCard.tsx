import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

/**
 * A figure and its label under a firm rule. Almanac: the mono figure carries the weight, so no icon tile and no colour.
 * `icon` and `color` stay in the signature so every caller keeps compiling; they are not drawn.
 */
export function StatCard({ label, value, hint, onClick }: { label: string; value: number; icon?: LucideIcon; color?: string; hint?: string; onClick?: () => void; i?: number }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp onClick={onClick} type={onClick ? 'button' : undefined}
      className={`stat group text-left ${onClick ? 'stat-action' : ''}`}>
      <p className="font-display text-[32px] leading-none font-semibold tabular-nums"><AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} /></p>
      <span className="mt-2 block text-[14px] font-medium text-fg">{label}</span>
      {hint && <p className="mt-1 text-[13px] text-dim">{hint}</p>}
    </Comp>
  )
}
