import { Moon, Sun, SunMoon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSettings } from '../../context/SettingsContext'
import type { ThemeMode } from '../../types/petition'

const ORDER: ThemeMode[] = ['auto', 'light', 'dark']
const ICON = { auto: SunMoon, light: Sun, dark: Moon }

export function ThemeToggle() {
  const { settings, update } = useSettings()
  const { t } = useTranslation()
  const Icon = ICON[settings.theme]
  const next = ORDER[(ORDER.indexOf(settings.theme) + 1) % ORDER.length]
  return (
    <button onClick={() => update({ theme: next })} className="btn btn-ghost btn-sm size-9 p-0" aria-label={`${t('common.theme')}: ${t(`common.${settings.theme}`)}`} title={`${t('common.theme')}: ${t(`common.${settings.theme}`)}`}>
      <Icon className="size-4" />
    </button>
  )
}
