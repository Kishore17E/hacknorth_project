import clsx from 'clsx'
import { FlaskConical, Loader2, Wifi, WifiOff } from 'lucide-react'
import type { Connection } from '../../services/healthService'
import { API_BASE_URL } from '../../services/config'
import { Link } from 'react-router-dom'
import { Tooltip } from '../ui/Tooltip'

export function ConnectionPill({ connection }: { connection: Connection }) {
  const map = {
    mock: { icon: FlaskConical, label: 'Demo Data', cls: 'border-gold/35 bg-gold/10 text-gold', tip: 'Synthetic demo data. Click to switch to the live FastAPI backend.' },
    checking: { icon: Loader2, label: 'Connecting…', cls: 'border-line-2 text-muted', tip: `Checking ${API_BASE_URL}` },
    online: { icon: Wifi, label: 'Live API', cls: 'border-ok/30 bg-ok/10 text-ok', tip: `Live backend: ${API_BASE_URL}` },
    offline: { icon: WifiOff, label: 'API unreachable', cls: 'border-crit/35 bg-crit/10 text-crit', tip: `Cannot reach ${API_BASE_URL}` },
  }[connection]
  const Icon = map.icon
  return (
    <Tooltip content={map.tip}>
      <Link to="/admin/settings#connection" className={clsx('inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors hover:brightness-95', map.cls)}>
        <Icon className={clsx('size-3.5', connection === 'checking' && 'animate-spin')} />
        <span className="hidden sm:inline">{map.label}</span>
      </Link>
    </Tooltip>
  )
}
