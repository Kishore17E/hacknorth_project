/**
 * Analytics service. Uses POST /api/analytics/hotspots when the backend offers it; otherwise
 * (and always in mock mode) computes from the loaded petition list in utils/analytics.ts.
 */
import type { Hotspot, Petition } from '../types/petition'
import { hotspots as computeHotspots } from '../utils/analytics'
import { adaptHotspots } from './adapters/backendAdapter'
import { EndpointUnavailableError, http, IS_MOCK, optional } from './config'

export const analyticsService = {
  async hotspots(petitions: Petition[]): Promise<{ data: Hotspot[]; source: 'backend' | 'computed' }> {
    if (IS_MOCK) return { data: computeHotspots(petitions), source: 'computed' }
    try {
      const data = await optional('/api/analytics/hotspots', async () => adaptHotspots((await http.post('/api/analytics/hotspots', petitions.map(p => p.reference_code))).data))
      return { data, source: 'backend' }
    } catch (e) {
      if (e instanceof EndpointUnavailableError) return { data: computeHotspots(petitions), source: 'computed' }
      throw e
    }
  },
}
