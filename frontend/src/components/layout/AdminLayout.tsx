import { AppShell } from '@astryxdesign/core/AppShell'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { DropdownMenu, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Kbd } from '@astryxdesign/core/Kbd'
import { Selector } from '@astryxdesign/core/Selector'
import { SideNav, SideNavHeading, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Text } from '@astryxdesign/core/Text'
import { TopNav } from '@astryxdesign/core/TopNav'
import { VStack } from '@astryxdesign/core/VStack'
import { Archive, BarChart3, Building2, Home, Hourglass, Images, LayoutDashboard, Lightbulb, LogOut, Map, Printer, Search, Settings, ShieldAlert, Siren, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, type Department } from '../../types/petition'
import { isOpen, officialUrgency } from '../../utils/analytics'
import { escalationOf } from '../../utils/sla'
import { CommandPalette } from '../common/CommandPalette'
import { LanguageSelector, PartialTranslationNotice } from '../common/LanguageSelector'
import { NotificationCenter } from '../common/NotificationCenter'
import { OfflineBanner } from '../common/OfflineBanner'
import { ThemeToggle } from '../common/ThemeToggle'
import { TourButton } from '../tour/DemoTour'
import { Logo } from '../ui/Logo'
import { ConnectionPill } from './ConnectionPill'

type Count = 'emergency' | 'pending' | 'total' | 'history' | 'escalations'
type NavEntry = { to: string; key: string; icon: typeof FileText; end?: boolean; count?: Count }

/** The officer workspace, grouped the way a grievance cell works: act now, the records, then insight. */
const GROUPS: { title: string; items: NavEntry[] }[] = [
  { title: 'Act now', items: [
    { to: '/admin', key: 'nav.dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/emergency', key: 'nav.emergency', icon: Siren, count: 'emergency' },
    { to: '/admin/pending', key: 'nav.pending', icon: Hourglass, count: 'pending' },
    { to: '/admin/escalations', key: 'nav.escalations', icon: ShieldAlert, count: 'escalations' },
  ] },
  { title: 'Records', items: [
    { to: '/admin/petitions', key: 'nav.petitions', icon: FileText, count: 'total' },
    { to: '/admin/history', key: 'nav.history', icon: Archive, count: 'history' },
    { to: '/admin/evidence', key: 'nav.evidence', icon: Images },
  ] },
  { title: 'Insight', items: [
    { to: '/admin/map', key: 'nav.map', icon: Map },
    { to: '/admin/recommendations', key: 'nav.insights', icon: Lightbulb },
    { to: '/admin/analytics', key: 'nav.analytics', icon: BarChart3 },
    { to: '/admin/departments', key: 'nav.departments', icon: Building2 },
    { to: '/admin/brief', key: 'nav.brief', icon: Printer },
  ] },
]

function WorkspaceNav() {
  const { t } = useTranslation()
  const { petitions } = usePetitions()
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const counts: Record<Count, number> = {
    emergency: petitions.filter((p) => isOpen(p) && officialUrgency(p) === 'Critical').length,
    pending: petitions.filter((p) => p.status === 'Submitted' || p.status === 'Under Review').length,
    total: petitions.length,
    history: petitions.filter((p) => !isOpen(p)).length,
    escalations: petitions.filter((p) => { const e = escalationOf(p); return e && !e.acknowledged }).length,
  }
  const selected = (e: NavEntry) => (e.end ? pathname === e.to : pathname === e.to || pathname.startsWith(`${e.to}/`))
  return (
    <SideNav
      collapsible
      header={<SideNavHeading heading="CivicPulse AI" subheading="Gov Command, demo" headingHref="/admin" icon={<Logo mark />} />}
      footer={
        <SideNavSection title="Workspace" isHeaderHidden>
          <SideNavItem label={t('nav.citizenPortal')} icon={Home} href="/" />
          <SideNavItem label={t('nav.settings')} icon={Settings} href="/admin/settings" isSelected={pathname.startsWith('/admin/settings')} />
        </SideNavSection>
      }>
      {GROUPS.map((g) => (
        <SideNavSection key={g.title} title={g.title}>
          {g.items.map((e) => {
            const n = e.count ? counts[e.count] : 0
            const urgent = e.count === 'emergency' || e.count === 'escalations'
            return (
              <SideNavItem key={e.to} label={t(e.key)} icon={e.icon} href={e.to} isSelected={selected(e)}
                endContent={e.count && n > 0 && (e.count !== 'emergency' || settings.notifyCritical) ? <Badge label={n} variant={urgent ? 'error' : 'neutral'} /> : undefined} />
            )
          })}
        </SideNavSection>
      ))}
    </SideNav>
  )
}

function ProfileMenu() {
  const { settings, update } = useSettings()
  const navigate = useNavigate()
  const roleLabel = settings.demoRole === 'admin' ? 'Administrator' : `${settings.demoDepartment ?? ''} officer`
  return (
    <DropdownMenu menuWidth={280}
      renderTrigger={(props) => (
        <Button {...props} variant="ghost" label={`${settings.name}, ${roleLabel}`} icon={<Avatar name={settings.name} size="sm" tooltip={false} />}>
          <VStack gap={0}><Text type="label">{settings.name}</Text><Text type="supporting" color="secondary">{roleLabel}, demo</Text></VStack>
        </Button>
      )}
      header={
        <VStack gap={2} padding={3}>
          <VStack gap={0}><Text type="label">{settings.name}</Text><Text type="supporting" color="secondary">{settings.email}</Text></VStack>
          <Text type="supporting" color="secondary">Demo sign-in (no real authentication)</Text>
          <Selector label="View as (demo)" size="sm" value={settings.demoRole === 'officer' ? settings.demoDepartment ?? 'Water' : 'admin'}
            options={[{ value: 'admin', label: 'Administrator (all departments)' }, ...DEPARTMENTS.map((d) => ({ value: d, label: `${d} department officer` }))]}
            onChange={(v) => { if (!v) return; update(v === 'admin' ? { demoRole: 'admin', demoDepartment: null } : { demoRole: 'officer', demoDepartment: v as Department }) }} />
        </VStack>
      }>
      <DropdownMenuItem icon={Settings} label="Profile & settings" onClick={() => navigate('/admin/settings')} />
      <DropdownMenuItem icon={LogOut} label="Sign out" onClick={() => { update({ signedIn: false }); navigate('/') }} />
    </DropdownMenu>
  )
}

function OfficerBanner() {
  const { settings, update } = useSettings()
  if (settings.demoRole !== 'officer' || !settings.demoDepartment) return null
  return (
    <Banner status="info" title={`${settings.demoDepartment} department officer view`}
      description={`Every page shows ${settings.demoDepartment} petitions only.`}
      endContent={<Button size="sm" label="Switch to administrator" onClick={() => update({ demoRole: 'admin', demoDepartment: null })} />} />
  )
}

export function AdminLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { connection } = usePetitions()
  const { settings } = useSettings()
  const [palette, setPalette] = useState(false)
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p) }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  if (!settings.signedIn) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />

  return (
    <AppShell
      height="auto"
      variant="section"
      banner={
        <>
          <OfflineBanner />
          {IS_MOCK && <Banner status="warning" container="section" title="Demo mode" description="Synthetic dataset and illustrative evidence, not connected to municipal servers."
            endContent={<Button size="sm" variant="ghost" label="Switch to Live API mode" href="/admin/settings#connection" />} />}
        </>
      }
      sideNav={<WorkspaceNav />}
      topNav={
        <TopNav label="Officer tools"
          startContent={
            <Button variant="secondary" label={t('common.search')} onClick={() => setPalette(true)} icon={<Icon icon={Search} size="sm" />}
              endContent={<Kbd keys="Ctrl+K" />}>
              {t('nav.searchPlaceholder')}
            </Button>
          }
          endContent={
            <HStack gap={2} vAlign="center">
              <ConnectionPill connection={connection} />
              <LanguageSelector compact />
              <ThemeToggle />
              <TourButton iconOnly className="btn btn-quiet btn-sm" />
              <NotificationCenter />
              <ProfileMenu />
            </HStack>
          } />
      }
      contentPadding={6}>
      <OfficerBanner />
      <PartialTranslationNotice />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <main id="main" className="mx-auto w-full max-w-[1400px]">
        <Outlet />
      </main>
    </AppShell>
  )
}
