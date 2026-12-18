import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import type { ReactNode } from 'react'

/**
 * A titled section of a screen, on an Astryx Card: the title and its note over a divider, then the body.
 * `bodyClass` is kept for callers that size or scroll the body.
 */
export function Panel({ title, subtitle, icon, actions, children, className = '', bodyClass = 'p-5' }: { title?: ReactNode; subtitle?: ReactNode; icon?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={className}>
      <Card padding={0} height="100%">
        <VStack gap={0} height="100%">
          {(title || actions) && (
            <>
              <HStack gap={3} hAlign="between" vAlign="start" paddingInline={5} paddingBlock={4}>
                <VStack gap={0.5}>
                  <HStack gap={2} vAlign="center">{icon}<Text as="h2" type="large" weight="semibold">{title}</Text></HStack>
                  {subtitle && <Text type="supporting" color="secondary">{subtitle}</Text>}
                </VStack>
                {actions && <HStack gap={2} vAlign="center">{actions}</HStack>}
              </HStack>
              <Divider />
            </>
          )}
          <section className={`min-h-0 ${bodyClass}`}>{children}</section>
        </VStack>
      </Card>
    </section>
  )
}
