import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'

/** Astryx SegmentedControl for a small set of mutually exclusive views (date range, map/list). */
export function Segmented<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <SegmentedControl size="sm" label={label} value={String(value)} onChange={(v) => { const o = options.find((x) => String(x.value) === v); if (o) onChange(o.value) }}>
      {options.map((o) => <SegmentedControlItem key={String(o.value)} value={String(o.value)} label={o.label} />)}
    </SegmentedControl>
  )
}
