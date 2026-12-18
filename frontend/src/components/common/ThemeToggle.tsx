import { Icon } from '@astryxdesign/core/Icon'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Moon, Sun } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

/** Two clear options, Light or Dark, as an Astryx SegmentedControl. */
export function ThemeToggle() {
  const { update, resolvedTheme } = useSettings()
  return (
    <SegmentedControl size="sm" label="Theme" value={resolvedTheme} onChange={(v) => update({ theme: v as 'light' | 'dark' })}>
      <SegmentedControlItem value="light" label="Light theme" isLabelHidden icon={<Icon icon={Sun} size="sm" />} />
      <SegmentedControlItem value="dark" label="Dark theme" isLabelHidden icon={<Icon icon={Moon} size="sm" />} />
    </SegmentedControl>
  )
}
