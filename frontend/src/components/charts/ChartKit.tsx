import type { ReactNode } from 'react'

export const AXIS = { stroke: 'var(--cp-dim)', fontSize: 12, tickLine: false, axisLine: false } as const
export const GRID = { stroke: 'var(--cp-line)', vertical: false } as const

interface TipProps {
  active?: boolean
  label?: ReactNode
  payload?: { name?: ReactNode; value?: ReactNode; color?: string; payload?: Record<string, unknown> }[]
}

/** Tooltip shared by all charts: a flat card with a rule edge. */
export function ChartTooltip({ active, label, payload }: TipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-[10px] border border-line-2 bg-card px-3 py-2 text-[13px]">
      {label != null && <p className="mb-1 font-medium text-fg">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full" style={{ background: p.color ?? (p.payload?.fill as string) }} />
          {p.name}: <span className="font-medium text-fg tabular-nums">{p.value}</span>
        </p>
      ))}
    </div>
  )
}
