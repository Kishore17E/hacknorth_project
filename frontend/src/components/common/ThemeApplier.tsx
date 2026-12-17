import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'

/** Applies the theme. "Auto" gives the citizen portal a light look and the command centre a dark one. */
export function ThemeApplier() {
  const { settings, setResolvedTheme } = useSettings()
  const { pathname } = useLocation()
  useEffect(() => {
    const t = settings.theme === 'auto' ? (pathname.startsWith('/admin') ? 'dark' : 'light') : settings.theme
    document.documentElement.dataset.theme = t
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#07111F' : '#F4F6FA')
    setResolvedTheme(t)
  }, [settings.theme, pathname, setResolvedTheme])
  return null
}
