import { ArrowRight, ArrowUpRight, BrainCircuit, GitMerge, MapPin, Search, Send, UserCheck } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { CityScene } from '../../components/landing/CityScene'
import { TourButton } from '../../components/tour/DemoTour'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { StatusBadge } from '../../components/ui/Badges'
import { usePetitions } from '../../context/PetitionsContext'
import { DEPARTMENTS } from '../../types/petition'
import { isOpen } from '../../utils/analytics'
import { DEPT_META } from '../../utils/meta'
import { timeAgo } from '../../utils/format'

export default function Landing() {
  const { t, i18n } = useTranslation()
  const { allPetitions: petitions, loading } = usePetitions()
  const open = useMemo(() => petitions.filter(isOpen), [petitions])
  const english = i18n.language.startsWith('en')
  return <div className="welcome">
    <section className="city-hero">
      <div className="city-shell city-intro" data-tour="hero">
        <div className="hero-copy">
          <div className="city-label"><span />{t('nav.citizenPortal')}</div>
          <h1 className={english ? 'english-heading' : ''}>
            {english ? 'Your city,' : t('landing.h1a')}
            <em>{english ? 'your voice.' : t('landing.h1b')}</em>
          </h1>
          <p>{english ? 'Report a local issue in your language. CivicPulse helps route it to the right department and keeps you updated.' : t('landing.lead')}</p>
          <div className="hero-links">
            <Link to="/submit" className="btn btn-primary">{t('landing.ctaReport')} <ArrowRight size={18} /></Link>
            <Link to="/track" className="btn btn-ghost"><Search size={17} />{english ? 'Track a report' : t('landing.ctaTrack')}</Link>
          </div>
        </div>
        <CityScene />
      </div>
    </section>
    <section className="city-shell service-shelf">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>{english ? 'What needs attention?' : t('landing.deptTitle')}</h2>
        <TourButton className="btn btn-quiet btn-sm text-cyan" label={t('landing.tour')} />
      </div>
      <div className="service-choices">
        {DEPARTMENTS.map((d,i)=>{
          const Icon=DEPT_META[d].icon
          return <Link key={d} to={'/submit?department='+d}>
            <span className={'service-symbol symbol-'+i}><Icon size={23} strokeWidth={1.8}/></span>
            {t('dept.'+d)}<ArrowUpRight size={15}/>
          </Link>
        })}
      </div>
    </section>
    <section className="city-shell community">
      <div>
        <h2>{t('landing.mapTitle')}</h2>
        <div className="panel relative mt-6 h-80 overflow-hidden">
          <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={open} popups={false}/></BaseMap>
        </div>
      </div>
      <div>
        <h2>{t('landing.recentTitle')}</h2>
        {petitions.slice(0,3).map(p=><article key={p.reference_code} className="border-b border-line py-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs text-muted"><span className="flex items-center gap-1"><MapPin size={14}/>{p.location_name} · {timeAgo(p.created_at)}</span><StatusBadge status={p.status}/></div>
          <p className="line-clamp-2 text-sm font-medium" dir="auto">{p.summary}</p>
        </article>)}
        {!loading && !petitions.length && <p className="my-6 text-muted">No reports yet.</p>}
        <Link to="/transparency" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-cyan">{t('nav.transparency')} <ArrowRight size={16}/></Link>
      </div>
    </section>
    <section className="city-shell journey">
      <h2>{t('landing.stepsTitle')}</h2>
      <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {[Send,BrainCircuit,GitMerge,UserCheck].map((Icon,i)=><li key={i}>
          <Icon className="mb-4 text-cyan" size={22}/>
          <h3 className="font-semibold">{t('landing.s'+(i+1)+'t')}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t('landing.s'+(i+1)+'d')}</p>
        </li>)}
      </ol>
    </section>
  </div>
}
