/**
 * DEMO GAZETTEER: approximate centre points for Coimbatore localities, used for the
 * location search and synthetic petitions. Coordinates are approximate and for
 * demonstration only. They are not survey data and do not describe real reports.
 */
export interface DemoLocation {
  name: string
  lat: number
  lng: number
}

export const CITY = { name: 'Coimbatore (demo city)', lat: 11.0138, lng: 76.9662, zoom: 13 }

export const DEMO_LOCATIONS: DemoLocation[] = [
  { name: 'Central Bus Stand, Gandhipuram', lat: 11.0183, lng: 76.9682 },
  { name: 'Gandhipuram', lat: 11.0168, lng: 76.9622 },
  { name: 'RS Puram', lat: 11.0089, lng: 76.9504 },
  { name: 'Town Hall', lat: 10.9945, lng: 76.9614 },
  { name: 'Ukkadam', lat: 10.989, lng: 76.956 },
  { name: 'Peelamedu', lat: 11.027, lng: 77.023 },
  { name: 'Saibaba Colony', lat: 11.0258, lng: 76.9437 },
  { name: 'Singanallur', lat: 10.9989, lng: 77.032 },
  { name: 'Race Course', lat: 11.0005, lng: 76.977 },
  { name: 'Saravanampatti', lat: 11.078, lng: 77.002 },
  { name: 'Kuniyamuthur', lat: 10.96, lng: 76.95 },
  { name: 'Ganapathy', lat: 11.04, lng: 76.98 },
  { name: 'Vadavalli', lat: 11.024, lng: 76.903 },
  { name: 'Podanur', lat: 10.965, lng: 76.98 },
]

export function searchLocations(q: string): DemoLocation[] {
  const s = q.trim().toLowerCase()
  if (!s) return DEMO_LOCATIONS
  return DEMO_LOCATIONS.filter((l) => l.name.toLowerCase().includes(s))
}

export function nearestLocation(lat: number, lng: number): DemoLocation {
  return DEMO_LOCATIONS.reduce((best, l) =>
    (l.lat - lat) ** 2 + (l.lng - lng) ** 2 < (best.lat - lat) ** 2 + (best.lng - lng) ** 2 ? l : best,
  )
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLng = ((bLng - aLng) * Math.PI) / 180
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(x))
}
