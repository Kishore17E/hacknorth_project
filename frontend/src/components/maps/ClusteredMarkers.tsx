import L from 'leaflet'
import { ArrowUpRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet'
import { Link } from 'react-router-dom'
import type { Petition, Urgency } from '../../types/petition'
import { officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate } from '../../utils/format'
import { URGENCY_META } from '../../utils/meta'
import { StatusBadge, UrgencyBadge } from '../ui/Badges'

const CELL = 58 // px grid for clustering

// Markers: urgency is weight (ink fill for Critical, an outline for the rest), never a colour.
function dotIcon(u: Urgency, selected: boolean) {
  const size = selected ? 22 : 16
  const fill = u === 'Critical' ? 'var(--color-mark)' : u === 'High' ? 'var(--cp-muted)' : 'var(--cp-card)'
  const edge = u === 'Critical' ? 'var(--color-mark)' : u === 'Low' ? 'var(--cp-dim)' : 'var(--cp-fg)'
  return L.divIcon({
    className: 'cp-marker',
    iconSize: [size, size],
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:50%;background:${fill};border:2px solid ${edge};box-shadow:0 0 0 2px var(--cp-card)"></span>`,
  })
}

function clusterIcon(n: number, u: Urgency) {
  const size = n >= 10 ? 46 : n >= 5 ? 40 : 34
  const crit = u === 'Critical'
  return L.divIcon({
    className: 'cp-marker',
    iconSize: [size, size],
    html: `<span style="display:grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;background:${crit ? 'var(--color-mark)' : 'var(--cp-card)'};border:1.5px solid ${crit ? 'var(--color-mark)' : 'var(--cp-fg)'};color:${crit ? 'var(--color-mark-ink)' : 'var(--cp-fg)'};font:600 13px var(--font-body);font-variant-numeric:tabular-nums">${n}</span>`,
  })
}

export function PetitionPopup({ p }: { p: Petition }) {
  return (
    <div className="w-60 text-fg">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[12px] text-muted">{p.reference_code}</span>
        <UrgencyBadge urgency={officialUrgency(p)} />
      </div>
      <p className="mt-2 text-sm leading-snug font-medium">{p.summary}</p>
      <p className="mt-1 text-xs text-muted">{officialDepartment(p) ?? 'Unclassified'}, {p.location_name}, {fmtDate(p.created_at)}</p>
      <div className="mt-2.5 flex items-center justify-between">
        <StatusBadge status={p.status} />
        <Link to={`/admin/petitions/${p.reference_code}`} className="inline-flex items-center gap-1 text-xs font-medium !text-fg">Open <ArrowUpRight className="size-3" /></Link>
      </div>
    </div>
  )
}

export function ClusteredMarkers({ petitions, selected, onSelect, onCluster, popups = true }: { petitions: Petition[]; selected?: string | null; onSelect?: (ref: string) => void; onCluster?: (ps: Petition[]) => void; popups?: boolean }) {
  const map = useMap()
  const [view, setView] = useState(() => ({ zoom: map.getZoom(), tick: 0 }))
  useMapEvents({ zoomend: () => setView((v) => ({ zoom: map.getZoom(), tick: v.tick + 1 })) })

  const groups = useMemo(() => {
    const cells = new Map<string, Petition[]>()
    for (const p of petitions) {
      if (p.latitude == null || p.longitude == null) continue
      const pt = map.project([p.latitude, p.longitude], view.zoom)
      const k = `${Math.floor(pt.x / CELL)}:${Math.floor(pt.y / CELL)}`
      cells.set(k, [...(cells.get(k) ?? []), p])
    }
    return [...cells.values()]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petitions, view.zoom, map])

  return (
    <>
      {groups.map((g) => {
        if (g.length === 1 || view.zoom >= 17) {
          return g.map((p) => (
            <Marker key={p.reference_code} position={[p.latitude!, p.longitude!]} icon={dotIcon(officialUrgency(p), selected === p.reference_code)} eventHandlers={{ click: () => onSelect?.(p.reference_code) }}>
              {popups && <Popup><PetitionPopup p={p} /></Popup>}
            </Marker>
          ))
        }
        const lat = g.reduce((s, p) => s + p.latitude!, 0) / g.length
        const lng = g.reduce((s, p) => s + p.longitude!, 0) / g.length
        const top = g.map(officialUrgency).sort((a, b) => URGENCY_META[a].rank - URGENCY_META[b].rank)[0]
        return (
          <Marker key={g.map((p) => p.reference_code).join()} position={[lat, lng]} icon={clusterIcon(g.length, top)} title={`${g.length} petitions`}
            eventHandlers={{ click: () => { onCluster?.(g); map.flyToBounds(L.latLngBounds(g.map((p) => [p.latitude!, p.longitude!] as [number, number])).pad(0.4), { duration: 0.6, maxZoom: 17 }) } }} />
        )
      })}
    </>
  )
}
