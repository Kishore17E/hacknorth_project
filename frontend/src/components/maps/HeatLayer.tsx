import type L from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

/** Complaint-density heatmap (leaflet.heat, loaded on demand). Points: [lat, lng, weight]. */
export function HeatLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap()
  useEffect(() => {
    let layer: L.Layer | null = null
    let cancelled = false
    import('leaflet.heat').then(({ HeatLayer: Heat }) => {
      if (cancelled) return
      layer = (new Heat(points, { radius: 28, blur: 22, maxZoom: 16, minOpacity: 0.35, gradient: { 0.2: '#3b82f6', 0.45: '#22d3ee', 0.65: '#facc15', 0.85: '#fb923c', 1: '#ef4444' } }) as unknown as L.Layer).addTo(map)
    })
    return () => {
      cancelled = true
      if (layer) map.removeLayer(layer)
    }
  }, [map, points])
  return null
}
