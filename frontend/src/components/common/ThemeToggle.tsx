import clsx from 'clsx'
import { Moon, Sun } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

/** Two clear options: Light (white and red) or Dark (black and red). */
export function ThemeToggle() {
  const { update, resolvedTheme } = useSettings()
  const opts = [
    { v: 'light' as const, icon: Sun, label: 'Light theme' },
    { v: 'dark' as const, icon: Moon, label: 'Dark theme' },
  ]
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex items-center rounded-xl border border-line bg-bg-2 p-0.5">
      {opts.map(({ v, icon: Icon, label }) => {
        const on = resolvedTheme === v
        return (
          <button key={v} role="radio" aria-checked={on} aria-label={label} title={label} onClick={() => update({ theme: v })}
            className={clsx('grid size-8 place-items-center rounded-lg transition', on ? 'bg-cyan text-on-accent shadow-sm' : 'text-dim hover:text-fg')}>
            <Icon className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
