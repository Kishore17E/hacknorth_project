import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Collapsible, CollapsibleGroup } from '@astryxdesign/core/Collapsible'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { Section } from '@astryxdesign/core/Section'
import { Step, Stepper } from '@astryxdesign/core/Stepper'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import { ArrowRight, Search, Send } from 'lucide-react'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { BaseMap } from '../../components/maps/BaseMap'
import { ClusteredMarkers } from '../../components/maps/ClusteredMarkers'
import { TourButton } from '../../components/tour/DemoTour'
import { DemoTag, StatusBadge, UrgencyBadge } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { useSettings } from '../../context/SettingsContext'
import { usePetitions } from '../../context/PetitionsContext'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS, STATUSES, type Petition } from '../../types/petition'
import { byDepartment, isOpen, officialDepartment, officialUrgency } from '../../utils/analytics'
import { timeAgo } from '../../utils/format'
import { DEPT_META } from '../../utils/meta'

type Row = Petition & Record<string, unknown>

/** One band of the page: a heading, a line under it, and the content, at the page's one width. */
function Band({ title, note, children, muted }: { title: string; note?: ReactNode; children: ReactNode; muted?: boolean }) {
  return (
    <Section variant={muted ? 'muted' : 'transparent'} paddingBlock={10} paddingInline={6}>
      <section className="mx-auto max-w-[1280px]">
        <VStack gap={6}>
          <VStack gap={1}>
            <Heading level={2}>{title}</Heading>
            {note && <Text type="body" color="secondary">{note}</Text>}
          </VStack>
          {children}
        </VStack>
      </section>
    </Section>
  )
}

/** Signature: the route one real demo petition took, on an Astryx Stepper. */
function PetitionRoute({ p }: { p: Petition }) {
  const { t } = useTranslation()
  const d = officialDepartment(p)
  const linked = p.duplicate_count ?? 0
  const step = STATUSES.indexOf(p.status)
  const at = step >= 2 ? 3 : step === 1 ? (linked > 0 ? 2 : 1) : 1
  return (
    <Card padding={6}>
      <VStack gap={5}>
        <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
          <Text type="large" weight="semibold">{p.summary}</Text>
          <Button size="sm" variant="ghost" label={p.reference_code} href={`/track/${p.reference_code}`} />
        </HStack>
        <Stepper activeStep={at} label="Route of this petition" horizontalOptions={{ minimumStepWidth: 140, collapsedVariant: 'withLabel' }}>
          <Step step={0} label={t('landing.s1t')} description={`${p.location_name?.split(',')[0] ?? 'Location not given'}, ${timeAgo(p.created_at)}`} />
          <Step step={1} label={t('landing.s2t')} description={d ? t(`dept.${d}`) : t('dept.unknown')} endContent={<UrgencyBadge urgency={officialUrgency(p)} />} />
          <Step step={2} label={t('landing.s3t')} description={linked > 0 ? `${linked} similar ${linked === 1 ? 'report' : 'reports'} linked` : 'No similar reports yet'} />
          <Step step={3} label={t('landing.s4t')} description={p.assignee ?? 'Waiting for an official'} endContent={<StatusBadge status={p.status} />} />
        </Stepper>
        {IS_MOCK && <HStack gap={2}><DemoTag label="A synthetic demo petition" /></HStack>}
      </VStack>
    </Card>
  )
}

function TrackBox({ samples }: { samples: string[] }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [ref, setRef] = useState('')
  const go = (e: FormEvent) => { e.preventDefault(); const v = ref.trim().toUpperCase(); navigate(v ? `/track/${encodeURIComponent(v)}` : '/track') }
  return (
    <Card padding={6}>
      <form onSubmit={go}>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={3}>{t('track.title')}</Heading>
            <Text type="body" color="secondary">{t('track.lead')}</Text>
          </VStack>
          <HStack gap={2} vAlign="end" wrap="wrap">
            <section className="min-w-[220px] flex-1"><TextInput label={t('track.placeholder')} value={ref} onChange={(v) => setRef(v)} placeholder="CP-26A1B2" /></section>
            <Button type="submit" variant="primary" label={t('track.button')} icon={<Icon icon={Search} size="sm" />} />
          </HStack>
          {samples.length > 0 && (
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Text type="supporting" color="secondary">{t('track.tryDemo')}</Text>
              {samples.map((s) => <Link key={s} href={`/track/${s}`}>{s}</Link>)}
            </HStack>
          )}
        </VStack>
      </form>
    </Card>
  )
}

export default function Landing() {
  const { t, i18n } = useTranslation()
  const { resolvedTheme } = useSettings()
  const { allPetitions: petitions, loading } = usePetitions()
  const first = loading && !petitions.length
  const depts = useMemo(() => byDepartment(petitions), [petitions])
  const recent = useMemo(() => petitions.slice(0, 6), [petitions])
  const openPs = useMemo(() => petitions.filter(isOpen), [petitions])
  const routed = useMemo(() => {
    const score = (p: Petition) => (p.duplicate_count ? 2 : 0) + (p.assignee ? 2 : 0) + (p.status !== 'Submitted' ? 1 : 0) + (isOpen(p) ? 1 : 0)
    return [...petitions].sort((a, b) => score(b) - score(a))[0]
  }, [petitions])
  const samples = useMemo(() => petitions.slice(0, 3).map((p) => p.reference_code), [petitions])

  return (
    <>
      {/* Hero: the head and actions beside the Hairline figure of the grievance desk. */}
      <Section variant="transparent" paddingBlock={10} paddingInline={6}>
        <section data-tour="hero" className="mx-auto grid max-w-[1280px] items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <VStack gap={6}>
            <VStack gap={3}>
              <Heading level={1} type="display-2" textWrap="balance">{t('landing.h1a')} {t('landing.h1b')}</Heading>
              <Text type="large" color="secondary" textWrap="pretty">{t('landing.lead')}</Text>
            </VStack>
            <HStack gap={3} wrap="wrap">
              <Button variant="primary" size="lg" label={t('landing.ctaReport')} href="/submit" icon={<Icon icon={Send} size="sm" />} />
              <Button variant="secondary" size="lg" label={t('landing.ctaTrack')} href="/track" />
              <TourButton className="btn btn-quiet" label={t('landing.tour')} />
            </HStack>
            <HStack gap={2} wrap="wrap" vAlign="center">
              <Text type="supporting" color="secondary">{t('common.language')}</Text>
              {LANGUAGES.slice(0, 7).map((l) => (
                <Button key={l.code} size="sm" variant={i18n.language === l.code ? 'secondary' : 'ghost'} label={l.native} onClick={() => void setLanguage(l.code)} />
              ))}
              <Text type="supporting" color="secondary">+{LANGUAGES.length - 7}</Text>
            </HStack>
          </VStack>
          <Card padding={0} elevation="low">
            <iframe title="A grievance desk with six in-trays of petition slips, one per department. Point at a tray to lift its top slip."
              src={`/hairline/sorting.html?theme=${resolvedTheme}`} className="block h-[540px] w-full rounded-[var(--radius-container)] border-0" scrolling="no" loading="lazy" />
          </Card>
        </section>
      </Section>

      <Band title={t('landing.stepsTitle')} note={t('landing.s4d')} muted>
        {first || !routed ? <Skeleton className="h-48 w-full" /> : <PetitionRoute p={routed} />}
      </Band>

      <Band title={t('landing.deptTitle')} note={IS_MOCK ? 'Counts come from the demo dataset.' : undefined}>
        <Grid columns={{ minWidth: 340, max: 3, repeat: 'fill' }} gap={4}>
          {DEPARTMENTS.map((d) => {
            const r = depts.find((x) => x.department === d), M = DEPT_META[d]
            return (
              <ClickableCard key={d} label={`${t(`dept.${d}`)}: report an issue`} href="/submit" padding={5}>
                <VStack gap={3}>
                  <HStack gap={2} vAlign="center"><Icon icon={M.icon} size="md" color={M.token as 'blue'} /><Text type="large" weight="semibold">{t(`dept.${d}`)}</Text></HStack>
                  <Text type="body" color="secondary">{t(`deptBlurb.${d}`)}</Text>
                  <HStack gap={6}>
                    <VStack gap={0}><Text type="display-3" hasTabularNumbers>{r?.total ?? 0}</Text><Text type="supporting" color="secondary">received</Text></VStack>
                    <VStack gap={0}><Text type="display-3" hasTabularNumbers>{r?.open ?? 0}</Text><Text type="supporting" color="secondary">open</Text></VStack>
                  </HStack>
                </VStack>
              </ClickableCard>
            )
          })}
        </Grid>
      </Band>

      <Band title={t('landing.mapTitle')} note={t('landing.mapCaption')} muted>
        <Card padding={0}>
          <section className="relative h-[min(520px,65vh)] overflow-hidden rounded-[var(--radius-container)]">
            {first ? <Skeleton className="size-full" /> : <BaseMap scrollWheelZoom={false}><ClusteredMarkers petitions={openPs} popups={false} /></BaseMap>}
            {IS_MOCK && <section className="absolute right-3 bottom-7 z-[500]"><DemoTag label="Synthetic, approximate locations" /></section>}
          </section>
        </Card>
      </Band>

      <Band title={t('landing.recentTitle')} note={t('landing.recentNote')}>
        {first ? <Skeleton className="h-64 w-full" /> : (
          <Card padding={0}>
            <Table<Row> data={recent as Row[]} idKey="reference_code" hasHover columns={[
              { key: 'summary', header: 'Petition', renderCell: (p) => <VStack gap={0}><Text type="body" weight="medium">{p.summary}</Text><Text type="supporting" color="secondary">{(() => { const d = officialDepartment(p); return d ? t(`dept.${d}`) : t('dept.unknown') })()}{p.category ? `, ${p.category}` : ''}</Text></VStack> },
              { key: 'location_name', header: 'Where', renderCell: (p) => <Text type="body" color="secondary">{p.location_name?.split(',')[0]}</Text> },
              { key: 'created_at', header: 'Reported', renderCell: (p) => <Text type="body" color="secondary" hasTabularNumbers>{timeAgo(p.created_at)}</Text> },
              { key: 'status', header: 'Status', align: 'end', renderCell: (p) => <StatusBadge status={p.status} /> },
            ]} />
          </Card>
        )}
      </Band>

      <Section variant="muted" paddingBlock={10} paddingInline={6}>
        <section className="mx-auto grid max-w-[1280px] gap-8 lg:grid-cols-2">
          <TrackBox samples={samples} />
          <VStack gap={4}>
            <Heading level={2}>{t('landing.faqTitle')}</Heading>
            <CollapsibleGroup type="single" hasDividers>
              {[1, 2, 3, 4, 5].map((n) => (
                <Collapsible key={n} value={`q${n}`} trigger={<Text type="body" weight="semibold">{t(`landing.q${n}`)}</Text>}>
                  <Text type="body" color="secondary">{t(`landing.a${n}`)}</Text>
                </Collapsible>
              ))}
            </CollapsibleGroup>
            <HStack gap={2}><Link href="/help">{t('nav.help')}</Link></HStack>
          </VStack>
        </section>
      </Section>

      <Section variant="transparent" paddingBlock={10} paddingInline={6}>
        <section className="mx-auto max-w-[1280px]">
          <HStack gap={6} hAlign="between" vAlign="center" wrap="wrap">
            <VStack gap={1}>
              <Heading level={2}>{t('landing.ctaTitle')}</Heading>
              <Text type="body" color="secondary">{t('landing.ctaText')}</Text>
            </VStack>
            <Button variant="primary" size="lg" label={t('landing.ctaReport')} href="/submit" endContent={<Icon icon={ArrowRight} size="sm" />} />
          </HStack>
        </section>
      </Section>
    </>
  )
}
