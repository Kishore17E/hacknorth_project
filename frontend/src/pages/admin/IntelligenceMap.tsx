import clsx from 'clsx'
import { Flame, Layers, List, Map as MapIcon, MapPin, Search, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Circle, Tooltip as LTooltip, useMap } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/layout/PageHeader'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { MapLegend } from '../../components/maps/MapLegend'
import { PetitionTable } from '../../components/petitions/PetitionTable'
import { DemoTag } from '../../components/ui/Badges'
import { Segmented } from '../../components/ui/Segmented'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { CITY, searchLocations } from '../../data/locations'
import { analyticsService } from '../../services/analyticsService'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, URGENCIES, type Department, type Hotspot, type Urgency } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { DEPT_META, URGENCY_META } from '../../utils/meta'

function FlyTo({ target }: { target: { lat: number; lng: number; zoom: number; n: number } | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.8 })
  }, [target, map])
  return null
}

export default function IntelligenceMap() {
  const { petitions, loading, error, reload } = usePetitions()
  const [view, setView] = useState<'map' | 'list'>('map')
  const [depts, setDepts] = useState<Department[]>([])
  const [urgs, setUrgs] = useState<Urgency[]>([])
  const [scope, setScope] = useState<'open' | 'all'>('open')
  const [showHotspots, setShowHotspots] = useState(true)
  const [q, setQ] = useState('')
  const [target, setTarget] = useState<{ lat: number; lng: number; zoom: number; n: number } | null>(null)
  const [hs, setHs] = useState<{ data: Hotspot[]; source: 'backend' | 'computed' } | null>(null)

  const filtered = useMemo(
    () => petitions.filter((p) => (scope === 'all' || isOpen(p)) && (!depts.length || (officialDepartment(p) && depts.includes(officialDepartment(p)!))) && (!urgs.length || urgs.includes(officialUrgency(p)))),
    [petitions, depts, urgs, scope],
  )
  useEffect(() => {
    if (!petitions.length) return
    analyticsService.hotspots(filtered).then(setHs).catch(() => setHs({ data: [], source: 'computed' }))
  }, [filtered, petitions.length])

  const locMatches = q.trim() ? searchLocations(q).slice(0, 5) : []
  const fly = (lat: number, lng: number, zoom = 15) => setTarget({ lat, lng, zoom, n: Date.now() })
  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div>
      <PageHeader eyebrow="Geographic intelligence" title="Intelligence Map"
        description={<>Where petitions cluster. Hotspots reveal repeated problems in one area. {IS_MOCK && <DemoTag label="Synthetic locations" className="ml-1 align-middle" />}</>}
        actions={<Segmented label="View" value={view} onChange={setView} options={[{ value: 'map', label: 'Map' }, { value: 'list', label: 'List' }]} />} />

      {/* controls */}
      <div className="panel mb-4 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="field h-9 py-0 pl-9" placeholder="Search a locality…" aria-label="Search location" />
          {locMatches.length > 0 && (
            <ul className="panel-solid absolute z-[1100] mt-1 w-full p-1 shadow-xl">
              {locMatches.map((l) => (
                <li key={l.name}><button onClick={() => { fly(l.lat, l.lng); setQ(''); setView('map') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-white/5 hover:text-fg"><MapPin className="size-3.5" />{l.name}</button></li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {DEPARTMENTS.map((d) => {
            const on = depts.includes(d)
            const m = DEPT_META[d]
            return (
              <button key={d} onClick={() => toggle(depts, d, setDepts)} aria-pressed={on} className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs', on ? 'border-transparent text-[#04121c]' : 'border-line-2 text-muted hover:text-fg')} style={on ? { background: m.color } : undefined}>
                <m.icon className="size-3" />{d}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">
          {URGENCIES.map((u) => {
            const on = urgs.includes(u)
            return (
              <button key={u} onClick={() => toggle(urgs, u, setUrgs)} aria-pressed={on} className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs', on ? 'border-transparent bg-white/10 text-fg' : 'border-line-2 text-muted hover:text-fg')}>
                <span className="size-2 rounded-full" style={{ background: URGENCY_META[u].color }} />{u}
              </button>
            )
          })}
          <Segmented label="Scope" value={scope} onChange={setScope} options={[{ value: 'open', label: 'Open' }, { value: 'all', label: 'All' }]} />
          {(depts.length > 0 || urgs.length > 0) && <button onClick={() => { setDepts([]); setUrgs([]) }} className="btn btn-quiet btn-sm"><X className="size-3.5" /> Clear</button>}
        </div>
      </div>

      {view === 'map' ? (
        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <div className="panel relative h-[calc(100vh-300px)] min-h-[460px] overflow-hidden">
            {loading && !petitions.length ? <Skeleton className="size-full rounded-none" /> : (
              <BaseMap>
                <FlyTo target={target} />
                {showHotspots && hs?.data.map((h) => (
                  <Circle key={h.key} center={[h.latitude, h.longitude]} radius={250 + h.count * 90}
                    pathOptions={{ color: URGENCY_META[h.top_urgency].color, weight: 1, fillColor: URGENCY_META[h.top_urgency].color, fillOpacity: 0.12, dashArray: '4 6' }}>
                    <LTooltip direction="top">{h.location_name}: {h.count} {h.department.toLowerCase()} petitions</LTooltip>
                  </Circle>
                ))}
                <ClusteredMarkers petitions={filtered} />
              </BaseMap>
            )}
            <div className="pointer-events-none absolute bottom-6 left-3 z-[500] flex flex-col gap-2">
              <MapLegend />
            </div>
            <div className="absolute top-3 right-3 z-[500] flex gap-2">
              <button onClick={() => setShowHotspots((s) => !s)} aria-pressed={showHotspots} className={clsx('btn btn-sm shadow-lg', showHotspots ? 'border border-crit/40 bg-[#102238] text-crit' : 'btn-ghost bg-[#102238]')}><Flame className="size-3.5" /> Hotspots</button>
              <button onClick={() => fly(CITY.lat, CITY.lng, CITY.zoom)} className="btn btn-ghost btn-sm bg-[#102238] shadow-lg"><Layers className="size-3.5" /> Reset view</button>
            </div>
            <div className="absolute top-3 left-14 z-[500] rounded-lg bg-[#07111F]/80 px-2.5 py-1 text-xs text-muted backdrop-blur">{filtered.length} petitions shown</div>
          </div>

          <aside className="panel flex max-h-[calc(100vh-300px)] min-h-[460px] flex-col overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><Flame className="size-4 text-crit" /> Repeat-complaint hotspots</h2>
              <p className="mt-0.5 text-[11px] text-dim">3+ related petitions in one locality · {hs?.source === 'backend' ? 'from backend' : 'computed from loaded petitions'}</p>
            </div>
            <ul className="flex-1 divide-y divide-line overflow-auto">
              {hs == null ? <li className="space-y-2 p-4"><Skeleton className="h-14" /><Skeleton className="h-14" /></li> : hs.data.length ? hs.data.map((h) => {
                const m = DEPT_META[h.department]
                return (
                  <li key={h.key} className="p-4">
                    <button onClick={() => fly(h.latitude, h.longitude, 15)} className="w-full text-left">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${m.color}1c`, color: m.color }}><m.icon className="size-3.5" /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{h.location_name}</span>
                          <span className="text-xs text-dim">{h.department} · {h.open_count} open</span>
                        </span>
                        <span className="rounded-full px-2 py-0.5 text-xs font-semibold text-[#04121c]" style={{ background: URGENCY_META[h.top_urgency].color }}>{h.count}×</span>
                      </div>
                    </button>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-9 text-xs whitespace-nowrap">
                      <button onClick={() => fly(h.latitude, h.longitude, 16)} className="text-cyan hover:underline">Show on map</button>
                      <Link to={`/admin/petitions?search=${encodeURIComponent(h.location_name.split(',')[0])}&department=${h.department}`} className="text-muted hover:text-fg">View petitions</Link>
                      <Link to="/admin/recommendations" className="text-muted hover:text-fg">Recommendation</Link>
                    </div>
                  </li>
                )
              }) : <li className="p-6 text-center text-sm text-muted">No hotspots with the current filters.</li>}
            </ul>
          </aside>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-xs text-muted"><List className="size-3.5" /> {filtered.length} petitions with location · <button onClick={() => setView('map')} className="inline-flex items-center gap-1 text-cyan hover:underline"><MapIcon className="size-3" /> Back to map</button></div>
          <PetitionTable items={filtered.slice(0, 100)} />
          {filtered.length > 100 && <p className="border-t border-line p-3 text-center text-xs text-dim">Showing the first 100. Use Petitions for the full list.</p>}
        </div>
      )}
    </div>
  )
}
