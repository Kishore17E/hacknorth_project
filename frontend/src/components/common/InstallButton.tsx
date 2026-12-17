import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'

interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/** "Install app" button. Appears only when the browser offers installation (Chrome, Edge, Android). */
export function InstallButton({ className = 'btn btn-ghost btn-sm' }: { className?: string }) {
  const [evt, setEvt] = useState<BIPEvent | null>(null)
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent) }
    const done = () => setEvt(null)
    window.addEventListener('beforeinstallprompt', on)
    window.addEventListener('appinstalled', done)
    return () => { window.removeEventListener('beforeinstallprompt', on); window.removeEventListener('appinstalled', done) }
  }, [])
  if (!evt) return null
  return <button onClick={async () => { await evt.prompt(); await evt.userChoice; setEvt(null) }} className={className}><Download className="size-4" /> Install app</button>
}
