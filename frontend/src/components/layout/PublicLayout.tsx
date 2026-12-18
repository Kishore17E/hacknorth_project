import clsx from 'clsx'
import { AnimatePresence, motion } from 'framer-motion'
import { BarChart3, FilePlus2, FlaskConical, Home, LayoutDashboard, LifeBuoy, Menu, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
import { InstallButton } from '../common/InstallButton'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { Logo } from '../ui/Logo'

/** Search-led bar: the visible pill tracks a petition by its reference, from any page. */
function HeaderSearch() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [ref, setRef] = useState('')
  return (
    <form role="search" aria-label={t('nav.track')} className="hidden min-w-[13rem] flex-1 md:flex md:max-w-[24rem]"
      onSubmit={(e) => { e.preventDefault(); const v = ref.trim().toUpperCase(); navigate(v ? `/track/${encodeURIComponent(v)}` : '/track'); setRef('') }}>
      <label htmlFor="hdr-ref" className="sr-only">{t('track.placeholder')}</label>
      <span className="flex min-h-10 w-full items-center gap-2 border border-[var(--color-muted)] bg-card px-3 focus-within:outline-2 focus-within:outline-[var(--color-focus)]">
        <Search className="size-4 shrink-0 text-dim" aria-hidden />
        <input id="hdr-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t('track.placeholder')}
          className="min-w-0 flex-1 bg-transparent font-display text-[15px] text-fg outline-none placeholder:text-dim" autoComplete="off" spellCheck={false} />
        
      </span>
    </form>
  )
}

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
      <header className={clsx('sticky top-0 z-[1000] border-b-2 bg-bg transition-colors', scrolled ? 'border-[var(--color-rule-2)]' : 'border-[var(--color-rule-2)]')}>
        <div className="container flex h-16 items-center gap-5">
          <Link to="/" aria-label={t('common.appName')} className="shrink-0"><span className="sm:hidden"><Logo /></span><span className="hidden sm:block"><Logo tagline /></span></Link>
          <HeaderSearch />
          <nav className="hidden items-center gap-5 xl:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => clsx('relative inline-flex min-h-10 items-center font-display text-[15px] font-medium whitespace-nowrap transition-colors', isActive ? 'text-fg underline decoration-[var(--color-accent)] decoration-2 underline-offset-[8px]' : 'text-muted hover:text-fg')}>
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
            <button className="btn btn-quiet p-2 xl:hidden" onClick={() => setOpen((o) => !o)} aria-label={t('common.menu')} aria-expanded={open}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.nav initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="overflow-hidden border-t border-line bg-card xl:hidden">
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

      <footer className="border-t-2 border-[var(--color-rule-2)] bg-bg-2">
        <div className="container grid gap-10 py-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <Logo />
            <p className="mt-5 max-w-[60ch] text-[16px] leading-[1.6] text-muted">
              {t('common.tagline')} {t('landing.footerBuilt')}. {t('landing.footerContact')}: {t('landing.footerContactText')}, <span className="font-mono text-[14px]">grievance-cell@demo.civicpulse</span>. {IS_MOCK ? t('landing.footerDemo') : t('landing.footerLive')}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-[15px]">
            <div>
              <p className="field-label mb-3">{t('landing.footerCitizens')}</p>
              <ul className="space-y-2">
                <li><Link className="link" to="/submit">{t('nav.report')}</Link></li>
                <li><Link className="link" to="/track">{t('nav.track')}</Link></li>
                <li><Link className="link" to="/transparency">{t('nav.transparency')}</Link></li>
                <li><Link className="link" to="/help">{t('nav.help')}</Link></li>
              </ul>
            </div>
            <div>
              <p className="field-label mb-3">{t('landing.footerOfficials')}</p>
              <ul className="space-y-2">
                <li><Link className="link" to="/admin">{t('nav.console')}</Link></li>
                <li><Link className="link" to="/admin/map">{t('nav.map')}</Link></li>
                <li><Link className="link" to="/admin/analytics">{t('nav.analytics')}</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
