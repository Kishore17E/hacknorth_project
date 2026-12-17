import { AlertTriangle, Inbox, RotateCw } from 'lucide-react'
import type { ReactNode } from 'react'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />
}

export function ErrorState({ message, onRetry, compact }: { message: string; onRetry?: () => void; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-3 text-center ${compact ? 'px-4 py-6' : 'px-6 py-14'}`}>
      <div className="grid size-10 place-items-center rounded-full bg-crit/10 text-crit"><AlertTriangle className="size-5" /></div>
      <p className="max-w-md text-sm text-muted">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn btn-ghost btn-sm"><RotateCw className="size-3.5" /> Retry</button>}
    </div>
  )
}

export function EmptyState({ title, hint, action, icon }: { title: string; hint?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="grid size-10 place-items-center rounded-full bg-white/5 text-dim">{icon ?? <Inbox className="size-5" />}</div>
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-muted">{hint}</p>}
      {action}
    </div>
  )
}
