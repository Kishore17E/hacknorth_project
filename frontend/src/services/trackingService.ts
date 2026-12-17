import type { Petition } from '../types/petition'
import { petitionService } from './petitionService'

/** Citizen tracking: look up a petition by its reference number. */
export const trackingService = {
  byReference: (ref: string): Promise<Petition> => petitionService.get(ref.trim().toUpperCase()),
}
