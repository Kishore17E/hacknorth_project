import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
import { Logo } from '../ui/Logo'

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/submit', label: 'Submit petition' },
  { to: '/track', label: 'Track petition' },
]

export function PublicLayout() {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    window.scrollTo(0, 0)
    setOpen(false)
  }, [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <div className="flex min-h-screen flex-col">
      <header className={clsx('sticky top-0 z-[1000] transition-colors', scrolled ? 'border-b border-line bg-bg/85 backdrop-blur-xl' : 'bg-transparent')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" aria-label="CivicPulse AI home"><Logo /></Link>
          <nav className="ml-4 hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('rounded-lg px-3 py-2 text-sm transition-colors', isActive ? 'text-fg' : 'text-muted hover:text-fg')}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {IS_MOCK && <span className="hidden rounded-full border border-med/30 bg-med/10 px-2.5 py-1 font-mono text-[10px] tracking-wide text-med uppercase lg:inline">Demo mode</span>}
            <Link to="/admin" className="btn btn-ghost btn-sm hidden sm:inline-flex">Official login</Link>
            <button className="btn btn-quiet p-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line bg-bg-2 md:hidden">
              <div className="flex flex-col p-3">
                {[...links, { to: '/admin', label: 'Government dashboard' }].map((l) => (
                  <NavLink key={l.to} to={l.to} end className={({ isActive }) => clsx('rounded-lg px-3 py-2.5 text-sm', isActive ? 'bg-white/5 text-fg' : 'text-muted')}>{l.label}</NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-line bg-bg-2/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-muted">Turning citizen grievances into actionable intelligence. AI assists officials; people make the decisions.</p>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3">Citizens</p>
            <ul className="space-y-2 text-muted">
              <li><Link className="hover:text-fg" to="/submit">Submit a petition</Link></li>
              <li><Link className="hover:text-fg" to="/track">Track a petition</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3">Officials</p>
            <ul className="space-y-2 text-muted">
              <li><Link className="hover:text-fg" to="/admin">Intelligence dashboard</Link></li>
              <li><Link className="hover:text-fg" to="/admin/map">Intelligence map</Link></li>
              <li><Link className="hover:text-fg" to="/admin/analytics">Analytics</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-dim sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>Built by <span className="font-medium text-muted">Team CODENOVA</span> · HackNorth: Polar Edition · Track 1, PS 1.3</span>
            <span>{IS_MOCK ? 'Running on synthetic demo data.' : 'Connected to the CivicPulse backend.'}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
