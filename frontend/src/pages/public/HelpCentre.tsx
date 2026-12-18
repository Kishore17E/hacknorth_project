import { ChevronDown, Keyboard, LifeBuoy, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="group rounded-lg border border-line bg-card p-4 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer items-center justify-between gap-4 font-medium">{q}<ChevronDown className="size-4 shrink-0 text-dim transition-transform group-open:rotate-180" /></summary>
      <p className="mt-3 text-sm leading-relaxed text-muted">{a}</p>
    </details>
  )
}

export default function HelpCentre() {
  const { t } = useTranslation()
  const citizen = [1, 2, 3, 4, 5].map((i) => ({ q: t(`landing.q${i}`), a: t(`landing.a${i}`) }))
  const staff = [1, 2, 3].map((i) => ({ q: t(`help.s${i}q`), a: t(`help.s${i}a`) }))
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <p className="eyebrow">{t('nav.help')}</p>
      <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{t('help.title')}</h1>
      <p className="mt-2 text-muted">{t('help.lead')}</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Link to="/submit" className="panel p-4 hover:border-cyan/40"><LifeBuoy className="size-5 text-cyan" /><p className="mt-2 font-medium">{t('nav.report')}</p></Link>
        <Link to="/track" className="panel p-4 hover:border-cyan/40"><ShieldCheck className="size-5 text-cyan" /><p className="mt-2 font-medium">{t('nav.track')}</p></Link>
        <div className="panel p-4"><Keyboard className="size-5 text-cyan" /><p className="mt-2 font-medium">Ctrl / ⌘ + K</p><p className="text-xs text-muted">Search in the command centre</p></div>
      </div>
      <h2 className="mt-12 mb-4 text-xl font-semibold">{t('landing.footerCitizens')}</h2>
      <div className="space-y-3">{citizen.map((f) => <Faq key={f.q} {...f} />)}</div>
      <h2 className="mt-12 mb-4 text-xl font-semibold">{t('help.staffTitle')}</h2>
      <div className="space-y-3">{staff.map((f) => <Faq key={f.q} {...f} />)}</div>
      <div className="mt-12 rounded-[10px] border border-line bg-card p-6">
        <h2 className="font-semibold">{t('landing.a11yTitle')}</h2>
        <p className="mt-2 text-sm text-muted">{t('landing.a11yText')}</p>
        <p className="mt-3 text-sm text-muted">{t('landing.footerContactText')}</p>
      </div>
    </div>
  )
}
