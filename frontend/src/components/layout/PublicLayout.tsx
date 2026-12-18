import { AppShell } from '@astryxdesign/core/AppShell'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack } from '@astryxdesign/core/HStack'
import { Link } from '@astryxdesign/core/Link'
import { Section } from '@astryxdesign/core/Section'
import { Text } from '@astryxdesign/core/Text'
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav'
import { VStack } from '@astryxdesign/core/VStack'
import { LayoutDashboard } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, Outlet, useLocation } from 'react-router-dom'
import { IS_MOCK } from '../../services/config'
import { InstallButton } from '../common/InstallButton'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { Logo } from '../ui/Logo'

function FooterColumn({ title, links }: { title: string; links: { to: string; label: string }[] }) {
  return (
    <VStack gap={2}>
      <Text type="label" color="secondary">{title}</Text>
      {links.map((l) => <Link key={l.to} href={l.to}>{l.label}</Link>)}
    </VStack>
  )
}

/** Citizen portal frame: Astryx TopNav over the page, an index-column footer below. */
export function PublicLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const links = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/submit', label: t('nav.report') },
    { to: '/track', label: t('nav.track') },
    { to: '/transparency', label: t('nav.transparency') },
    { to: '/help', label: t('nav.help') },
  ]
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const isOn = (to: string, end?: boolean) => (end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`))

  return (
    <AppShell
      height="auto"
      variant="surface"
      banner={
        <>
          <OfflineBanner />
          {IS_MOCK && <Banner status="warning" container="section" title="Demo mode" description="Synthetic dataset, not connected to live municipal servers."
            endContent={<Button size="sm" variant="ghost" label="Switch to Live API mode" href="/admin/settings#connection" />} />}
        </>
      }
      topNav={
        <TopNav label="Main"
          heading={<RouterLink to="/" aria-label={t('common.appName')}><Logo tagline /></RouterLink>}
          centerContent={
            <HStack gap={1} vAlign="center">
              {links.map((l) => <TopNavItem key={l.to} label={l.label} href={l.to} isSelected={isOn(l.to, l.end)} />)}
            </HStack>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              <InstallButton className="btn btn-quiet btn-sm hidden sm:inline-flex" />
              <LanguageSelector compact />
              <ThemeToggle />
              <Button variant="primary" label="Gov Command" href="/admin" icon={<LayoutDashboard className="size-4" aria-hidden />} />
            </HStack>
          } />
      }>
      <PartialTranslationNotice />
      <main id="main">
        <Outlet />
      </main>
      <footer>
        <Divider />
        <Section variant="transparent" paddingBlock={10} paddingInline={6}>
          <section className="mx-auto grid max-w-[1280px] gap-10 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
            <VStack gap={3}>
              <Logo />
              <Text type="body" color="secondary">{t('common.tagline')}</Text>
              <Text type="supporting" color="secondary">{t('landing.footerBuilt')}. {IS_MOCK ? t('landing.footerDemo') : t('landing.footerLive')}</Text>
            </VStack>
            <FooterColumn title={t('landing.footerCitizens')} links={[{ to: '/submit', label: t('nav.report') }, { to: '/track', label: t('nav.track') }, { to: '/transparency', label: t('nav.transparency') }, { to: '/help', label: t('nav.help') }]} />
            <FooterColumn title={t('landing.footerOfficials')} links={[{ to: '/admin', label: t('nav.console') }, { to: '/admin/map', label: t('nav.map') }, { to: '/admin/analytics', label: t('nav.analytics') }]} />
            <VStack gap={2}>
              <Text type="label" color="secondary">{t('landing.footerContact')}</Text>
              <Text type="body">{t('landing.footerContactText')}</Text>
              <Text type="body" color="secondary">grievance-cell@demo.civicpulse</Text>
            </VStack>
          </section>
        </Section>
      </footer>
    </AppShell>
  )
}
