import clsx from 'clsx'
import { Moon, Sun } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

/** Two clear options: Light (ink on white) or Dark (white on near-black). */
export function ThemeToggle() {
  const { update, resolvedTheme } = useSettings()
  const opts = [
    { v: 'light' as const, icon: Sun, label: 'Light theme' },
    { v: 'dark' as const, icon: Moon, label: 'Dark theme' },
  ]
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex items-center rounded-[10px] border border-line p-0.5">
      {opts.map(({ v, icon: Icon, label }) => {
        const on = resolvedTheme === v
        return (
          <button key={v} role="radio" aria-checked={on} aria-label={label} title={label} onClick={() => update({ theme: v })}
            className={clsx('grid size-9 place-items-center rounded-[8px] transition-colors', on ? 'bg-fg text-bg' : 'text-dim hover:text-fg')}>
            <Icon className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
