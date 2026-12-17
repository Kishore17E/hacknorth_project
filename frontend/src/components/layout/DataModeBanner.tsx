import { FlaskConical, Server } from 'lucide-react'
import { API_BASE_URL, USE_MOCK } from '../../services/api'

export function DataModeBanner() {
  if (USE_MOCK) {
    return (
      <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-6 lg:px-8">
        <FlaskConical className="size-3.5 shrink-0" />
        <span>
          <strong>Sample data mode.</strong> Figures, AI results and similarity scores shown here are hand-written demo data, not backend output.
        </span>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2 border-b border-line bg-white px-4 py-1.5 text-xs text-ink-500 sm:px-6 lg:px-8">
      <Server className="size-3.5 text-brand-600" /> Live backend: <code className="font-mono">{API_BASE_URL}</code>
    </div>
  )
}
