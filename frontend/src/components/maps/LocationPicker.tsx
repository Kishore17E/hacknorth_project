import L from 'leaflet'
import { useEffect } from 'react'
import { Marker, useMap, useMapEvents } from 'react-leaflet'
import { BaseMap } from './BaseMap'

const pin = L.divIcon({
  className: 'cp-marker',
  iconSize: [28, 36],
  iconAnchor: [14, 34],
  html: `<svg width="28" height="36" viewBox="0 0 28 36"><path d="M14 35s11-11.4 11-20A11 11 0 0 0 3 15c0 8.6 11 20 11 20z" fill="#53E0D0" stroke="#07111F" stroke-width="2"/><circle cx="14" cy="14.5" r="4.2" fill="#07111F"/></svg>`,
})

function Controller({ lat, lng, onPick }: { lat: number | null; lng: number | null; onPick: (lat: number, lng: number) => void }) {
  const map = useMap()
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) })
  useEffect(() => {
    if (lat != null && lng != null) map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.6 })
  }, [lat, lng, map])
  return lat != null && lng != null ? <Marker position={[lat, lng]} icon={pin} /> : null
}

export function LocationPicker({ lat, lng, onPick }: { lat: number | null; lng: number | null; onPick: (lat: number, lng: number) => void }) {
  return (
    <BaseMap>
      <Controller lat={lat} lng={lng} onPick={onPick} />
    </BaseMap>
  )
}
