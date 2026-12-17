import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { Modal } from '../components/ui/Modal'

interface Opts { title: string; body?: ReactNode; confirmLabel?: string; danger?: boolean }
const Ctx = createContext<((o: Opts) => Promise<boolean>) | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<Opts | null>(null)
  const resolver = useRef<(v: boolean) => void>(() => {})
  const confirm = useCallback((o: Opts) => {
    setOpts(o)
    return new Promise<boolean>((r) => (resolver.current = r))
  }, [])
  const close = (v: boolean) => {
    resolver.current(v)
    setOpts(null)
  }
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <Modal open={!!opts} onClose={() => close(false)} title={opts?.title ?? ''}>
        {opts?.body && <div className="text-sm leading-relaxed text-muted">{opts.body}</div>}
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => close(false)}>Cancel</button>
          <button autoFocus className={`btn ${opts?.danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => close(true)}>{opts?.confirmLabel ?? 'Confirm'}</button>
        </div>
      </Modal>
    </Ctx.Provider>
  )
}

export function useConfirm() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useConfirm outside ConfirmProvider')
  return c
}
