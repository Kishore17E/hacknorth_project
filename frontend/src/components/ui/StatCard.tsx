import { Card } from '@astryxdesign/core/Card'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { LucideIcon } from 'lucide-react'
import { AnimatedNumber } from './AnimatedNumber'

/** A headline number on an Astryx Card; clickable when it filters a list. */
export function StatCard({ label, value, icon, hint, onClick }: { label: string; value: number; icon?: LucideIcon; color?: string; hint?: string; onClick?: () => void; i?: number }) {
  const body = (
    <VStack gap={1}>
      <HStack gap={2} hAlign="between" vAlign="center">
        <Text type="supporting" color="secondary">{label}</Text>
        {icon && <Icon icon={icon} size="sm" color="secondary" />}
      </HStack>
      <Text type="display-3" hasTabularNumbers><AnimatedNumber value={value} decimals={Number.isInteger(value) ? 0 : 1} /></Text>
      {hint && <Text type="supporting" color="secondary">{hint}</Text>}
    </VStack>
  )
  return onClick
    ? <ClickableCard label={`${label}: ${value}`} onClick={onClick} padding={4}>{body}</ClickableCard>
    : <Card padding={4}>{body}</Card>
}
