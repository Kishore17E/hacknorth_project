import { useMinuteClock } from '../../hooks/useMinuteClock'
import clsx from 'clsx'
import { ArrowUpRight, Flame, Layers, List, MapPin, Search, SlidersHorizontal, Thermometer, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Circle, Tooltip as LTooltip, useMap } from 'react-leaflet'
import { Link } from 'react-router-dom'
import { Lightbox } from '../../components/evidence/Lightbox'
import { PageHeader } from '../../components/layout/PageHeader'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { HeatLayer } from '../../components/maps/HeatLayer'
import { MapLegend } from '../../components/maps/MapLegend'
import { MapStyleSwitch } from '../../components/maps/MapStyleSwitch'
import { PetitionTable } from '../../components/petitions/PetitionTable'
import { DemoTag, DepartmentBadge, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Segmented } from '../../components/ui/Segmented'
import { ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { CITY, DEMO_LOCATIONS, searchLocations } from '../../data/locations'
import { analyticsService } from '../../services/analyticsService'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, STATUSES, URGENCIES, type Department, type Hotspot, type Petition, type Urgency } from '../../types/petition'
import { isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { fmtDate, timeAgo } from '../../utils/format'
import { DEPT_META, URGENCY_META } from '../../utils/meta'

type Fly = { lat: number; lng: number; zoom: number; n: number }
const WEIGHT: Record<Urgency, number> = { Critical: 1, High: 0.75, Medium: 0.5, Low: 0.3, Unassessed: 0 }

function FlyTo({ target }: { target: Fly | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], target.zoom, { duration: 0.8 })
  }, [target, map])
  return null
}

function PetitionPanel({ p, onClose }: { p: Petition; onClose: () => void }) {
  const [lb, setLb] = useState<number | null>(null)
  const imgs = p.evidence?.filter((e) => e.kind === 'image') ?? []
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div><p className="font-mono text-xs text-cyan">{p.reference_code}</p><p className="mt-0.5 text-[11px] text-dim">{timeAgo(p.created_at)}</p></div>
        <button onClick={onClose} className="text-dim hover:text-fg" aria-label="Close panel"><X className="size-4" /></button>
      </div>
      <div className="flex-1 space-y-4 overflow-auto p-4">
        <div className="flex flex-wrap gap-2"><UrgencyBadge urgency={officialUrgency(p)} /><StatusBadge status={p.status} /></div>
        <p className="leading-snug font-medium" dir="auto">{p.summary}</p>
        <dl className="grid grid-cols-[90px_1fr] gap-y-2 text-sm">
          <dt className="text-dim">Department</dt><dd><DepartmentBadge department={officialDepartment(p)} /></dd>
          {p.category && <><dt className="text-dim">Type</dt><dd>{p.category}</dd></>}
          <dt className="text-dim">Location</dt><dd>{p.location_name}{p.location_is_demo && <span className="block text-[11px] text-med">Approximate demo location</span>}</dd>
          <dt className="text-dim">Submitted</dt><dd>{fmtDate(p.created_at)}</dd>
          {p.assignee && <><dt className="text-dim">Assigned</dt><dd>{p.assignee}</dd></>}
        </dl>
        {imgs.length > 0 && (
          <div>
            <p className="kicker mb-2">Evidence</p>
            <div className="grid grid-cols-3 gap-1.5">
              {imgs.map((e, i) => <button key={e.id} onClick={() => setLb(i)} className="overflow-hidden rounded-lg ring-1 ring-line" aria-label={`Open ${e.file_name}`}><img src={e.thumb_url ?? e.url} alt={e.file_name} className="aspect-square w-full object-cover" loading="lazy" /></button>)}
            </div>
            {imgs.some((e) => e.illustrative) && <p className="mt-1 text-[10px] text-med">Illustrative placeholders, not photographs.</p>}
          </div>
        )}
        <p className="rounded-lg bg-bg-2/60 p-2.5 text-[11px] text-dim">Exact addresses are never shown on the map.</p>
      </div>
      <div className="border-t border-line p-3"><Link to={`/admin/petitions/${p.reference_code}`} className="btn btn-primary btn-sm w-full">Open full petition <ArrowUpRight className="size-3.5" /></Link></div>
      <Lightbox items={imgs} index={lb} onClose={() => setLb(null)} onIndex={setLb} meta={{ ref: p.reference_code, location: p.location_name ?? undefined }} />
    </div>
  )
}

export default function IntelligenceMap() {
  const { petitions, loading, error, reload } = usePetitions()
  const [view, setView] = useState<'map' | 'list'>('map')
  const [depts, setDepts] = useState<Department[]>([])
  const [urgs, setUrgs] = useState<Urgency[]>([])
  const [status, setStatus] = useState<string>('open')
  const [range, setRange] = useState<number>(0)
  const [area, setArea] = useState('')
  const [category, setCategory] = useState('')
  const [layers, setLayers] = useState({ markers: true, heat: false, hotspots: true })
  const [q, setQ] = useState('')
  const [target, setTarget] = useState<Fly | null>(null)
  const [hs, setHs] = useState<{ data: Hotspot[]; source: 'backend' | 'computed' } | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [cluster, setCluster] = useState<Petition[] | null>(null)
  const [showFilters, setShowFilters] = useState(true)

  const now = useMinuteClock()
  const filtered = useMemo(() => {
    return petitions.filter((p) =>
      p.latitude != null &&
      (status === 'all' || (status === 'open' ? isOpen(p) : p.status === status)) &&
      (!depts.length || (officialDepartment(p) && depts.includes(officialDepartment(p)!))) &&
      (!urgs.length || urgs.includes(officialUrgency(p))) &&
      (!range || now - new Date(p.created_at).getTime() <= range * 86_400_000) &&
      (!area || (p.location_name ?? '').startsWith(area)) &&
      (!category || p.category === category))
  }, [petitions, depts, urgs, status, range, area, category, now])
  const categories = useMemo(() => [...new Set(petitions.filter((p) => !depts.length || depts.includes(officialDepartment(p)!)).map((p) => p.category).filter((c): c is string => !!c))].sort(), [petitions, depts])
  const heat = useMemo(() => filtered.map((p) => [p.latitude!, p.longitude!, WEIGHT[officialUrgency(p)]] as [number, number, number]), [filtered])
  const byDept = useMemo(() => DEPARTMENTS.map((d) => ({ d, n: filtered.filter((p) => officialDepartment(p) === d).length })), [filtered])
  const density = useMemo(() => {
    const m = new Map<string, number>()
    filtered.forEach((p) => { if (p.location_name) { const a = p.location_name.split(',')[0]; m.set(a, (m.get(a) ?? 0) + 1) } })
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 6)
  }, [filtered])

  useEffect(() => {
    if (!petitions.length) return
    analyticsService.hotspots(filtered).then(setHs).catch(() => setHs({ data: [], source: 'computed' }))
  }, [filtered, petitions.length])

  const sel = selected ? petitions.find((p) => p.reference_code === selected) ?? null : null
  const locMatches = q.trim() ? searchLocations(q).slice(0, 5) : []
  const fly = (lat: number, lng: number, zoom = 15) => setTarget({ lat, lng, zoom, n: Date.now() })
  const toggle = <T,>(arr: T[], v: T, set: (x: T[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const clearAll = () => { setDepts([]); setUrgs([]); setStatus('open'); setRange(0); setArea(''); setCategory('') }
  const nFilters = depts.length + urgs.length + (status !== 'open' ? 1 : 0) + (range ? 1 : 0) + (area ? 1 : 0) + (category ? 1 : 0)

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div>
      <PageHeader eyebrow="Intelligence Map" title="Interactive City Hotspot Map"
        description={<>Clusters, density and repeat hotspots across the city. {IS_MOCK && <DemoTag label="Synthetic locations" className="ml-1 align-middle" />}</>}
        actions={<><button onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} className="btn btn-ghost btn-sm"><SlidersHorizontal className="size-3.5" /> Filters{nFilters > 0 && ` (${nFilters})`}</button><Segmented label="View" value={view} onChange={setView} options={[{ value: 'map', label: 'Map' }, { value: 'list', label: 'List' }]} /></>} />

      {showFilters && (
        <div className="panel mb-4 space-y-3 p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
              <input value={q} onChange={(e) => setQ(e.target.value)} className="field h-9 py-0 pl-9" placeholder="Search a locality…" aria-label="Search location" />
              {locMatches.length > 0 && (
                <ul className="panel-solid absolute z-[1100] mt-1 w-full p-1 shadow-xl">
                  {locMatches.map((l) => <li key={l.name}><button onClick={() => { fly(l.lat, l.lng); setQ(''); setView('map') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-muted hover:bg-tint/5 hover:text-fg"><MapPin className="size-3.5" />{l.name}</button></li>)}
                </ul>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {DEPARTMENTS.map((d) => {
                const on = depts.includes(d)
                const m = DEPT_META[d]
                return <button key={d} onClick={() => toggle(depts, d, setDepts)} aria-pressed={on} className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs', on ? 'border-transparent text-white' : 'border-line-2 text-muted hover:text-fg')} style={on ? { background: m.color } : undefined}><m.icon className="size-3" />{d}</button>
              })}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 lg:ml-auto">
              {URGENCIES.map((u) => {
                const on = urgs.includes(u)
                return <button key={u} onClick={() => toggle(urgs, u, setUrgs)} aria-pressed={on} className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs', on ? 'border-transparent bg-tint/10 text-fg' : 'border-line-2 text-muted hover:text-fg')}><span className="size-2 rounded-full" style={{ background: URGENCY_META[u].color }} />{u}</button>
              })}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Status" className="field h-8 w-auto py-0 pr-8 text-xs" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="open">Open only</option><option value="all">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select aria-label="Date range" className="field h-8 w-auto py-0 pr-8 text-xs" value={range} onChange={(e) => setRange(Number(e.target.value))}>
              <option value={0}>Any date</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
            </select>
            <select aria-label="Area" className="field h-8 w-auto py-0 pr-8 text-xs" value={area} onChange={(e) => { setArea(e.target.value); const l = DEMO_LOCATIONS.find((x) => x.name.startsWith(e.target.value)); if (l && e.target.value) fly(l.lat, l.lng, 15) }}>
              <option value="">All areas</option>{DEMO_LOCATIONS.map((l) => <option key={l.name} value={l.name.split(',')[0]}>{l.name.split(',')[0]}</option>)}
            </select>
            {categories.length > 0 && (
              <select aria-label="Complaint type" className="field h-8 w-auto py-0 pr-8 text-xs" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All complaint types</option>{categories.map((c) => <option key={c}>{c}</option>)}
              </select>
            )}
            {nFilters > 0 && <button onClick={clearAll} className="btn btn-quiet btn-sm"><X className="size-3.5" /> Clear</button>}
            <span className="ml-auto text-xs text-muted">{filtered.length} petitions match</span>
          </div>
        </div>
      )}

      {view === 'map' ? (
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="panel relative h-[calc(100vh-260px)] min-h-[520px] overflow-hidden">
            {loading && !petitions.length ? <Skeleton className="size-full rounded-none" /> : (
              <BaseMap>
                <FlyTo target={target} />
                {layers.heat && heat.length > 0 && <HeatLayer points={heat} />}
                {layers.hotspots && hs?.data.map((h) => (
                  <Circle key={h.key} center={[h.latitude, h.longitude]} radius={250 + h.count * 90} eventHandlers={{ click: () => { setSelected(null); setCluster(filtered.filter((p) => h.petition_refs.includes(p.reference_code))) } }}
                    pathOptions={{ color: URGENCY_META[h.top_urgency].color, weight: 1.5, fillColor: URGENCY_META[h.top_urgency].color, fillOpacity: 0.1, dashArray: '4 6' }}>
                    <LTooltip direction="top">{h.location_name}: {h.count} {h.department.toLowerCase()} petitions</LTooltip>
                  </Circle>
                ))}
                {layers.markers && <ClusteredMarkers petitions={filtered} selected={selected} popups={false} onSelect={(r) => { setCluster(null); setSelected(r) }} onCluster={(g) => { setSelected(null); setCluster(g) }} />}
              </BaseMap>
            )}
            <div className="pointer-events-none absolute bottom-6 left-3 z-[500]"><MapLegend /></div>
            <div className="absolute top-3 right-3 z-[500] flex flex-col items-end gap-2">
              <div className="panel-solid flex gap-1 p-1 shadow-lg" role="group" aria-label="Map layers">
                {([['markers', 'Markers', MapPin], ['heat', 'Heatmap', Thermometer], ['hotspots', 'Hotspots', Flame]] as const).map(([k, l, Icon]) => (
                  <button key={k} onClick={() => setLayers((s) => ({ ...s, [k]: !s[k] }))} aria-pressed={layers[k]} className={clsx('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs', layers[k] ? 'bg-cyan/15 text-cyan' : 'text-muted hover:text-fg')}><Icon className="size-3.5" />{l}</button>
                ))}
              </div>
              <MapStyleSwitch />
              <button onClick={() => fly(CITY.lat, CITY.lng, CITY.zoom)} className="btn btn-ghost btn-sm bg-card shadow-lg"><Layers className="size-3.5" /> Reset view</button>
            </div>
          </div>

          <aside data-tour="hotspots" className="panel flex h-[calc(100vh-260px)] min-h-[520px] flex-col overflow-hidden">
            {sel ? <PetitionPanel p={sel} onClose={() => setSelected(null)} /> : cluster ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <div><p className="text-sm font-semibold">Cluster details</p><p className="text-[11px] text-dim">{cluster.length} petitions nearby</p></div>
                  <button onClick={() => setCluster(null)} className="text-dim hover:text-fg" aria-label="Close"><X className="size-4" /></button>
                </div>
                <div className="flex flex-wrap gap-1.5 border-b border-line px-4 py-2">
                  {DEPARTMENTS.map((d) => { const n = cluster.filter((p) => officialDepartment(p) === d).length; return n ? <span key={d} className="rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: DEPT_META[d].color }}>{d} {n}</span> : null })}
                </div>
                <ul className="flex-1 divide-y divide-line overflow-auto">
                  {cluster.map((p) => (
                    <li key={p.reference_code}><button onClick={() => setSelected(p.reference_code)} className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-tint/[0.03]">
                      <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: URGENCY_META[officialUrgency(p)].color }} />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm">{p.summary}</span><span className="text-[11px] text-dim">{p.reference_code} · {officialDepartment(p)} · {p.status}</span></span>
                    </button></li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex h-full flex-col overflow-auto">
                <div className="border-b border-line px-4 py-3">
                  <h2 className="flex items-center gap-2 text-sm font-semibold"><Flame className="size-4 text-crit" /> Top Hotspot Zones (Demo Clusters)</h2>
                  <p className="mt-0.5 text-[11px] text-dim">3+ related petitions in one locality · {hs?.source === 'backend' ? 'from backend' : 'computed from loaded petitions'}</p>
                </div>
                <ul className="divide-y divide-line">
                  {hs == null ? <li className="space-y-2 p-4"><Skeleton className="h-14" /><Skeleton className="h-14" /></li> : hs.data.length ? hs.data.slice(0, 8).map((h) => {
                    const m = DEPT_META[h.department]
                    return (
                      <li key={h.key}><button onClick={() => { fly(h.latitude, h.longitude, 16); setCluster(filtered.filter((p) => h.petition_refs.includes(p.reference_code))) }} className="flex w-full items-center gap-2.5 px-4 py-3 text-left hover:bg-tint/[0.03]">
                        <span className="grid size-7 place-items-center rounded-lg" style={{ background: `${m.color}1c`, color: m.color }}><m.icon className="size-3.5" /></span>
                        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{h.location_name}</span><span className="text-xs text-dim">{h.department} · {h.open_count} open</span></span>
                        <span className="rounded-full px-2 py-0.5 text-xs font-semibold text-white" style={{ background: URGENCY_META[h.top_urgency].color }}>{h.count}×</span>
                      </button></li>
                    )
                  }) : <li className="p-6 text-center text-sm text-muted">No hotspots with the current filters.</li>}
                </ul>
                <div className="border-t border-line px-4 py-3">
                  <p className="kicker mb-2">Complaint density by area</p>
                  <ul className="space-y-1.5">
                    {density.map(([a, n]) => (
                      <li key={a} className="flex items-center gap-2 text-xs"><span className="w-28 truncate text-muted">{a}</span><span className="h-1.5 flex-1 rounded-full bg-tint/10"><span className="block h-full rounded-full bg-cyan" style={{ width: `${(n / (density[0]?.[1] || 1)) * 100}%` }} /></span><span className="w-6 text-right tabular-nums">{n}</span></li>
                    ))}
                  </ul>
                </div>
                <div className="border-t border-line px-4 py-3">
                  <p className="kicker mb-2">Department patterns</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {byDept.map(({ d, n }) => <button key={d} onClick={() => setDepts([d])} className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5 text-xs hover:border-cyan/40"><span className="size-2 rounded-full" style={{ background: DEPT_META[d].color }} />{d}<span className="ml-auto text-muted tabular-nums">{n}</span></button>)}
                  </div>
                  <p className="mt-2 text-[11px] text-dim">Pick one department, then turn on Heatmap to see where it concentrates.</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-xs text-muted"><List className="size-3.5" /> {filtered.length} petitions with a location</div>
          <PetitionTable items={filtered.slice(0, 100)} />
          {filtered.length > 100 && <p className="border-t border-line p-3 text-center text-xs text-dim">Showing the first 100. Use Petitions for the full list.</p>}
        </div>
      )}
    </div>
  )
}
