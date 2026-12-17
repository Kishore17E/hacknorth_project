import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Film, ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'

export const MAX_PHOTOS = 5
export const MAX_PHOTO_MB = 8
export const MAX_VIDEO_MB = 25
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/webm']

export interface PendingFile { id: string; file: File; url: string; width?: number; height?: number }

function fmtSize(b: number) {
  return b > 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`
}

/** Drag-and-drop photo picker with previews, validation, remove/replace and an optional video. */
export function EvidenceUploader({ photos, setPhotos, video, setVideo }: { photos: PendingFile[]; setPhotos: (f: PendingFile[]) => void; video: PendingFile | null; setVideo: (f: PendingFile | null) => void }) {
  const { t } = useTranslation()
  const [drag, setDrag] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const replaceInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const replaceId = useRef<string | null>(null)

  const toPending = (f: File) =>
    new Promise<PendingFile>((resolve) => {
      const url = URL.createObjectURL(f)
      const img = new Image()
      img.onload = () => resolve({ id: `${f.name}-${f.size}-${Math.random()}`, file: f, url, width: img.naturalWidth, height: img.naturalHeight })
      img.onerror = () => resolve({ id: `${f.name}-${Math.random()}`, file: f, url })
      img.src = url
    })

  const validate = (list: File[], room: number) => {
    const errs: string[] = []
    const ok: File[] = []
    for (const f of list) {
      if (!PHOTO_TYPES.includes(f.type)) errs.push(t('submit.errFileType', { name: f.name }))
      else if (f.size > MAX_PHOTO_MB * 1_048_576) errs.push(t('submit.errFileSize', { name: f.name, size: MAX_PHOTO_MB }))
      else ok.push(f)
    }
    if (ok.length > room) errs.push(t('submit.errTooMany', { max: MAX_PHOTOS }))
    return { ok: ok.slice(0, Math.max(0, room)), errs }
  }

  const add = async (files: FileList | File[]) => {
    const { ok, errs } = validate([...files], MAX_PHOTOS - photos.length)
    setErrors(errs)
    if (ok.length) setPhotos([...photos, ...(await Promise.all(ok.map(toPending)))])
  }

  const replace = async (files: FileList | null) => {
    const id = replaceId.current
    if (!files?.length || !id) return
    const { ok, errs } = validate([files[0]], 1)
    setErrors(errs)
    if (!ok.length) return
    const next = await toPending(ok[0])
    setPhotos(photos.map((p) => (p.id === id ? next : p)))
  }

  const pickVideo = async (files: FileList | null) => {
    const f = files?.[0]
    if (!f) return
    if (!VIDEO_TYPES.includes(f.type) || f.size > MAX_VIDEO_MB * 1_048_576) { setErrors([t('submit.errVideo', { size: MAX_VIDEO_MB })]); return }
    setErrors([])
    setVideo({ id: f.name, file: f, url: URL.createObjectURL(f) })
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    if (e.dataTransfer.files.length) void add(e.dataTransfer.files)
  }

  return (
    <div className="space-y-4">
      <div onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
        className={clsx('relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors', drag ? 'border-cyan bg-cyan/[0.06]' : 'border-line-2 bg-bg-2/40')}>
        <motion.div animate={drag ? { y: -4, scale: 1.05 } : { y: 0, scale: 1 }} className="grid size-14 place-items-center rounded-2xl bg-cyan/10 text-cyan"><UploadCloud className="size-7" /></motion.div>
        <p className="mt-3 text-sm">{t('submit.dropHere')} <button type="button" onClick={() => input.current?.click()} className="font-medium text-cyan underline-offset-2 hover:underline">{t('submit.browse')}</button></p>
        <p className="mt-1 text-xs text-dim">{t('submit.photosRule', { max: MAX_PHOTOS, size: MAX_PHOTO_MB })}</p>
        <input ref={input} type="file" accept={PHOTO_TYPES.join(',')} multiple hidden onChange={(e) => { if (e.target.files) void add(e.target.files); e.target.value = '' }} aria-label={t('submit.evidenceTitle')} />
        <input ref={replaceInput} type="file" accept={PHOTO_TYPES.join(',')} hidden onChange={(e) => { void replace(e.target.files); e.target.value = '' }} />
      </div>

      {errors.length > 0 && <ul className="space-y-1 rounded-xl border border-crit/30 bg-crit/[0.07] px-4 py-3 text-sm text-crit" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}

      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" aria-label="Selected photos">
          <AnimatePresence>
            {photos.map((p) => (
              <motion.li key={p.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="group relative overflow-hidden rounded-xl border border-line bg-bg-2">
                <img src={p.url} alt={p.file.name} className="aspect-[4/3] w-full object-cover" />
                <div className="px-2 py-1.5 text-[11px]"><p className="truncate">{p.file.name}</p><p className="text-dim">{fmtSize(p.file.size)}{p.width ? ` · ${p.width}×${p.height}` : ''}</p></div>
                <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                  <button type="button" onClick={() => { replaceId.current = p.id; replaceInput.current?.click() }} className="grid size-7 place-items-center rounded-lg bg-black/60 text-white" aria-label={`${t('common.replace')} ${p.file.name}`}><RefreshCw className="size-3.5" /></button>
                  <button type="button" onClick={() => setPhotos(photos.filter((x) => x.id !== p.id))} className="grid size-7 place-items-center rounded-lg bg-black/60 text-white" aria-label={`${t('common.remove')} ${p.file.name}`}><Trash2 className="size-3.5" /></button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
          {photos.length < MAX_PHOTOS && (
            <li><button type="button" onClick={() => input.current?.click()} className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line-2 text-xs text-muted hover:border-cyan/50 hover:text-fg"><ImagePlus className="size-5" />{photos.length}/{MAX_PHOTOS}</button></li>
          )}
        </ul>
      )}

      <div className="rounded-xl border border-line p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Film className="size-4 text-muted" />
          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{t('submit.videoLabel')}</p><p className="text-xs text-dim">{t('submit.videoHint', { size: MAX_VIDEO_MB })}</p></div>
          {video ? (
            <span className="flex items-center gap-2 text-xs"><span className="max-w-40 truncate">{video.file.name}</span><span className="text-dim">{fmtSize(video.file.size)}</span><button type="button" onClick={() => setVideo(null)} className="text-crit" aria-label={t('common.remove')}><Trash2 className="size-3.5" /></button></span>
          ) : <button type="button" onClick={() => videoInput.current?.click()} className="btn btn-ghost btn-sm">{t('submit.browse')}</button>}
          <input ref={videoInput} type="file" accept={VIDEO_TYPES.join(',')} hidden onChange={(e) => { void pickVideo(e.target.files); e.target.value = '' }} />
        </div>
        {video && <video src={video.url} controls className="mt-3 max-h-48 w-full rounded-lg bg-black" />}
      </div>
    </div>
  )
}
