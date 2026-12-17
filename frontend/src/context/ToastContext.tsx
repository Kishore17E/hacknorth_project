import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'

type Tone = 'success' | 'error' | 'info' | 'warn'
interface Toast { id: number; tone: Tone; title: string; body?: string }

const Ctx = createContext<((tone: Tone, title: string, body?: string) => void) | null>(null)
let n = 0

const ICON = { success: CheckCircle2, error: AlertTriangle, warn: AlertTriangle, info: Info }
const TONE = { success: 'text-ok', error: 'text-crit', warn: 'text-med', info: 'text-azure' }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id))
  const push = useCallback((tone: Tone, title: string, body?: string) => {
    const id = ++n
    setToasts((t) => [...t.slice(-3), { id, tone, title, body }])
    setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4500)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[2000] flex w-[min(380px,calc(100vw-2rem))] flex-col gap-2" aria-live="polite">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon = ICON[t.tone]
            return (
              <motion.div key={t.id} layout initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: 40 }}
                className="panel-solid pointer-events-auto flex items-start gap-3 p-3.5 shadow-2xl shadow-black/50" role="status">
                <Icon className={`mt-0.5 size-4.5 shrink-0 ${TONE[t.tone]}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{t.title}</p>
                  {t.body && <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.body}</p>}
                </div>
                <button onClick={() => dismiss(t.id)} className="text-dim hover:text-fg" aria-label="Dismiss"><X className="size-4" /></button>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useToast outside ToastProvider')
  return c
}
