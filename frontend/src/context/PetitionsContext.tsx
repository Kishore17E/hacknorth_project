import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getErrorMessage } from '../services/config'
import { checkConnection, type Connection } from '../services/healthService'
import { petitionService } from '../services/petitionService'
import type { Petition } from '../types/petition'
import { officialDepartment } from '../utils/analytics'
import { useSettings } from './SettingsContext'

/** One shared, cached copy of the petition list for all admin pages. */
interface Store {
  petitions: Petition[]
  loading: boolean
  error: string | null
  loadedAt: Date | null
  connection: Connection
  reload: () => void
  upsert: (p: Petition) => void
  ensureLoaded: () => void
}

const Ctx = createContext<Store | null>(null)

export function PetitionsProvider({ children }: { children: ReactNode }) {
  const [petitions, setPetitions] = useState<Petition[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadedAt, setLoadedAt] = useState<Date | null>(null)
  const [connection, setConnection] = useState<Connection>('checking')

  const reload = useCallback(() => {
    setLoading(true)
    setError(null)
    checkConnection().then(setConnection)
    petitionService
      .list()
      .then((ps) => {
        setPetitions(ps)
        setLoadedAt(new Date())
      })
      .catch((e) => setError(getErrorMessage(e)))
      .finally(() => setLoading(false))
  }, [])

  const ensureLoaded = useCallback(() => {
    if (!loadedAt && !loading && !error) reload()
  }, [loadedAt, loading, error, reload])

  useEffect(() => {
    checkConnection().then(setConnection)
  }, [])

  const upsert = useCallback((p: Petition) => {
    setPetitions((list) => {
      const i = list.findIndex((x) => x.reference_code === p.reference_code)
      if (i === -1) return [p, ...list]
      const next = list.slice()
      next[i] = p
      return next
    })
  }, [])

  return <Ctx.Provider value={{ petitions, loading, error, loadedAt, connection, reload, upsert, ensureLoaded }}>{children}</Ctx.Provider>
}

/**
 * Petitions for the current view. A department officer (demo role) sees only their
 * department's petitions; `allPetitions` is always the full list.
 */
export function usePetitions() {
  const c = useContext(Ctx)
  if (!c) throw new Error('usePetitions outside PetitionsProvider')
  const { settings } = useSettings()
  useEffect(() => c.ensureLoaded(), [c])
  const dept = settings.signedIn && settings.demoRole === 'officer' ? settings.demoDepartment : null
  const petitions = useMemo(() => (dept ? c.petitions.filter((p) => officialDepartment(p) === dept) : c.petitions), [c.petitions, dept])
  return { ...c, petitions, allPetitions: c.petitions, scopedDepartment: dept }
}
