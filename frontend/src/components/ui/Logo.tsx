import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

/** The pulse mark: one line rising and falling inside a rounded square, in the theme's accent. */
function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M5 17h5l3-7 4 13 3-8 2 2h5" fill="none" stroke="var(--color-on-accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Logo({ compact, tagline, mark }: { compact?: boolean; tagline?: boolean; mark?: boolean }) {
  if (mark) return <Mark size={24} />
  return (
    <HStack gap={2} vAlign="center">
      <Mark />
      {!compact && (
        <VStack gap={0}>
          <Text type="large" weight="semibold" textWrap="nowrap">CivicPulse AI</Text>
          {tagline && <span className="hidden md:inline"><Text type="supporting" color="secondary" textWrap="nowrap">Team CODENOVA, HackNorth PS 1.3</Text></span>}
        </VStack>
      )}
    </HStack>
  )
}
