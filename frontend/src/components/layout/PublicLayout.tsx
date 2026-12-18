import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, FilePlus2, FlaskConical, Home, LayoutDashboard, LifeBuoy, Menu, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
import { InstallButton } from '../common/InstallButton'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { Logo } from '../ui/Logo'

export function PublicLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const links = [
    { to: '/', label: t('nav.home'), end: true, icon: Home },
    { to: '/submit', label: t('nav.report'), icon: FilePlus2 },
    { to: '/track', label: t('nav.track'), icon: Search },
    { to: '/transparency', label: t('nav.transparency'), icon: BarChart3 },
    { to: '/help', label: t('nav.help'), icon: LifeBuoy },
  ]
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
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[2000] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2">{t('common.skipToContent')}</a>
      <OfflineBanner />
      {IS_MOCK && (
        <div className="border-b border-line bg-bg-2 px-4 py-1 text-[11px] text-dim sm:px-6">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <FlaskConical className="size-3.5 shrink-0 text-gold" />
            <span className="truncate"><span className="font-semibold text-gold">DEMO MODE</span> · Synthetic dataset · Not connected to live municipal servers</span>
            <Link to="/admin/settings#connection" className="ml-auto hidden shrink-0 font-semibold text-cyan hover:underline sm:inline">Switch to Live API mode</Link>
          </div>
        </div>
      )}
      <header className={clsx('sticky top-0 z-[1000] border-b transition-colors', scrolled ? 'border-line bg-card/95 backdrop-blur-xl' : 'border-transparent bg-card/70')}>
        <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6">
          <Link to="/" aria-label={t('common.appName')} className="shrink-0"><span className="sm:hidden"><Logo /></span><span className="hidden sm:block"><Logo tagline /></span></Link>
          <div className="ml-2 hidden shrink-0 items-center rounded-xl border border-line bg-bg-2 p-1 text-xs font-medium xl:inline-flex">
            <span className="rounded-lg bg-card px-2.5 py-1 font-semibold text-fg shadow-sm">{t('nav.citizenPortal')}</span>
            <Link to="/admin" className="flex items-center gap-1 rounded-lg px-2.5 py-1 text-dim transition hover:text-fg"><LayoutDashboard className="size-3.5" />Gov Command</Link>
          </div>
          <nav className="mx-auto hidden items-center gap-1 rounded-xl border border-line bg-bg-2 p-1 lg:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm whitespace-nowrap transition', isActive ? 'bg-cyan font-semibold text-on-accent shadow-sm' : 'text-muted hover:bg-card hover:text-fg')}>
                <l.icon className="size-4" />{l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <InstallButton className="btn btn-ghost btn-sm hidden sm:inline-flex" />
            <span className="hidden sm:block"><LanguageSelector /></span>
            <span className="sm:hidden"><LanguageSelector compact /></span>
            <ThemeToggle />
            <Link to="/admin" className="btn btn-primary btn-sm hidden whitespace-nowrap sm:inline-flex xl:hidden">Gov Command</Link>
            <button className="btn btn-quiet p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('common.menu')} aria-expanded={open}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line bg-card lg:hidden">
              <div className="flex flex-col p-3">
                {[...links, { to: '/admin', label: 'Gov Command', end: false, icon: LayoutDashboard }].map((l) => (
                  <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('rounded-lg px-3 py-2.5 text-sm', isActive ? 'bg-tint/5 text-fg' : 'text-muted')}>{l.label}</NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
        <PartialTranslationNotice />
      </header>

      <main id="main" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-line bg-card/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm text-muted">{t('common.tagline')}</p>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3">{t('landing.footerCitizens')}</p>
            <ul className="space-y-2 text-muted">
              <li><Link className="hover:text-fg" to="/submit">{t('nav.report')}</Link></li>
              <li><Link className="hover:text-fg" to="/track">{t('nav.track')}</Link></li>
              <li><Link className="hover:text-fg" to="/transparency">{t('nav.transparency')}</Link></li>
              <li><Link className="hover:text-fg" to="/help">{t('nav.help')}</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3">{t('landing.footerOfficials')}</p>
            <ul className="space-y-2 text-muted">
              <li><Link className="hover:text-fg" to="/admin">{t('nav.console')}</Link></li>
              <li><Link className="hover:text-fg" to="/admin/map">{t('nav.map')}</Link></li>
              <li><Link className="hover:text-fg" to="/admin/analytics">{t('nav.analytics')}</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="kicker mb-3">{t('landing.footerContact')}</p>
            <p className="text-muted">{t('landing.footerContactText')}</p>
            <p className="mt-1 text-muted">grievance-cell@demo.civicpulse</p>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 text-xs text-dim sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>{t('landing.footerBuilt')}</span>
            <span>{IS_MOCK ? t('landing.footerDemo') : t('landing.footerLive')}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
