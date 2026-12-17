import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { CountItem } from '../../types/complaint'

export function DepartmentChart({ data }: { data: CountItem[] }) {
  const height = Math.max(180, data.length * 38)
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#8593a8' }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="key" width={130} tick={{ fontSize: 12, fill: '#23395a' }} axisLine={false} tickLine={false} />
        <Tooltip cursor={{ fill: '#f5f7fa' }} formatter={(v) => [v, 'Complaints']} contentStyle={{ borderRadius: 8, border: '1px solid #e3e8ef', fontSize: 12 }} />
        <Bar dataKey="count" fill="#0d9488" radius={[0, 4, 4, 0]} barSize={18} />
      </BarChart>
    </ResponsiveContainer>
  )
}
