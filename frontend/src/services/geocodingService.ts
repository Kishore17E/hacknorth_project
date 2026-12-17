/**
 * Place search via OpenStreetMap Nominatim (free, public). Used only on explicit user action
 * (button press), not per keystroke, to respect the Nominatim usage policy.
 */
export interface GeoResult { name: string; lat: number; lng: number }

export async function searchNominatim(q: string, lang = 'en'): Promise<GeoResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&accept-language=${encodeURIComponent(lang)}&q=${encodeURIComponent(q)}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Place search failed (${res.status}).`)
  const data = (await res.json()) as { display_name: string; lat: string; lon: string }[]
  return data.map((d) => ({ name: d.display_name, lat: Number(d.lat), lng: Number(d.lon) }))
}
