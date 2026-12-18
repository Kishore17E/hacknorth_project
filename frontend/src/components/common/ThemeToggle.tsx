import { Moon, Sun } from 'lucide-react'
import { useSettings } from '../../context/SettingsContext'

export function ThemeToggle() {
  const { update, resolvedTheme } = useSettings()
  const next = resolvedTheme === 'light' ? 'dark' : 'light'
  const Icon = next === 'dark' ? Moon : Sun
  return <button aria-label={'Switch to ' + next + ' theme'} title={'Switch to ' + next + ' theme'}
    className="theme-toggle" onClick={() => update({theme: next})}><Icon size={18}/></button>
}
