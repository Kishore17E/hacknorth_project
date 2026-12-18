import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useTranslation } from 'react-i18next'
import type { Department, Status, Urgency } from '../../types/petition'
import { DEPT_META, STATUS_META, URGENCY_META } from '../../utils/meta'

/** Urgency as an Astryx Token: the word and a colour, never colour alone. */
export function UrgencyBadge({ urgency, size = 'sm' }: { urgency: Urgency; size?: 'sm' | 'lg' }) {
  const { t } = useTranslation()
  return <Token label={t(`urgency.${urgency}`)} color={URGENCY_META[urgency].token} size={size === 'lg' ? 'md' : 'sm'} />
}

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useTranslation()
  return <Token label={t(`status.${status}`)} color={STATUS_META[status].token} size="sm" />
}

export function DepartmentBadge({ department, muted }: { department: Department | null; muted?: boolean }) {
  const { t } = useTranslation()
  if (!department) return <Text type="supporting" color="secondary">{t('dept.unknown')}</Text>
  const M = DEPT_META[department]
  return (
    <HStack gap={1} vAlign="center">
      <Icon icon={M.icon} size="xsm" color={muted ? 'secondary' : M.token === 'default' ? 'primary' : M.token} />
      <Text type="label" color={muted ? 'secondary' : 'primary'}>{t(`dept.${department}`)}</Text>
    </HStack>
  )
}

/** Every synthetic number or place carries this label. */
export function DemoTag({ label = 'Demo data', title }: { label?: string; className?: string; title?: string }) {
  return <Token label={label} size="sm" color="yellow" description={title ?? 'Synthetic data for the demo. Not produced by the backend.'} />
}
