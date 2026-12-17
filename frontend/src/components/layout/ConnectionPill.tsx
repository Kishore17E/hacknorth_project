import clsx from 'clsx'
import { FlaskConical, Loader2, Wifi, WifiOff } from 'lucide-react'
import type { Connection } from '../../services/healthService'
import { API_BASE_URL } from '../../services/config'
import { Tooltip } from '../ui/Tooltip'

export function ConnectionPill({ connection }: { connection: Connection }) {
  const map = {
    mock: { icon: FlaskConical, label: 'Demo mode', cls: 'border-med/30 bg-med/10 text-med', tip: 'Synthetic demo data. Set VITE_DATA_MODE=api to use the backend.' },
    checking: { icon: Loader2, label: 'Connecting…', cls: 'border-line-2 text-muted', tip: `Checking ${API_BASE_URL}` },
    online: { icon: Wifi, label: 'API connected', cls: 'border-ok/30 bg-ok/10 text-ok', tip: `Live backend: ${API_BASE_URL}` },
    offline: { icon: WifiOff, label: 'API unreachable', cls: 'border-crit/35 bg-crit/10 text-crit', tip: `Cannot reach ${API_BASE_URL}` },
  }[connection]
  const Icon = map.icon
  return (
    <Tooltip content={map.tip}>
      <span tabIndex={0} className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium', map.cls)}>
        <Icon className={clsx('size-3.5', connection === 'checking' && 'animate-spin')} />
        <span className="hidden sm:inline">{map.label}</span>
      </span>
    </Tooltip>
  )
}
