import clsx from 'clsx'
import type { LucideIcon } from 'lucide-react'

export function StatCard({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: LucideIcon; tone: 'slate' | 'amber' | 'red' | 'green' }) {
  const tones = {
    slate: 'bg-ink-900/5 text-ink-800',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-600',
    green: 'bg-emerald-50 text-emerald-600',
  }
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={clsx('rounded-lg p-2.5', tones[tone])}>
        <Icon className="size-5" />
      </div>
      <div>
        <p className="text-sm text-ink-500">{label}</p>
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
      </div>
    </div>
  )
}
