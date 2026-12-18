import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'

/** Applies the theme. "Auto" uses the light poster theme; the derived dark is one click away. */
export function ThemeApplier() {
  const { settings, setResolvedTheme } = useSettings()
  const { pathname } = useLocation()
  useEffect(() => {
    const t = settings.theme === 'auto' ? 'light' : settings.theme
    document.documentElement.dataset.theme = t
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#1C1A19' : '#F5F3F0')
    setResolvedTheme(t)
  }, [settings.theme, pathname, setResolvedTheme])
  return null
}
