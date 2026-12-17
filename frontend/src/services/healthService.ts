import { http, IS_MOCK } from './config'

export type Connection = 'mock' | 'checking' | 'online' | 'offline'

/** Checks backend reachability: /api/health if present, else /api/petitions. */
export async function checkConnection(): Promise<Connection> {
  if (IS_MOCK) return 'mock'
  try {
    await http.get('/api/health', { timeout: 5000 })
    return 'online'
  } catch {
    try {
      await http.get('/api/petitions', { timeout: 5000, params: { limit: 1 } })
      return 'online'
    } catch {
      return 'offline'
    }
  }
}
