import { Badge } from '@astryxdesign/core/Badge'
import { Icon } from '@astryxdesign/core/Icon'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import type { LucideIcon } from 'lucide-react'

export interface TabItem<T extends string> { id: T; label: string; icon?: LucideIcon; count?: number; tone?: string }

/** Astryx TabList; a count shows as a Badge after the label. */
export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <section aria-label={label}>
      <TabList role="tablist" value={value} onChange={(v) => onChange(v as T)} hasDivider edge="outsetStart">
        {tabs.map((t) => (
          <Tab key={t.id} value={t.id} label={t.label} icon={t.icon ? <Icon icon={t.icon} size="sm" /> : undefined}
            endContent={t.count != null ? <Badge label={t.count} /> : undefined} />
        ))}
      </TabList>
    </section>
  )
}
