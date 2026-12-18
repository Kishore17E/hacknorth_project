import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Department, Status, Urgency } from '../../types/petition'
import { DEPT_META, STATUS_META, URGENCY_META } from '../../utils/meta'
import { AXIS, ChartTooltip, GRID } from './ChartKit'

const legendStyle = { fontSize: 13, color: 'var(--cp-dim)' }
const SHORT: Record<string, string> = { Electricity: 'Elec.', Sanitation: 'Sanit.' }
const shortDept = (v: string) => SHORT[v] ?? v

export function DepartmentBars({ data, onSelect, height = 260, grouped }: { data: { department: Department; total: number; open: number; resolved?: number }[]; onSelect?: (d: Department) => void; height?: number; grouped?: boolean }) {
  if (grouped) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barGap={3}>
          <CartesianGrid {...GRID} />
          <XAxis dataKey="department" {...AXIS} interval={0} tickFormatter={shortDept} />
          <YAxis {...AXIS} allowDecimals={false} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
          <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
          <Bar isAnimationActive={false} dataKey="total" name="Total" fill="var(--cp-line-2)" radius={[5, 5, 0, 0]} maxBarSize={22} cursor={onSelect ? 'pointer' : undefined} onClick={(d: unknown) => onSelect?.((d as { department: Department }).department)} />
          <Bar isAnimationActive={false} dataKey="resolved" name="Resolved" fill="var(--cp-ok)" radius={[5, 5, 0, 0]} maxBarSize={22} />
          <Bar isAnimationActive={false} dataKey="open" name="Open" fill="var(--cp-fg)" radius={[5, 5, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    )
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="department" {...AXIS} interval={0} tick={{ fontSize: 11 }} tickFormatter={shortDept} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
        <Bar isAnimationActive={false} dataKey="total" name="Petitions" radius={[6, 6, 0, 0]} maxBarSize={44} cursor={onSelect ? 'pointer' : undefined}
          onClick={(d: unknown) => onSelect?.((d as { department: Department }).department)}>
          {data.map((d) => <Cell key={d.department} fill={DEPT_META[d.department].color} fillOpacity={1} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function UrgencyDonut({ data, onSelect, height = 220 }: { data: { urgency: Urgency; count: number }[]; onSelect?: (u: Urgency) => void; height?: number }) {
  const total = data.reduce((s, d) => s + d.count, 0)
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative shrink-0" style={{ width: height, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="urgency" innerRadius="64%" outerRadius="92%" paddingAngle={2.5} stroke="none" isAnimationActive={false}
              onClick={(d: unknown) => onSelect?.((d as { urgency: Urgency }).urgency)} cursor={onSelect ? 'pointer' : undefined}>
              {data.map((d) => <Cell key={d.urgency} fill={URGENCY_META[d.urgency].color} />)}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div><p className="font-display text-2xl font-semibold tabular-nums">{total}</p><p className="text-[12px] text-dim">petitions</p></div>
        </div>
      </div>
      <ul className="w-full space-y-2.5 text-sm">
        {data.map((d) => (
          <li key={d.urgency}>
            <button onClick={() => onSelect?.(d.urgency)} disabled={!onSelect} className="flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-left enabled:hover:bg-tint/5">
              <span className="size-2.5 rounded-sm" style={{ background: URGENCY_META[d.urgency].color }} />
              <span className="text-muted">{d.urgency}</span>
              <span className="ml-auto font-medium tabular-nums">{d.count}</span>
              <span className="w-10 text-right text-xs text-dim tabular-nums">{total ? Math.round((d.count / total) * 100) : 0}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TrendArea({ data, height = 260 }: { data: { label: string; submitted: number; resolved: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="g-sub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--cp-fg)" stopOpacity={0.12} /><stop offset="1" stopColor="var(--cp-fg)" stopOpacity={0} /></linearGradient>
          <linearGradient id="g-res" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--cp-ok)" stopOpacity={0.16} /><stop offset="1" stopColor="var(--cp-ok)" stopOpacity={0} /></linearGradient>
        </defs>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="label" {...AXIS} minTickGap={24} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} />
        <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
        <Area isAnimationActive={false} type="monotone" dataKey="submitted" name="Submitted" stroke="var(--cp-fg)" strokeWidth={2} fill="url(#g-sub)" />
        <Area isAnimationActive={false} type="monotone" dataKey="resolved" name="Resolved" stroke="var(--cp-ok)" strokeWidth={2} fill="url(#g-res)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

export function StatusBars({ data, onSelect, height = 220 }: { data: { status: Status; count: number }[]; onSelect?: (s: Status) => void; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid {...GRID} horizontal={false} vertical />
        <XAxis type="number" {...AXIS} allowDecimals={false} />
        <YAxis type="category" dataKey="status" {...AXIS} width={92} tick={{ fill: 'var(--cp-dim)', fontSize: 12 }} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
        <Bar isAnimationActive={false} dataKey="count" name="Petitions" radius={[0, 6, 6, 0]} barSize={16} cursor={onSelect ? 'pointer' : undefined} onClick={(d: unknown) => onSelect?.((d as { status: Status }).status)}>
          {data.map((d) => <Cell key={d.status} fill={STATUS_META[d.status].color} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export function WorkloadStacked({ data, height = 260 }: { data: ({ department: Department } & Record<Urgency, number>)[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="department" {...AXIS} interval={0} tickFormatter={shortDept} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(146,164,184,0.06)' }} />
        <Legend wrapperStyle={legendStyle} iconType="circle" iconSize={8} />
        {(['Critical', 'High', 'Medium', 'Low'] as Urgency[]).map((u, i, arr) => (
          <Bar isAnimationActive={false} key={u} dataKey={u} stackId="w" fill={URGENCY_META[u].color} maxBarSize={44} radius={i === arr.length - 1 ? [6, 6, 0, 0] : 0} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}
