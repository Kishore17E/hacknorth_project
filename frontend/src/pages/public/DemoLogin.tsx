import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Heading } from '@astryxdesign/core/Heading'
import { Icon } from '@astryxdesign/core/Icon'
import { Section } from '@astryxdesign/core/Section'
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { VStack } from '@astryxdesign/core/VStack'
import { ArrowRight, Building2, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { DEPARTMENTS, type Department, type DemoRole } from '../../types/petition'

/** Demo sign-in, on Astryx's login-card pattern. There is no backend authentication: this only sets a role for the demo UI. */
export default function DemoLogin() {
  const { settings, update } = useSettings()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [name, setName] = useState(settings.name)
  const [role, setRole] = useState<DemoRole>(settings.demoRole)
  const [dept, setDept] = useState<Department>(settings.demoDepartment ?? 'Water')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    update({
      signedIn: true, name: name.trim() || 'Demo Officer', demoRole: role,
      demoDepartment: role === 'officer' ? dept : null,
      role: role === 'admin' ? 'Grievance Cell Administrator' : `${dept} Department Officer`,
      myDepartments: role === 'officer' ? [dept] : settings.myDepartments,
    })
    navigate(params.get('next') || (role === 'officer' ? `/admin/departments/${dept}` : '/admin'))
  }

  return (
    <Section variant="transparent" paddingBlock={10} paddingInline={6}>
      <section className="mx-auto max-w-[440px]">
        <Card padding={6} elevation="low">
          <form onSubmit={submit}>
            <VStack gap={5}>
              <VStack gap={1}>
                <Heading level={1}>Official sign-in</Heading>
                <Text type="body" color="secondary">The command centre is for grievance-cell staff and department officers. Choose a role to explore it.</Text>
              </VStack>
              <Banner status="warning" title="Demo sign-in" description="There is no real authentication. No password is checked and nothing is sent to a server. A production deployment needs backend authentication and role-based access control." />
              <TextInput label="Display name" value={name} onChange={(v) => setName(v)} />
              <VStack gap={2}>
                <Text type="label">Role</Text>
                <SegmentedControl label="Role" layout="fill" value={role} onChange={(v) => setRole(v as DemoRole)}>
                  <SegmentedControlItem value="admin" label="Administrator" icon={<Icon icon={ShieldCheck} size="sm" />} />
                  <SegmentedControlItem value="officer" label="Department officer" icon={<Icon icon={Building2} size="sm" />} />
                </SegmentedControl>
                <Text type="supporting" color="secondary">{role === 'admin' ? 'All departments, assignment and analytics.' : 'Your department’s queue and workspace.'}</Text>
              </VStack>
              {role === 'officer' && (
                <Selector label="Department" value={dept} onChange={(v) => v && setDept(v as Department)} options={DEPARTMENTS.map((d) => ({ value: d, label: d }))} />
              )}
              <Button type="submit" variant="primary" size="lg" label="Enter command centre (demo)" endContent={<Icon icon={ArrowRight} size="sm" />} />
            </VStack>
          </form>
        </Card>
      </section>
    </Section>
  )
}
