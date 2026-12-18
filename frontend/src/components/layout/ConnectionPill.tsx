import clsx from 'clsx'
import { FlaskConical, Loader2, Wifi, WifiOff } from 'lucide-react'
import type { Connection } from '../../services/healthService'
import { API_BASE_URL } from '../../services/config'
import { Link } from 'react-router-dom'
import { Tooltip } from '../ui/Tooltip'

export function ConnectionPill({ connection }: { connection: Connection }) {
  const map = {
    mock: { icon: FlaskConical, label: 'Demo Data', cls: 'bg-bg-2 text-fg', tip: 'Synthetic demo data. Click to switch to the live FastAPI backend.' },
    checking: { icon: Loader2, label: 'Connecting…', cls: 'bg-bg-2 text-muted', tip: `Checking ${API_BASE_URL}` },
    online: { icon: Wifi, label: 'Live API', cls: 'bg-bg-2 text-fg', tip: `Live backend: ${API_BASE_URL}` },
    offline: { icon: WifiOff, label: 'API unreachable', cls: 'bg-[var(--color-error-muted)] text-[var(--color-on-error-muted)]', tip: `Cannot reach ${API_BASE_URL}` },
  }[connection]
  const Icon = map.icon
  return (
    <Tooltip content={map.tip}>
      <Link to="/admin/settings#connection" className={clsx('inline-flex min-h-9 items-center gap-1.5 px-3 text-[13px] font-medium transition-colors hover:opacity-85', map.cls)}>
        <Icon className={clsx('size-3.5', connection === 'checking' && 'animate-spin')} />
        <span className="hidden sm:inline">{map.label}</span>
      </Link>
    </Tooltip>
  )
}
