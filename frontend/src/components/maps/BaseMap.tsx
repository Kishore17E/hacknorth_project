import type { LatLngExpression } from 'leaflet'
import type { ReactNode } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { useSettings } from '../../context/SettingsContext'
import { CITY } from '../../data/locations'

const CARTO = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
const TILES = {
  dark: { url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', attr: CARTO, sub: 'abcd' },
  light: { url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', attr: CARTO, sub: 'abcd' },
  streets: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', sub: '' },
}

/** OpenStreetMap data with CARTO styles that follow the light/dark theme. */
export function BaseMap({ children, center, zoom = CITY.zoom, className = '', scrollWheelZoom = true }: { children?: ReactNode; center?: LatLngExpression; zoom?: number; className?: string; scrollWheelZoom?: boolean }) {
  const { resolvedTheme, settings } = useSettings()
  const style = settings.mapStyle === 'auto' ? resolvedTheme : settings.mapStyle
  const tile = TILES[style]
  return (
    <MapContainer center={center ?? [CITY.lat, CITY.lng]} zoom={zoom} scrollWheelZoom={scrollWheelZoom} className={`size-full ${className}`} zoomControl>
      <TileLayer key={style} url={tile.url} {...(tile.sub ? { subdomains: tile.sub } : {})} maxZoom={19} attribution={tile.attr} />
      {children}
    </MapContainer>
  )
}
