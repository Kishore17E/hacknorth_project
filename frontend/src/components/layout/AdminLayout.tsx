import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, BarChart3, Bookmark, Building2, ChevronDown, Clock, FilePlus2, FileText, FlaskConical, Hourglass, Images, LayoutDashboard, Lightbulb, LogOut, Map, Menu, Search, Settings, Siren, Wifi, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { useWorkspace } from '../../context/WorkspaceContext'
import { API_BASE_URL, IS_MOCK } from '../../services/config'
import { isOpen, officialUrgency } from '../../utils/analytics'
import { CommandPalette } from '../common/CommandPalette'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { NotificationCenter } from '../common/NotificationCenter'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { Logo } from '../ui/Logo'
import { ConnectionPill } from './ConnectionPill'

type Badge = 'emergency' | 'pending' | 'total' | 'history'
const NAV: { group: string; items: { to: string; key: string; icon: typeof FileText; end?: boolean; badge?: Badge }[] }[] = [
  { group: 'Gov command', items: [
    { to: '/admin', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/emergency', key: 'nav.emergency', icon: Siren, badge: 'emergency' },
    { to: '/admin/pending', key: 'nav.pending', icon: Hourglass, badge: 'pending' },
    { to: '/admin/petitions', key: 'nav.petitions', icon: FileText, badge: 'total' },
    { to: '/admin/history', key: 'nav.history', icon: Archive, badge: 'history' },
    { to: '/admin/departments', key: 'nav.departments', icon: Building2 },
  ] },
  { group: 'Intelligence', items: [
    { to: '/admin/map', key: 'nav.map', icon: Map },
    { to: '/admin/analytics', key: 'nav.analytics', icon: BarChart3 },
    { to: '/admin/recommendations', key: 'nav.insights', icon: Lightbulb },
    { to: '/admin/evidence', key: 'nav.evidence', icon: Images },
  ] },
  { group: 'Citizen portal', items: [
    { to: '/submit', key: 'nav.submitPetition', icon: FilePlus2 },
    { to: '/track', key: 'nav.trackStatus', icon: Search },
  ] },
]

function Sidebar({ onNav }: { onNav?: () => void }) {
  const { t } = useTranslation()
  const { petitions } = usePetitions()
  const { settings } = useSettings()
  const { bookmarks, recent } = useWorkspace()
  const openCritical = petitions.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical').length
  const counts: Record<Badge, number> = {
    emergency: openCritical,
    pending: petitions.filter((p) => p.status === 'Submitted' || p.status === 'Under Review').length,
    total: petitions.length,
    history: petitions.filter((p) => !isOpen(p)).length,
  }
  const shortcuts = [...new Set([...bookmarks.slice(0, 3), ...recent.slice(0, 3)])].slice(0, 5)
  return (
    <div className="flex h-full flex-col overflow-y-auto border-r border-line bg-card/80 px-3 py-4 backdrop-blur-xl">
      <Link to="/" className="px-2" onClick={onNav}><Logo /><span className="mt-1 block pl-[42px] text-[10px] tracking-wide text-dim">CODENOVA · HackNorth PS 1.3</span></Link>
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="kicker mt-7 mb-2 px-3">{g.group}</p>
          <nav className="flex flex-col gap-0.5" aria-label={g.group}>
            {g.items.map(({ to, key, icon: Icon, end, badge }) => (
              <NavLink key={to} to={to} end={end} onClick={onNav}
                className={({ isActive }) => clsx('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors', isActive ? 'bg-cyan/10 font-medium text-fg' : 'text-muted hover:bg-tint/[0.05] hover:text-fg')}>
                {({ isActive }) => (
                  <>
                    {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-cyan" />}
                    <Icon className={clsx('size-4 shrink-0', isActive && 'text-cyan')} />
                    <span className="truncate">{t(key)}</span>
                    {badge && counts[badge] > 0 && (badge !== 'emergency' || settings.notifyCritical) && (
                      <span className={clsx('ml-auto rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold', badge === 'emergency' ? 'animate-pulse bg-crit text-white' : badge === 'pending' ? 'bg-med/20 text-med' : 'bg-tint/10 text-muted')}>{counts[badge]}</span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      ))}
      {shortcuts.length > 0 && (
        <div>
          <p className="kicker mt-7 mb-2 px-3">Bookmarks & recent</p>
          <ul className="space-y-0.5">
            {shortcuts.map((r) => (
              <li key={r}>
                <NavLink to={`/admin/petitions/${r}`} onClick={onNav} className={({ isActive }) => clsx('flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs', isActive ? 'text-cyan' : 'text-muted hover:text-fg')}>
                  {bookmarks.includes(r) ? <Bookmark className="size-3.5 fill-current" /> : <Clock className="size-3.5" />}{r}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-auto space-y-1 pt-6">
        <NavLink to="/admin/settings" onClick={onNav} className={({ isActive }) => clsx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm', isActive ? 'bg-cyan/10 text-fg' : 'text-muted hover:bg-tint/[0.05] hover:text-fg')}><Settings className="size-4" /> {t('nav.settings')}</NavLink>
        <div className={clsx('mt-2 rounded-xl border p-3 text-[11px] leading-relaxed', IS_MOCK ? 'border-med/30 bg-med/[0.08]' : 'border-ok/30 bg-ok/[0.08]')}>
          <div className="flex items-center gap-2">
            {IS_MOCK ? <FlaskConical className="size-3.5 text-med" /> : <Wifi className="size-3.5 text-ok" />}
            <span className="font-semibold text-fg">{IS_MOCK ? 'Demo mode' : 'Live API'}</span>
            <Link to="/admin/settings#connection" onClick={onNav} className="ml-auto font-medium text-cyan hover:underline">Switch</Link>
          </div>
          <p className="mt-1 text-muted">{IS_MOCK ? `Synthetic dataset (${petitions.length} petitions). No real personal data.` : API_BASE_URL}</p>
        </div>
      </div>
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
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-tint/5">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan to-azure text-xs font-semibold text-on-accent">{initials}</span>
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
  const [drawer, setDrawer] = useState(false)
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
    <div className="min-h-screen lg:pl-64">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><Sidebar /></aside>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[1200] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 left-0 w-64 bg-card">
              <Sidebar onNav={() => setDrawer(false)} />
              <button onClick={() => setDrawer(false)} className="absolute top-5 right-3 text-dim" aria-label={t('common.close')}><X className="size-5" /></button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/85 backdrop-blur-xl">
        <OfflineBanner />
        <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <button className="btn btn-quiet p-2 lg:hidden" onClick={() => setDrawer(true)} aria-label={t('common.menu')}><Menu className="size-5" /></button>
          <button onClick={() => setPalette(true)} className="field flex h-10 max-w-md flex-1 items-center gap-2 py-0 text-left text-dim" aria-label={t('common.search')}>
            <Search className="size-4 shrink-0" /><span className="hidden truncate sm:inline">{t('nav.searchPlaceholder')}</span>
            <kbd className="ml-auto hidden rounded border border-line-2 px-1.5 font-mono text-[10px] md:inline">Ctrl K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ConnectionPill connection={connection} />
            <span className="hidden md:block"><LanguageSelector compact /></span>
            <ThemeToggle />
            <NotificationCenter />
            <ProfileMenu />
          </div>
        </div>
        {IS_MOCK && (
          <div className="border-t border-med/15 bg-med/[0.06] px-4 py-1.5 text-[11px] text-med sm:px-6 lg:px-8">
            <span className="font-semibold">DEMO MODE</span> · Synthetic dataset and illustrative evidence · Not connected to municipal servers <span className="hidden xl:inline">· AI outputs are decision-support suggestions; official routing requires officer review.</span>
          </div>
        )}
        <PartialTranslationNotice />
      </header>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />

      <main id="main" className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mx-auto max-w-[1480px]">
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
