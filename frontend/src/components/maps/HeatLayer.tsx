import type L from 'leaflet'
import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

/** Ink ramp for density: the theme's own rule, grey and ink, read from the live tokens. */
function inkRamp() {
  const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
  return { 0.25: v('--color-rule'), 0.6: v('--color-muted'), 1: v('--color-ink') }
}

/** Complaint-density heatmap (leaflet.heat, loaded on demand). Points: [lat, lng, weight]. */
export function HeatLayer({ points }: { points: [number, number, number][] }) {
  const map = useMap()
  useEffect(() => {
    let layer: L.Layer | null = null
    let cancelled = false
    import('leaflet.heat').then(({ HeatLayer: Heat }) => {
      if (cancelled) return
      layer = (new Heat(points, { radius: 28, blur: 22, maxZoom: 16, minOpacity: 0.35, gradient: inkRamp() }) as unknown as L.Layer).addTo(map)
    })
    return () => {
      cancelled = true
      if (layer) map.removeLayer(layer)
    }
  }, [map, points])
  return null
}
