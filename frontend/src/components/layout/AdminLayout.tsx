import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, ChevronDown, FileText, Globe, LayoutDashboard, Lightbulb, LogOut, Map, Menu, Search, Settings, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { Logo } from '../ui/Logo'
import { ConnectionPill } from './ConnectionPill'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/petitions', label: 'Petitions', icon: FileText },
  { to: '/admin/map', label: 'Intelligence Map', icon: Map },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
]

function Sidebar({ onNav }: { onNav?: () => void }) {
  const { petitions } = usePetitions()
  const { settings } = useSettings()
  const openCritical = petitions.filter((p) => p.status !== 'Resolved' && (p.review?.urgency ?? p.urgency) === 'Critical').length
  return (
    <div className="flex h-full flex-col border-r border-line bg-bg-2/80 px-3 py-4 backdrop-blur-xl">
      <Link to="/" className="px-2" onClick={onNav}><Logo /></Link>
      <p className="kicker mt-8 mb-2 px-3">Intelligence console</p>
      <nav className="flex flex-col gap-0.5">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNav}
            className={({ isActive }) => clsx('group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors', isActive ? 'bg-cyan/10 text-fg' : 'text-muted hover:bg-white/[0.04] hover:text-fg')}>
            {({ isActive }) => (
              <>
                {isActive && <motion.span layoutId="nav-active" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-cyan" />}
                <Icon className={clsx('size-4', isActive && 'text-cyan')} />
                {label}
                {label === 'Petitions' && settings.notifyCritical && openCritical > 0 && <span className="ml-auto rounded-full bg-crit/15 px-1.5 py-0.5 text-[10px] font-semibold text-crit">{openCritical}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-2">
        <Link to="/" onClick={onNav} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted hover:bg-white/[0.04] hover:text-fg"><Globe className="size-4" /> Citizen portal</Link>
        <div className="rounded-xl border border-line bg-card/50 p-3 text-[11px] leading-relaxed text-muted">
          <span className="font-medium text-fg">Human in the loop.</span> AI suggests department, urgency and duplicates. Officers make every decision.
        </div>
      </div>
    </div>
  )
}

function ProfileMenu() {
  const { settings } = useSettings()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])
  const initials = settings.name.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase()
  const go = (to: string) => {
    setOpen(false)
    navigate(to)
  }
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-white/5">
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-cyan/80 to-azure/80 text-xs font-semibold text-[#04121c]">{initials}</span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-sm font-medium">{settings.name}</span>
          <span className="block text-[11px] text-dim">{settings.role}</span>
        </span>
        <ChevronDown className="hidden size-4 text-dim md:block" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="panel-solid absolute right-0 z-50 mt-2 w-56 p-1.5 shadow-2xl shadow-black/50">
            <div className="border-b border-line px-3 py-2 text-xs text-muted">{settings.email}</div>
            <button role="menuitem" onClick={() => go('/admin/settings')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-fg"><Settings className="size-4" /> Settings</button>
            <button role="menuitem" onClick={() => go('/')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-fg"><LogOut className="size-4" /> Exit to citizen portal</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function AdminLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { connection } = usePetitions()
  const [drawer, setDrawer] = useState(false)
  const [q, setQ] = useState('')
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const search = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/admin/petitions?search=${encodeURIComponent(q.trim())}`)
    setQ('')
  }

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><Sidebar /></aside>
      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[1200] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/60" onClick={() => setDrawer(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 left-0 w-64">
              <Sidebar onNav={() => setDrawer(false)} />
              <button onClick={() => setDrawer(false)} className="absolute top-5 right-3 text-dim" aria-label="Close menu"><X className="size-5" /></button>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button className="btn btn-quiet p-2 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <form onSubmit={search} className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search petitions, references, places…" className="field h-10 py-0 pl-9" aria-label="Search petitions" />
          </form>
          <div className="ml-auto flex items-center gap-3">
            <ConnectionPill connection={connection} />
            <ProfileMenu />
          </div>
        </div>
        {IS_MOCK && (
          <div className="border-t border-med/15 bg-med/[0.06] px-4 py-1.5 text-[11px] text-med/90 sm:px-6 lg:px-8">
            Demo mode: synthetic petitions. New submissions are analysed by labelled keyword rules, not the CivicPulse AI model.
          </div>
        )}
      </header>

      <main className="px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="mx-auto max-w-[1440px]">
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
