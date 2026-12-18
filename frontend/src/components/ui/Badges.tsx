import clsx from 'clsx'
import { useTranslation } from 'react-i18next'
import type { Department, Status, Urgency } from '../../types/petition'
import { DEPT_META, STATUS_META, URGENCY_META } from '../../utils/meta'

/** Tags carry state and nothing else: on (the red mark), in (a pale ultramarine), out (a paper step). */
export function UrgencyBadge({ urgency, size = 'sm' }: { urgency: Urgency; size?: 'sm' | 'lg' }) {
  const { t } = useTranslation()
  return <span className={clsx('tag', URGENCY_META[urgency].cls, size === 'lg' && 'px-3 py-1 text-sm')}>{t(`urgency.${urgency}`)}</span>
}

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useTranslation()
  return <span className={clsx('tag', STATUS_META[status].cls)}>{t(`status.${status}`)}</span>
}

export function DepartmentBadge({ department, muted }: { department: Department | null; muted?: boolean }) {
  const { t } = useTranslation()
  if (!department) return <span className="inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap text-dim">{t('dept.unknown')}</span>
  const Icon = DEPT_META[department].icon
  return (
    <span className={clsx('inline-flex items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap', muted ? 'text-muted' : 'text-fg')}>
      <Icon className="size-3.5 shrink-0" aria-hidden />
      {t(`dept.${department}`)}
    </span>
  )
}

export function DemoTag({ label = 'Demo data', className, title }: { label?: string; className?: string; title?: string }) {
  return (
    <span title={title ?? 'Synthetic data for the demo. Not produced by the backend.'}
      className={clsx('inline-flex items-center rounded-full px-2 py-0.5 text-[13px] font-medium whitespace-nowrap text-muted', className)}
      style={{ boxShadow: 'inset 0 0 0 1px var(--cp-line-2)' }}>
      {label}
    </span>
  )
}
