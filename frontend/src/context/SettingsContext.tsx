import { MotionConfig } from 'framer-motion'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Settings } from '../types/petition'

/** UI preferences only. Stored in localStorage; petitions are never stored there. */
const KEY = 'civicpulse.settings.v2'
export const DEFAULT_SETTINGS: Settings = {
  name: 'Demo Officer',
  role: 'Grievance Cell Officer',
  email: 'officer@demo.civicpulse',
  demoRole: 'admin',
  demoDepartment: null,
  signedIn: false,
  theme: 'auto',
  mapStyle: 'streets',
  reduceMotion: false,
  highContrast: false,
  underlineLinks: false,
  fontScale: 100,
  defaultRange: 30,
  density: 'comfortable',
  myDepartments: [],
  notifyStatus: true,
  notifyCritical: true,
  notifyDuplicates: true,
}

function load(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}

interface Ctx {
  settings: Settings
  update: (patch: Partial<Settings>) => void
  reset: () => void
  /** theme actually applied right now ("auto" resolves per area: citizen portal light, console dark) */
  resolvedTheme: 'light' | 'dark'
  setResolvedTheme: (t: 'light' | 'dark') => void
}
const C = createContext<Ctx | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light')
  useEffect(() => {
    const el = document.documentElement
    el.dataset.contrast = settings.highContrast ? 'high' : 'normal'
    el.dataset.underline = String(settings.underlineLinks)
    el.style.fontSize = `${settings.fontScale}%`
    try {
      localStorage.setItem(KEY, JSON.stringify(settings))
    } catch {
      /* storage unavailable: preferences last for this session */
    }
  }, [settings])
  return (
    <C.Provider value={{ settings, update: (p) => setSettings((s) => ({ ...s, ...p })), reset: () => setSettings(DEFAULT_SETTINGS), resolvedTheme, setResolvedTheme }}>
      <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
    </C.Provider>
  )
}

export function useSettings() {
  const c = useContext(C)
  if (!c) throw new Error('useSettings outside SettingsProvider')
  return c
}
