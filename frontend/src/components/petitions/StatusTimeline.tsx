import clsx from 'clsx'
import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { STATUSES, type Petition } from '../../types/petition'
import { fmtDateTime } from '../../utils/format'

/** Lifecycle: Submitted → Under Review → Assigned → In Progress → Resolved → Closed. */
export function StatusTimeline({ p, orientation = 'vertical' }: { p: Petition; orientation?: 'vertical' | 'horizontal' }) {
  const { t } = useTranslation()
  const current = STATUSES.indexOf(p.status)
  const eventFor = (s: string) => [...(p.timeline ?? [])].reverse().find((e) => e.status === s)

  if (orientation === 'horizontal') {
    return (
      <ol className="grid grid-cols-6 gap-1">
        {STATUSES.map((s, i) => {
          const done = i <= current
          return (
            <li key={s} className="relative flex flex-col items-center text-center">
              {i > 0 && <span className="absolute top-3.5 right-1/2 h-0.5 w-full bg-line-2"><motion.span initial={{ width: 0 }} animate={{ width: done ? '100%' : 0 }} transition={{ delay: i * 0.15, duration: 0.4 }} className="block h-full bg-cyan" /></span>}
              <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.15 }}
                className={clsx('relative z-10 grid size-7 place-items-center rounded-full border-2 text-[11px]', i < current ? 'border-cyan bg-cyan text-on-accent' : i === current ? 'border-cyan bg-bg text-cyan' : 'border-line-2 bg-bg text-dim')}>
                {i < current || (i === current && (s === 'Resolved' || s === 'Closed')) ? <Check className="size-3.5" /> : i + 1}
                {i === current && s !== 'Resolved' && s !== 'Closed' && <span className="absolute inset-0 animate-pulse-ring rounded-full border border-cyan" />}
              </motion.span>
              <span className={clsx('mt-2 text-[11px] leading-tight font-medium sm:text-xs', done ? 'text-fg' : 'text-dim')}>{t(`status.${s}`)}</span>
              <span className="mt-0.5 hidden text-[10px] text-dim sm:block">{eventFor(s) ? fmtDateTime(eventFor(s)!.at) : ''}</span>
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <ol className="relative">
      {STATUSES.map((s, i) => {
        const ev = eventFor(s)
        const done = i <= current
        return (
          <motion.li key={s} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STATUSES.length - 1 && <span className={clsx('absolute top-7 bottom-0 left-[13px] w-0.5', i < current ? 'bg-cyan/70' : 'bg-line-2')} />}
            <span className={clsx('relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 text-[11px]', i < current || (i === current && (s === 'Resolved' || s === 'Closed')) ? 'border-cyan bg-cyan text-on-accent' : i === current ? 'border-cyan bg-bg text-cyan' : 'border-line-2 bg-bg text-dim')}>
              {i < current || (i === current && (s === 'Resolved' || s === 'Closed')) ? <Check className="size-3.5" /> : i + 1}
              {i === current && s !== 'Resolved' && s !== 'Closed' && <span className="absolute inset-0 animate-pulse-ring rounded-full border border-cyan" />}
            </span>
            <div className="pt-0.5">
              <p className={clsx('text-sm font-medium', done ? 'text-fg' : 'text-dim')}>{t(`status.${s}`)}{i === current && <span className="ml-2 rounded bg-cyan/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan">Current</span>}</p>
              {ev ? <><p className="text-xs text-dim">{fmtDateTime(ev.at)}</p>{ev.note && <p className="mt-1 text-sm text-muted">{ev.note}</p>}</> : <p className="text-xs text-dim">{done ? '' : 'Pending'}</p>}
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}
