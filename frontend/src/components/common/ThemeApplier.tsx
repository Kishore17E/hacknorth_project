import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'

/** Applies the theme. "Auto" uses the black and red theme; light (white and red) is one click away. */
export function ThemeApplier() {
  const { settings, setResolvedTheme } = useSettings()
  const { pathname } = useLocation()
  useEffect(() => {
    const t = settings.theme === 'auto' ? 'dark' : settings.theme
    document.documentElement.dataset.theme = t
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0A0A0A' : '#F6F6F6')
    setResolvedTheme(t)
  }, [settings.theme, pathname, setResolvedTheme])
  return null
}
