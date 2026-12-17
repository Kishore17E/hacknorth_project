import type { ReactNode } from 'react'

export const AXIS = { stroke: '#5F748C', fontSize: 11, tickLine: false, axisLine: false } as const
export const GRID = { stroke: 'rgba(146,164,184,0.1)', vertical: false } as const

interface TipProps {
  active?: boolean
  label?: ReactNode
  payload?: { name?: ReactNode; value?: ReactNode; color?: string; payload?: Record<string, unknown> }[]
}

/** Dark tooltip shared by all charts. */
export function ChartTooltip({ active, label, payload }: TipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line-2 bg-[#0b1929]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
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
