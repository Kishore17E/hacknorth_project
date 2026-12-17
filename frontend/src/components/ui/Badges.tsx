import clsx from 'clsx'
import { FlaskConical } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Department, Status, Urgency } from '../../types/petition'
import { DEPT_META, STATUS_META, URGENCY_META } from '../../utils/meta'

const pill = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset'

export function UrgencyBadge({ urgency, size = 'sm' }: { urgency: Urgency; size?: 'sm' | 'lg' }) {
  const m = URGENCY_META[urgency]
  const { t } = useTranslation()
  return (
    <span className={clsx(pill, m.cls, size === 'lg' && 'px-3 py-1 text-sm')}>
      <span className="relative flex size-1.5">
        {urgency === 'Critical' && <span className="absolute inline-flex size-full animate-ping rounded-full bg-crit opacity-70" />}
        <span className="relative inline-flex size-1.5 rounded-full" style={{ background: m.color }} />
      </span>
      {t(`urgency.${urgency}`)}
    </span>
  )
}

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useTranslation()
  return <span className={clsx(pill, STATUS_META[status].cls)}>{t(`status.${status}`)}</span>
}

export function DepartmentBadge({ department, muted }: { department: Department | null; muted?: boolean }) {
  const { t } = useTranslation()
  if (!department) return <span className={clsx(pill, 'bg-tint/5 text-dim ring-tint/10')}>{t('dept.unknown')}</span>
  const m = DEPT_META[department]
  const Icon = m.icon
  return (
    <span className={clsx(pill, 'gap-1.5 py-1', muted && 'opacity-90')}
      style={{ background: `color-mix(in srgb, ${m.color} 14%, transparent)`, color: `color-mix(in srgb, ${m.color} 78%, var(--cp-fg))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${m.color} 40%, transparent)` }}>
      <Icon className="size-3.5" />
      {t(`dept.${department}`)}
    </span>
  )
}

export function DemoTag({ label = 'Demo data', className, title }: { label?: string; className?: string; title?: string }) {
  return (
    <span title={title ?? 'Synthetic data for the demo. Not produced by the backend.'}
      className={clsx('inline-flex items-center gap-1 rounded-md border border-med/30 bg-med/10 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-med uppercase', className)}>
      <FlaskConical className="size-3" />
      {label}
    </span>
  )
}
