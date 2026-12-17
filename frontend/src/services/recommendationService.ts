/**
 * Recommendations. Per-petition: GET /api/petitions/{id}/recommendations when available.
 * Otherwise (and for the overview page) transparent rules in utils/recommendations.ts.
 */
import type { Petition, Recommendation } from '../types/petition'
import { buildRecommendations, recommendationsFor } from '../utils/recommendations'
import { adaptRecommendations } from './adapters/backendAdapter'
import { EndpointUnavailableError, http, IS_MOCK, optional } from './config'

export const recommendationService = {
  all(petitions: Petition[]): Recommendation[] {
    return buildRecommendations(petitions)
  },
  async forPetition(p: Petition, all: Petition[]): Promise<Recommendation[]> {
    if (IS_MOCK) return recommendationsFor(p, all)
    try {
      const path = `/api/petitions/${encodeURIComponent(String(p.id))}/recommendations`
      const recs = await optional(path, async () => adaptRecommendations((await http.get(path)).data))
      return recs.length ? recs : recommendationsFor(p, all)
    } catch (e) {
      if (e instanceof EndpointUnavailableError) return recommendationsFor(p, all)
      throw e
    }
  },
}
