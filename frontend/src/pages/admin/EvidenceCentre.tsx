import clsx from 'clsx'
import { ImagePlus, Images, Loader2, Lock, MapPin, Search, UploadCloud } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lightbox } from '../../components/evidence/Lightbox'
import { MAX_PHOTO_MB } from '../../components/evidence/EvidenceUploader'
import { PageHeader } from '../../components/layout/PageHeader'
import { DemoTag, StatusBadge } from '../../components/ui/Badges'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { useToast } from '../../context/ToastContext'
import { getErrorMessage, IS_MOCK } from '../../services/config'
import { petitionService } from '../../services/petitionService'
import { DEPARTMENTS, STATUSES, type Evidence, type Petition } from '../../types/petition'
import { isOpen, officialDepartment } from '../../utils/analytics'
import { fmtDate } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

interface Item { e: Evidence; p: Petition }

export default function EvidenceCentre() {
  const { petitions, loading, error, reload, upsert } = usePetitions()
  const toast = useToast()
  const [dept, setDept] = useState('')
  const [status, setStatus] = useState('')
  const [source, setSource] = useState<'all' | 'uploaded' | 'illustrative'>('all')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [target, setTarget] = useState('')
  const [progress, setProgress] = useState<number | null>(null)
  const [failed, setFailed] = useState<File[] | null>(null)
  const file = useRef<HTMLInputElement>(null)

  const all = useMemo<Item[]>(() => petitions.flatMap((p) => (p.evidence ?? []).filter((e) => e.kind === 'image').map((e) => ({ e, p }))).sort((a, b) => b.e.uploaded_at.localeCompare(a.e.uploaded_at)), [petitions])
  const items = all.filter(({ e, p }) =>
    (!dept || officialDepartment(p) === dept) && (!status || p.status === status) &&
    (source === 'all' || (source === 'illustrative' ? e.illustrative : !e.illustrative)) &&
    (!q.trim() || [p.reference_code, p.location_name ?? '', p.summary].some((v) => v.toLowerCase().includes(q.trim().toLowerCase()))))
  const uploadedCount = all.filter((i) => !i.e.illustrative).length
  const openPetitions = useMemo(() => petitions.filter(isOpen).slice(0, 60), [petitions])

  const upload = async (files: File[]) => {
    const p = petitions.find((x) => x.reference_code === target)
    if (!p) { toast('warn', 'Choose a petition first'); return }
    const ok = files.filter((f) => ['image/jpeg', 'image/png', 'image/webp'].includes(f.type) && f.size <= MAX_PHOTO_MB * 1_048_576)
    if (ok.length < files.length) toast('warn', 'Some files were skipped', `Only JPG, PNG or WebP up to ${MAX_PHOTO_MB} MB.`)
    if (!ok.length) return
    setFailed(null)
    setProgress(0)
    try {
      const res = await petitionService.uploadEvidence(p, ok, setProgress)
      upsert({ ...p, evidence: [...(p.evidence ?? []), ...res.evidence] })
      toast(res.persisted ? 'success' : 'warn', res.persisted ? `Attached to ${p.reference_code}` : 'Kept in this browser only', res.persisted ? undefined : 'The backend upload endpoint is not available yet.')
      setSource('all')
    } catch (e) {
      setFailed(ok)
      toast('error', 'Upload failed', getErrorMessage(e))
    } finally {
      setProgress(null)
    }
  }

  if (error && !petitions.length) return <div className="panel"><ErrorState message={error} onRetry={reload} /></div>

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Evidence & investigation" title="Evidence Centre"
        description={<>Photographs attached to petitions, linked to their reference and location. Images are displayed, not analysed. {IS_MOCK && <DemoTag label="Illustrative placeholders" className="ml-1 align-middle" title="Demo evidence is generated artwork, never real photographs." />}</>} />

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="grid grid-cols-3 gap-3">
          {[{ l: 'Evidence items', v: all.length }, { l: 'Petitions with evidence', v: new Set(all.map((i) => i.p.reference_code)).size }, { l: 'Uploaded this session / by citizens', v: uploadedCount }].map((s) => (
            <div key={s.l} className="panel p-4"><p className="font-display text-2xl font-semibold tabular-nums">{s.v}</p><p className="text-xs text-muted">{s.l}</p></div>
          ))}
        </div>
        <div className="panel p-4">
          <p className="flex items-center gap-2 text-sm font-semibold"><UploadCloud className="size-4 text-cyan" /> Attach evidence to a petition</p>
          <div className="mt-3 flex gap-2">
            <select aria-label="Petition" className="field h-9 py-0 text-xs" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Choose an open petition…</option>
              {openPetitions.map((p) => <option key={p.reference_code} value={p.reference_code}>{p.reference_code}, {p.summary.slice(0, 40)}</option>)}
            </select>
            <button onClick={() => file.current?.click()} disabled={!target || progress != null} className="btn btn-primary btn-sm shrink-0">{progress != null ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}Upload</button>
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => { if (e.target.files) void upload([...e.target.files]); e.target.value = '' }} />
          </div>
          {progress != null && <div className="mt-2 h-1.5 rounded-full bg-tint/10" role="progressbar" aria-valuenow={progress}><div className="h-full rounded-full bg-cyan transition-all" style={{ width: `${progress}%` }} /></div>}
          {failed && <p className="mt-2 text-xs text-crit">Upload failed. <button onClick={() => upload(failed)} className="underline">Retry</button></p>}
        </div>
      </div>

      <div className="panel flex flex-col gap-3 p-3 md:flex-row md:items-center">
        <div className="relative flex-1"><Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" /><input value={q} onChange={(e) => setQ(e.target.value)} className="field h-9 py-0 pl-9" placeholder="Search by reference, place or summary…" aria-label="Search evidence" /></div>
        <select aria-label="Department" className="field h-9 py-0 md:w-44" value={dept} onChange={(e) => setDept(e.target.value)}><option value="">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
        <select aria-label="Status" className="field h-9 py-0 md:w-40" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Source" className="field h-9 py-0 md:w-44" value={source} onChange={(e) => setSource(e.target.value as typeof source)}><option value="all">All sources</option><option value="uploaded">Uploaded files</option><option value="illustrative">Illustrative placeholders</option></select>
      </div>

      <p className="flex items-center gap-2 text-xs text-dim"><Lock className="size-3.5" /> Evidence is private to authorised staff. Exact addresses are not shown here.</p>

      {loading && !petitions.length ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[4/3] rounded-[10px]" />)}</div>
      ) : !items.length ? (
        <div className="panel"><EmptyState icon={<Images className="size-5" />} title="No evidence matches these filters" hint={source === 'uploaded' ? 'Upload photos above, or citizens can attach them when reporting.' : undefined} /></div>
      ) : (
        <div className="grid auto-rows-[180px] grid-cols-2 gap-3 md:grid-cols-4 xl:auto-rows-[200px]">
          {items.slice(0, 60).map(({ e, p }, i) => {
            const m = officialDepartment(p) ? DEPT_META[officialDepartment(p)!] : null
            return (
              <button key={e.id} onClick={() => setOpen(i)} className={clsx('group relative overflow-hidden rounded-[10px] text-left ring-1 ring-line focus-visible:ring-2 focus-visible:ring-cyan', i % 9 === 0 && 'md:col-span-2 md:row-span-2')} aria-label={`Open evidence for ${p.reference_code}`}>
                <img src={e.thumb_url ?? e.url} alt={e.file_name} loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <div className="flex items-center gap-1.5 text-[11px]">{m && <span className="size-2 rounded-full" style={{ background: m.color }} />}<span className="font-mono">{p.reference_code}</span>{e.illustrative && <span className="ml-auto rounded bg-yellow-400/20 px-1 text-[9px] text-yellow-300">ILLUSTRATIVE</span>}{e.local_only && <span className="ml-auto rounded bg-sky-500/70 px-1 text-[9px]">LOCAL</span>}</div>
                  <p className={clsx('mt-1 leading-snug font-medium', i % 9 === 0 ? 'text-base' : 'line-clamp-1 text-xs')}>{p.summary}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-white/70"><MapPin className="size-2.5" />{p.location_name?.split(',')[0]}, {fmtDate(e.uploaded_at)}</p>
                </div>
                <span className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100"><StatusBadge status={p.status} /></span>
              </button>
            )
          })}
        </div>
      )}
      {items.length > 60 && <p className="text-center text-xs text-dim">Showing 60 of {items.length}. Narrow the filters to see more.</p>}
      <Lightbox items={items.map((i) => i.e)} index={open} onClose={() => setOpen(null)} onIndex={setOpen}
        meta={{ extra: (e) => { const it = items.find((x) => x.e.id === e.id); return { ref: it?.p.reference_code, location: it?.p.location_name?.split(',')[0] } } }} />
      {open != null && items[open] && (
        <Link to={`/admin/petitions/${items[open].p.reference_code}`} className="fixed right-4 bottom-4 z-[1800] btn btn-primary btn-sm lg:right-[340px]">Open petition {items[open].p.reference_code}</Link>
      )}
    </div>
  )
}
