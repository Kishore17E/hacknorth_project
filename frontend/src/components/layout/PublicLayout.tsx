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
        <div className="border-b border-line bg-bg-2 text-[13px] text-muted">
          <div className="container flex min-h-8 items-center gap-2">
            <FlaskConical className="size-3.5 shrink-0" />
            <span className="truncate"><span className="font-semibold text-fg">Demo mode.</span> Synthetic dataset, not connected to live municipal servers.</span>
            <Link to="/admin/settings#connection" className="ml-auto hidden shrink-0 font-medium text-fg underline underline-offset-4 sm:inline">Switch to Live API mode</Link>
          </div>
        </div>
      )}
      <header className={clsx('sticky top-0 z-[1000] border-b bg-bg transition-colors', scrolled ? 'border-line' : 'border-transparent')}>
        <div className="container flex h-16 items-center gap-6">
          <Link to="/" aria-label={t('common.appName')} className="shrink-0"><span className="sm:hidden"><Logo /></span><span className="hidden sm:block"><Logo tagline /></span></Link>
          <nav className="hidden items-center gap-5 lg:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('relative inline-flex min-h-10 items-center text-[15px] whitespace-nowrap transition-colors', isActive ? 'font-semibold text-fg underline decoration-2 underline-offset-[10px]' : 'text-muted hover:text-fg')}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <InstallButton className="btn btn-ghost btn-sm hidden sm:inline-flex" />
            <span className="hidden sm:block"><LanguageSelector /></span>
            <span className="sm:hidden"><LanguageSelector compact /></span>
            <ThemeToggle />
            <Link to="/admin" className="btn btn-primary btn-sm hidden whitespace-nowrap sm:inline-flex"><LayoutDashboard className="size-3.5" />Gov Command</Link>
            <button className="btn btn-quiet p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('common.menu')} aria-expanded={open}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="overflow-hidden border-t border-line bg-card lg:hidden">
              <div className="flex flex-col p-3">
                {[...links, { to: '/admin', label: 'Gov Command', end: false, icon: LayoutDashboard }].map((l) => (
                  <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('rounded-lg px-3 py-2.5 text-sm', isActive ? 'font-semibold text-fg' : 'text-muted')}>{l.label}</NavLink>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
        <PartialTranslationNotice />
      </header>

      <main id="main" className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="border-t border-line">
        <div className="container grid gap-10 py-14 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div>
            <Logo />
            <p className="mt-4 max-w-[34ch] text-[15px] text-muted">{t('common.tagline')}</p>
          </div>
          <div className="text-[15px]">
            <p className="field-label mb-3">{t('landing.footerCitizens')}</p>
            <ul className="space-y-2">
              <li><Link className="hover:underline" to="/submit">{t('nav.report')}</Link></li>
              <li><Link className="hover:underline" to="/track">{t('nav.track')}</Link></li>
              <li><Link className="hover:underline" to="/transparency">{t('nav.transparency')}</Link></li>
              <li><Link className="hover:underline" to="/help">{t('nav.help')}</Link></li>
            </ul>
          </div>
          <div className="text-[15px]">
            <p className="field-label mb-3">{t('landing.footerOfficials')}</p>
            <ul className="space-y-2">
              <li><Link className="hover:underline" to="/admin">{t('nav.console')}</Link></li>
              <li><Link className="hover:underline" to="/admin/map">{t('nav.map')}</Link></li>
              <li><Link className="hover:underline" to="/admin/analytics">{t('nav.analytics')}</Link></li>
            </ul>
          </div>
          <div className="text-[15px]">
            <p className="field-label mb-3">{t('landing.footerContact')}</p>
            <p>{t('landing.footerContactText')}</p>
            <p className="mt-1 text-muted">grievance-cell@demo.civicpulse</p>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="container flex flex-col gap-2 py-5 text-[13px] text-dim sm:flex-row sm:items-center sm:justify-between">
            <span>{t('landing.footerBuilt')}</span>
            <span>{IS_MOCK ? t('landing.footerDemo') : t('landing.footerLive')}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
