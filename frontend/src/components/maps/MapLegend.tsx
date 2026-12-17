import { URGENCIES } from '../../types/petition'
import { URGENCY_META } from '../../utils/meta'

export function MapLegend() {
  return (
    <div className="panel-solid pointer-events-auto p-3 text-xs shadow-xl shadow-black/40">
      <p className="kicker mb-2">Urgency</p>
      <ul className="space-y-1.5">
        {URGENCIES.map((u) => (
          <li key={u} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: URGENCY_META[u].color, boxShadow: `0 0 8px ${URGENCY_META[u].color}` }} />{u}</li>
        ))}
        <li className="flex items-center gap-2 border-t border-line pt-1.5 text-muted"><span className="grid size-4 place-items-center rounded-full border border-cyan text-[8px]">n</span> Cluster: click to zoom</li>
      </ul>
    </div>
  )
}
