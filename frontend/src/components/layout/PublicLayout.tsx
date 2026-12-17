import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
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
    { to: '/', label: t('nav.home'), end: true },
    { to: '/submit', label: t('nav.report') },
    { to: '/track', label: t('nav.track') },
    { to: '/help', label: t('nav.help') },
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
      <header className={clsx('sticky top-0 z-[1000] transition-colors', scrolled ? 'border-b border-line bg-bg/85 backdrop-blur-xl' : 'bg-transparent')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" aria-label={t('common.appName')}><Logo /></Link>
          <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors', isActive ? 'bg-tint/[0.06] font-medium text-fg' : 'text-muted hover:text-fg')}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {IS_MOCK && <span className="hidden rounded-full border border-med/30 bg-med/10 px-2.5 py-1 font-mono text-[10px] tracking-wide text-med uppercase xl:inline">{t('common.demoMode')}</span>}
            <LanguageSelector />
            <ThemeToggle />
            <Link to="/login" className="btn btn-ghost btn-sm hidden whitespace-nowrap sm:inline-flex">{t('common.officialLogin')}</Link>
            <button className="btn btn-quiet p-2 lg:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('common.menu')} aria-expanded={open}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line bg-card lg:hidden">
              <div className="flex flex-col p-3">
                {[...links, { to: '/login', label: t('common.officialLogin'), end: false }].map((l) => (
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
