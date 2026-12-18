import { Dialog } from '@astryxdesign/core/Dialog'
import { HStack } from '@astryxdesign/core/HStack'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Heading } from '@astryxdesign/core/Heading'
import { VStack } from '@astryxdesign/core/VStack'
import type { ReactNode } from 'react'

/** Astryx Dialog with a title row and a close button. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog isOpen={open} onOpenChange={(o) => { if (!o) onClose() }} width={wide ? 680 : 440} padding={5} purpose="form">
      <VStack gap={3}>
        <HStack gap={4} hAlign="between" vAlign="start">
          <Heading level={2}>{title}</Heading>
          <IconButton label="Close" variant="ghost" size="sm" icon={<Icon icon="close" />} onClick={onClose} />
        </HStack>
        {children}
      </VStack>
    </Dialog>
  )
}
