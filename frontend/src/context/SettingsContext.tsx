import { MotionConfig } from 'framer-motion'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Settings } from '../types/petition'

/** UI preferences only. Stored in localStorage; petitions are never stored there. */
const KEY = 'civicpulse.settings.v1'
export const DEFAULT_SETTINGS: Settings = {
  name: 'Demo Officer',
  role: 'Grievance Cell Officer',
  email: 'officer@demo.civicpulse',
  theme: 'midnight',
  reduceMotion: false,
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

const Ctx = createContext<{ settings: Settings; update: (patch: Partial<Settings>) => void; reset: () => void } | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    try {
      localStorage.setItem(KEY, JSON.stringify(settings))
    } catch {
      /* storage unavailable: preferences last for this session */
    }
  }, [settings])
  return (
    <Ctx.Provider value={{ settings, update: (p) => setSettings((s) => ({ ...s, ...p })), reset: () => setSettings(DEFAULT_SETTINGS) }}>
      <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>{children}</MotionConfig>
    </Ctx.Provider>
  )
}

export function useSettings() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSettings outside SettingsProvider')
  return c
}
