import type { LatLngExpression } from 'leaflet'
import type { ReactNode } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { CITY } from '../../data/locations'

/** Dark basemap: OpenStreetMap data, CARTO "dark matter" style. */
export function BaseMap({ children, center, zoom = CITY.zoom, className = '', scrollWheelZoom = true }: { children?: ReactNode; center?: LatLngExpression; zoom?: number; className?: string; scrollWheelZoom?: boolean }) {
  return (
    <MapContainer center={center ?? [CITY.lat, CITY.lng]} zoom={zoom} scrollWheelZoom={scrollWheelZoom} className={`size-full ${className}`} zoomControl>
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains="abcd"
        maxZoom={19}
      />
      {children}
    </MapContainer>
  )
}
