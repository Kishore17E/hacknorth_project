import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, BarChart3, Building2, Printer, ShieldAlert, ChevronDown, FileText, FlaskConical, Home, Hourglass, Images, LayoutDashboard, Lightbulb, LogOut, Map, Search, Settings, Siren } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'
import { isOpen, officialUrgency } from '../../utils/analytics'
import { escalationOf } from '../../utils/sla'
import { CommandPalette } from '../common/CommandPalette'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { NotificationCenter } from '../common/NotificationCenter'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { Logo } from '../ui/Logo'
import { TourButton } from '../tour/DemoTour'
import { ConnectionPill } from './ConnectionPill'

type Badge = 'emergency' | 'pending' | 'total' | 'history' | 'escalations'
const TABS: { to: string; key: string; icon: typeof FileText; end?: boolean; badge?: Badge }[] = [
  { to: '/admin', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/emergency', key: 'nav.emergency', icon: Siren, badge: 'emergency' },
  { to: '/admin/pending', key: 'nav.pending', icon: Hourglass, badge: 'pending' },
  { to: '/admin/escalations', key: 'nav.escalations', icon: ShieldAlert, badge: 'escalations' },
  { to: '/admin/petitions', key: 'nav.petitions', icon: FileText, badge: 'total' },
  { to: '/admin/history', key: 'nav.history', icon: Archive, badge: 'history' },
  { to: '/admin/map', key: 'nav.map', icon: Map },
  { to: '/admin/recommendations', key: 'nav.insights', icon: Lightbulb },
  { to: '/admin/analytics', key: 'nav.analytics', icon: BarChart3 },
  { to: '/admin/departments', key: 'nav.departments', icon: Building2 },
  { to: '/admin/evidence', key: 'nav.evidence', icon: Images },
  { to: '/admin/brief', key: 'nav.brief', icon: Printer },
  { to: '/admin/settings', key: 'nav.settings', icon: Settings },
]

function TabBar() {
  const { t } = useTranslation()
  const { petitions } = usePetitions()
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const navRef = useRef<HTMLElement>(null)
  const counts: Record<Badge, number> = {
    emergency: petitions.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical').length,
    pending: petitions.filter((p) => p.status === 'Submitted' || p.status === 'Under Review').length,
    total: petitions.length,
    history: petitions.filter((p) => !isOpen(p)).length,
    escalations: petitions.filter((p) => { const e = escalationOf(p); return e && !e.acknowledged }).length,
  }
  useEffect(() => {
    navRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname])
  return (
    <div className="border-t border-line bg-bg-2/85">
      <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-4 px-4 sm:px-6">
        <nav ref={navRef} className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 py-1.5 [scrollbar-width:none]" aria-label="Government command workspace">
          {TABS.map(({ to, key, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => clsx('inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold whitespace-nowrap transition', isActive ? 'bg-cyan text-on-accent shadow-sm' : 'text-muted hover:bg-card hover:text-fg')}>
              {({ isActive }) => (
                <>
                  <Icon className="size-3.5 shrink-0" />
                  <span>{t(key)}</span>
                  {badge && counts[badge] > 0 && (badge !== 'emergency' || settings.notifyCritical) && (
                    <span className={clsx('rounded-md px-1.5 py-0.5 font-mono text-[10px]', badge === 'emergency' || badge === 'escalations' ? (isActive ? 'bg-white/25' : `${badge === 'emergency' ? 'animate-pulse ' : ''}bg-crit text-white`) : isActive ? 'bg-black/20' : 'bg-tint/[0.08]')}>{counts[badge]}</span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <TourButton iconOnly className="btn btn-ghost btn-sm hidden shrink-0 md:inline-flex" />
      </div>
    </div>
  )
}

function OfficerBanner() {
  const { settings, update } = useSettings()
  if (settings.demoRole !== 'officer' || !settings.demoDepartment) return null
  const M = DEPT_META[settings.demoDepartment]
  return (
    <div className="border-t border-line px-4 py-1.5 text-xs sm:px-6" style={{ background: `color-mix(in srgb, ${M.color} 12%, transparent)` }}>
      <div className="mx-auto flex max-w-[1480px] items-center gap-2">
        <M.icon className="size-3.5 shrink-0" style={{ color: M.color }} />
        <span className="truncate"><span className="font-semibold">{settings.demoDepartment} department officer view</span> · every page shows {settings.demoDepartment} petitions only</span>
        <button onClick={() => update({ demoRole: 'admin', demoDepartment: null })} className="ml-auto shrink-0 font-semibold text-cyan hover:underline">Switch to administrator</button>
      </div>
    </div>
  )
}

function PortalSwitch() {
  const { t } = useTranslation()
  return (
    <div className="hidden shrink-0 items-center rounded-xl border border-line bg-bg-2 p-1 text-xs font-medium lg:inline-flex">
      <Link to="/" className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-dim transition hover:text-fg"><Home className="size-3.5" />{t('nav.citizenPortal')}</Link>
      <span className="rounded-lg bg-cyan px-2.5 py-1 font-semibold text-on-accent shadow-sm">Gov Command</span>
    </div>
  )
}

function ProfileMenu() {
  const { settings, update } = useSettings()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])
  const initials = settings.name.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()
  const roleLabel = settings.demoRole === 'admin' ? 'Administrator' : `${settings.demoDepartment ?? ''} officer`
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-xl border border-line bg-bg-2 px-2 py-1 transition hover:border-cyan/40">
        <span className="grid size-7 place-items-center rounded-full bg-cyan text-xs font-semibold text-on-accent">{initials}</span>
        <span className="hidden text-left leading-tight xl:block">
          <span className="block text-sm font-medium">{settings.name}</span>
          <span className="block text-[11px] text-dim">{roleLabel} · demo</span>
        </span>
        <ChevronDown className="hidden size-4 text-dim xl:block" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="panel-solid absolute right-0 z-50 mt-2 w-60 p-1.5 shadow-2xl">
            <div className="border-b border-line px-3 py-2 text-xs"><p className="font-medium text-fg">{settings.name}</p><p className="text-muted">{settings.email}</p><p className="mt-1 text-[11px] text-med">Demo sign-in (no real authentication)</p></div>
            <div className="border-b border-line px-3 py-2">
              <label htmlFor="viewas" className="text-[11px] font-semibold tracking-wide text-dim uppercase">View as (demo)</label>
              <select id="viewas" className="field mt-1 h-8 py-0 text-xs" value={settings.demoRole === 'officer' ? settings.demoDepartment ?? 'Water' : 'admin'}
                onChange={(e) => { const v = e.target.value; update(v === 'admin' ? { demoRole: 'admin', demoDepartment: null } : { demoRole: 'officer', demoDepartment: v as Department }); setOpen(false) }}>
                <option value="admin">Administrator (all departments)</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d} department officer</option>)}
              </select>
            </div>
            <button role="menuitem" onClick={() => { setOpen(false); navigate('/admin/settings') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-tint/5 hover:text-fg"><Settings className="size-4" /> Profile & settings</button>
            <button role="menuitem" onClick={() => { setOpen(false); update({ signedIn: false }); navigate('/') }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-tint/5 hover:text-fg"><LogOut className="size-4" /> Sign out</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function AdminLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { connection } = usePetitions()
  const { settings } = useSettings()
  const [palette, setPalette] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  if (!settings.signedIn) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <header className="sticky top-0 z-[1000] border-b border-line bg-card">
        <OfflineBanner />
        {IS_MOCK && (
          <div className="border-b border-line bg-bg-2 px-4 py-1 text-[11px] text-dim sm:px-6">
            <div className="mx-auto flex max-w-[1480px] items-center gap-2">
              <FlaskConical className="size-3.5 shrink-0 text-gold" />
              <span className="truncate"><span className="font-semibold text-gold">DEMO MODE</span> · Synthetic dataset and illustrative evidence · Not connected to municipal servers</span>
              <Link to="/admin/settings#connection" className="ml-auto shrink-0 font-semibold text-cyan hover:underline">Switch to Live API mode</Link>
            </div>
          </div>
        )}
        <div className="mx-auto flex h-16 max-w-[1480px] items-center gap-3 px-4 sm:px-6">
          <Link to="/" className="shrink-0" aria-label={t('common.appName')}><span className="sm:hidden"><Logo compact /></span><span className="hidden sm:block"><Logo tagline /></span></Link>
          <PortalSwitch />
          <button onClick={() => setPalette(true)} className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-bg-2 px-3 text-left text-xs text-dim transition hover:border-cyan/40 md:max-w-xs xl:max-w-sm" aria-label={t('common.search')}>
            <Search className="size-4 shrink-0" /><span className="hidden truncate sm:inline">{t('nav.searchPlaceholder')}</span>
            <kbd className="ml-auto hidden rounded border border-line-2 px-1.5 font-mono text-[10px] md:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden sm:block"><ConnectionPill connection={connection} /></span>
            <span className="hidden md:block"><LanguageSelector compact /></span>
            <ThemeToggle />
            <NotificationCenter />
            <ProfileMenu />
          </div>
        </div>
        <TabBar />
        <OfficerBanner />
        <PartialTranslationNotice />
      </header>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />

      <main id="main" className="px-4 py-6 sm:px-6 lg:py-8">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mx-auto max-w-[1480px]">
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
