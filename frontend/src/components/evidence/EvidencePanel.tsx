import { ImagePlus, Images, Loader2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import type { Evidence, Petition } from '../../types/petition'
import { Panel } from '../ui/Panel'
import { Lightbox } from './Lightbox'
import { MAX_PHOTO_MB } from './EvidenceUploader'

/** Evidence gallery on a petition, with staff upload (progress + failure recovery). */
export function EvidencePanel({ p, onAdded }: { p: Petition; onAdded: (ev: Evidence[]) => void }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [failed, setFailed] = useState<File[] | null>(null)
  const items = p.evidence ?? []

  const upload = async (files: File[]) => {
    const ok = files.filter((f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= MAX_PHOTO_MB * 1_048_576)
    if (ok.length < files.length) toast('warn', 'Some files were skipped', `Only JPG, PNG or WebP up to ${MAX_PHOTO_MB} MB.`)
    if (!ok.length) return
    setFailed(null)
    setProgress(0)
    try {
      const res = await petitionService.uploadEvidence(p, ok, setProgress)
      onAdded(res.evidence)
      toast(res.persisted ? 'success' : 'warn', res.persisted ? 'Evidence attached' : 'Kept in this browser only', res.persisted ? `${ok.length} file(s) added.` : 'The backend has no upload endpoint yet (POST /api/petitions/{id}/evidence).')
    } catch (e) {
      setFailed(ok)
      toast('error', 'Upload failed', getErrorMessage(e))
    } finally {
      setProgress(null)
    }
  }

  return (
    <Panel title="Evidence" icon={<Images className="size-4 text-cyan" />} subtitle="Visible to authorised staff only. Images are not analysed automatically."
      actions={<button onClick={() => input.current?.click()} disabled={progress != null} className="btn btn-ghost btn-sm"><ImagePlus className="size-3.5" /> Add</button>}>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { if (e.target.files) void upload([...e.target.files]); e.target.value = '' }} />
      {progress != null && (
        <div className="mb-3" role="status"><div className="flex justify-between text-xs text-muted"><span className="flex items-center gap-1.5"><Loader2 className="size-3 animate-spin" />Uploading…</span><span>{progress}%</span></div><div className="mt-1 h-1.5 rounded-full bg-tint/10"><div className="h-full rounded-full bg-cyan" style={{ width: `${progress}%` }} /></div></div>
      )}
      {failed && <div className="mb-3 flex items-center justify-between rounded-xl border border-crit/30 bg-crit/10 px-3 py-2 text-xs text-crit">Upload failed for {failed.length} file(s).<button onClick={() => upload(failed)} className="font-medium underline">Retry</button></div>}
      {items.length ? (
        <div className="grid grid-cols-3 gap-2">
          {items.map((e, i) => (
            <button key={e.id} onClick={() => setOpen(i)} className="group relative overflow-hidden rounded-xl ring-1 ring-line focus-visible:ring-2 focus-visible:ring-cyan" aria-label={`Open ${e.file_name}`}>
              <img src={e.thumb_url ?? e.url} alt={e.file_name} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform group-hover:scale-105" />
              {e.illustrative && <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[9px] font-medium text-yellow-300">ILLUSTRATIVE</span>}
              {e.local_only && <span className="absolute top-1 left-1 rounded bg-sky-500/80 px-1 text-[9px] text-white">local</span>}
            </button>
          ))}
        </div>
      ) : <p className="py-4 text-center text-sm text-muted">No evidence attached.</p>}
      <Lightbox items={items} index={open} onClose={() => setOpen(null)} onIndex={setOpen} meta={{ ref: p.reference_code, location: p.location_name ?? undefined }} />
    </Panel>
  )
}
