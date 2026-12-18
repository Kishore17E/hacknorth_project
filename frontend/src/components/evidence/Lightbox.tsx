import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react'
import { useEffect } from 'react'
import type { Evidence } from '../../types/petition'
import { fmtDateTime } from '../../utils/format'

/** Full-screen evidence viewer with keyboard navigation and metadata. */
export function Lightbox({ items, index, onClose, onIndex, meta }: { items: Evidence[]; index: number | null; onClose: () => void; onIndex: (i: number) => void; meta?: { ref?: string; location?: string; extra?: (e: Evidence) => { ref?: string; location?: string } } }) {
  const e = index != null ? items[index] : null
  useEffect(() => {
    if (index == null) return
    const on = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose()
      if (ev.key === 'ArrowRight') onIndex((index + 1) % items.length)
      if (ev.key === 'ArrowLeft') onIndex((index - 1 + items.length) % items.length)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [index, items.length, onClose, onIndex])
  const ctx = e ? { ...meta, ...meta?.extra?.(e) } : null
  return (
    <AnimatePresence>
      {e && (
        <motion.div role="dialog" aria-modal="true" aria-label={e.file_name} className="fixed inset-0 z-[1700] flex flex-col bg-scrim/95 text-on-scrim lg:flex-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="relative flex min-h-0 flex-1 items-center justify-center p-4">
            <motion.img key={e.id} src={e.url} alt={e.file_name} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="max-h-full max-w-full rounded-lg object-contain" />
            {items.length > 1 && (
              <>
                <button onClick={() => onIndex((index! - 1 + items.length) % items.length)} className="absolute left-3 grid size-11 place-items-center rounded-full bg-on-scrim/10 hover:bg-on-scrim/20" aria-label="Previous"><ChevronLeft className="size-5" /></button>
                <button onClick={() => onIndex((index! + 1) % items.length)} className="absolute right-3 grid size-11 place-items-center rounded-full bg-on-scrim/10 hover:bg-on-scrim/20" aria-label="Next"><ChevronRight className="size-5" /></button>
              </>
            )}
          </div>
          <aside className="w-full shrink-0 space-y-4 border-t border-on-scrim/10 bg-scrim p-5 text-sm lg:w-80 lg:border-t-0 lg:border-l">
            <div className="flex items-start justify-between gap-3">
              <p className="font-medium break-all">{e.file_name}</p>
              <button onClick={onClose} className="text-on-scrim/60 hover:text-on-scrim" aria-label="Close"><X className="size-5" /></button>
            </div>
            {e.illustrative && <p className="rounded-lg border border-on-scrim/30 px-3 py-2 text-xs text-on-scrim">Illustrative placeholder generated for the demo dataset. Not a photograph.</p>}
            {e.local_only && <p className="rounded-lg border border-on-scrim/30 px-3 py-2 text-xs text-on-scrim">Stored in this browser only. Not uploaded to a server.</p>}
            <dl className="grid grid-cols-[100px_1fr] gap-y-2 text-xs">
              {ctx?.ref && <><dt className="text-on-scrim/50">Petition</dt><dd className="font-mono">{ctx.ref}</dd></>}
              {ctx?.location && <><dt className="text-on-scrim/50">Location</dt><dd>{ctx.location}</dd></>}
              <dt className="text-on-scrim/50">Uploaded</dt><dd>{fmtDateTime(e.uploaded_at)}</dd>
              {e.width && <><dt className="text-on-scrim/50">Dimensions</dt><dd>{e.width} × {e.height}</dd></>}
              {e.size_bytes ? <><dt className="text-on-scrim/50">Size</dt><dd>{(e.size_bytes / 1024).toFixed(0)} KB</dd></> : null}
              <dt className="text-on-scrim/50">Type</dt><dd className="capitalize">{e.kind}</dd>
            </dl>
            <p className="text-xs text-on-scrim/40">{index! + 1} of {items.length}, ← → to browse, Esc to close</p>
            <a href={e.url} download={e.file_name} className="inline-flex items-center gap-2 rounded-lg bg-on-scrim/10 px-3 py-2 text-xs hover:bg-on-scrim/20"><Download className="size-3.5" /> Download</a>
          </aside>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
