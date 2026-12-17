import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import type { CountItem, Urgency } from '../../types/complaint'
import { URGENCY_META } from '../../utils/meta'

export function UrgencyChart({ data }: { data: CountItem<Urgency>[] }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative size-40 shrink-0">
        <PieChart width={160} height={160}>
            <Pie data={data} dataKey="count" nameKey="key" cx="50%" cy="50%" innerRadius={52} outerRadius={74} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.key} fill={URGENCY_META[d.key].chart} />
              ))}
            </Pie>
            <Tooltip formatter={(v, n) => [v, URGENCY_META[n as Urgency]?.label ?? n]} contentStyle={{ borderRadius: 8, border: '1px solid #e3e8ef', fontSize: 12 }} />
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums">{total}</span>
          <span className="text-[11px] text-ink-500">total</span>
        </div>
      </div>
      <ul className="w-full space-y-2 text-sm">
        {data.map((d) => (
          <li key={d.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: URGENCY_META[d.key].chart }} />
            <span className="text-ink-700">{URGENCY_META[d.key].label}</span>
            <span className="ml-auto font-medium tabular-nums">{d.count}</span>
            <span className="w-10 text-right text-xs text-ink-400 tabular-nums">{total ? Math.round((d.count / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
