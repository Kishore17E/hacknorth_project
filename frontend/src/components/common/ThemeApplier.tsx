import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'

export function ThemeApplier() {
  const { settings, setResolvedTheme } = useSettings()
  const { pathname } = useLocation()
  useEffect(() => {
    const t = settings.theme === 'auto' ? 'light' : settings.theme
    document.documentElement.dataset.theme = t
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0B2027' : '#F5F9F7')
    setResolvedTheme(t)
  }, [settings.theme, pathname, setResolvedTheme])
  return null
}
