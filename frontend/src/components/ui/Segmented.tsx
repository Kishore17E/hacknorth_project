import clsx from 'clsx'

export function Segmented<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-line bg-bg-2/70 p-0.5">
      {options.map((o) => (
        <button key={String(o.value)} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={clsx('rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors', value === o.value ? 'bg-card-2 text-fg shadow-sm ring-1 ring-line-2' : 'text-muted hover:text-fg')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
