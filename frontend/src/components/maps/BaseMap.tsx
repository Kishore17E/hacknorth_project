import type { LatLngExpression } from 'leaflet'
import type { ReactNode } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { useSettings } from '../../context/SettingsContext'
import { CITY } from '../../data/locations'

const TILES = {
  dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  light: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
}

/** OpenStreetMap data with CARTO styles that follow the light/dark theme. */
export function BaseMap({ children, center, zoom = CITY.zoom, className = '', scrollWheelZoom = true }: { children?: ReactNode; center?: LatLngExpression; zoom?: number; className?: string; scrollWheelZoom?: boolean }) {
  const { resolvedTheme } = useSettings()
  return (
    <MapContainer center={center ?? [CITY.lat, CITY.lng]} zoom={zoom} scrollWheelZoom={scrollWheelZoom} className={`size-full ${className}`} zoomControl>
      <TileLayer key={resolvedTheme} url={TILES[resolvedTheme]} subdomains="abcd" maxZoom={19}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>' />
      {children}
    </MapContainer>
  )
}
