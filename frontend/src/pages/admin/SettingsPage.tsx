import clsx from 'clsx'
import { Accessibility, Bell, Building2, Info, Languages, LayoutDashboard, Moon, Palette, RotateCcw, Save, Sun, SunMoon, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { useState, type ReactNode } from 'react'
import { PageHeader } from '../../components/layout/PageHeader'
import { Panel } from '../../components/ui/Panel'
import { Segmented } from '../../components/ui/Segmented'
import { useConfirm } from '../../context/ConfirmContext'
import { usePetitions } from '../../context/PetitionsContext'
import { useSettings } from '../../context/SettingsContext'
import { useToast } from '../../context/ToastContext'
import { API_BASE_URL, DATA_MODE, ENV_API_BASE_URL, HAS_OVERRIDE, saveConnection, testConnection } from '../../services/config'
import { Database, FlaskConical, Loader2, RefreshCw, Wifi } from 'lucide-react'
import { useEffect } from 'react'
import { DEPARTMENTS } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span><span className="block text-sm font-medium">{label}</span>{hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={clsx('relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-cyan' : 'bg-tint/10')}>
        <span className={clsx('absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-5.5' : 'translate-x-0.5')} />
      </button>
    </label>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm font-medium">{label}</span>{children}</div>
}

export default function SettingsPage() {
  const { settings, update, reset } = useSettings()
  const { i18n } = useTranslation()
  const [url, setUrl] = useState(API_BASE_URL)
  const [test, setTest] = useState<{ ok: boolean; detail: string; ms: number } | null>(null)
  const [testing, setTesting] = useState(false)
  useEffect(() => { if (window.location.hash === '#connection') document.getElementById('connection')?.scrollIntoView({ behavior: 'smooth' }) }, [])
  const runTest = async () => { setTesting(true); setTest(await testConnection(url)); setTesting(false) }
  const { connection } = usePetitions()
  const toast = useToast()
  const confirm = useConfirm()
  const [profile, setProfile] = useState({ name: settings.name, role: settings.role, email: settings.email })
  const dirty = profile.name !== settings.name || profile.role !== settings.role || profile.email !== settings.email
  const profileValid = profile.name.trim().length > 1 && /\S+@\S+\.\S+/.test(profile.email)

  const saveProfile = () => {
    update({ name: profile.name.trim(), role: profile.role.trim(), email: profile.email.trim() })
    toast('success', 'Profile saved')
  }
  const set = <K extends keyof typeof settings>(k: K, v: (typeof settings)[K], msg = 'Preference saved') => {
    update({ [k]: v } as Partial<typeof settings>)
    toast('success', msg)
  }

  return (
    <div>
      <PageHeader eyebrow="Platform preferences & integration" title="Settings & FastAPI connection" description="Preferences are saved in this browser. They never change petition data."
        actions={<button className="btn btn-ghost btn-sm" onClick={async () => { if (await confirm({ title: 'Reset all preferences?', body: 'Profile, theme, notifications and dashboard preferences return to their defaults.', confirmLabel: 'Reset', danger: true })) { reset(); setProfile({ name: 'Demo Officer', role: 'Grievance Cell Officer', email: 'officer@demo.civicpulse' }); toast('info', 'Preferences reset') } }}><RotateCcw className="size-3.5" /> Reset to defaults</button>} />

      <section id="connection" className="panel mb-6 scroll-mt-24 p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <div className="grid size-11 place-items-center rounded-xl bg-cyan/10 text-cyan"><Database className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold">Data mode & FastAPI backend</h2>
            <p className="text-sm text-muted">Switch between standalone demo mode and your teammate’s Python FastAPI server. Saved in this browser; the app reloads.</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => DATA_MODE !== 'mock' && saveConnection({ mode: 'mock' })} aria-pressed={DATA_MODE === 'mock'} className={clsx('btn btn-sm', DATA_MODE === 'mock' ? 'border border-med/50 bg-med/15 text-med' : 'btn-ghost')}><FlaskConical className="size-3.5" /> Mock mode (demo)</button>
            <button onClick={() => DATA_MODE !== 'api' && saveConnection({ mode: 'api', url })} aria-pressed={DATA_MODE === 'api'} className={clsx('btn btn-sm', DATA_MODE === 'api' ? 'border border-ok/50 bg-ok/15 text-ok' : 'btn-ghost')}><Wifi className="size-3.5" /> Live API mode</button>
          </div>
        </div>
        <label htmlFor="apiurl" className="label mt-5">FastAPI base URL (VITE_API_BASE_URL)</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input id="apiurl" className="field font-mono" value={url} onChange={(e) => { setUrl(e.target.value); setTest(null) }} placeholder="http://192.168.1.20:8000" />
          <button onClick={() => saveConnection({ url: url.trim() })} disabled={!url.trim() || url.trim() === API_BASE_URL} className="btn btn-ghost">Save URL</button>
          <button onClick={runTest} disabled={!url.trim() || testing} className="btn btn-primary">{testing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}Test connection</button>
        </div>
        <div className="mt-3 rounded-xl border border-line bg-bg-2/60 px-4 py-3 text-sm">
          <span className="text-muted">Status: </span>
          <span className="font-medium">{DATA_MODE === 'mock' ? 'Running in standalone demo mode' : `Live API mode → ${API_BASE_URL} (${connection})`}</span>
          {test && <p className={clsx('mt-1 text-xs', test.ok ? 'text-ok' : 'text-crit')}>{test.ok ? '✓ Reachable' : '✕ Not reachable'}: {test.detail} · {test.ms} ms</p>}
          {HAS_OVERRIDE && <p className="mt-1 text-xs text-dim">Overriding .env (default {ENV_API_BASE_URL}). <button onClick={() => saveConnection(null)} className="text-cyan hover:underline">Reset to .env</button></p>}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="User profile" icon={<User className="size-4 text-cyan" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="name">Name</label><input id="name" className="field" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} /></div>
            <div><label className="label" htmlFor="role">Role</label><input id="role" className="field" value={profile.role} onChange={(e) => setProfile({ ...profile, role: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
              {!profileValid && <p className="mt-1.5 text-xs text-crit">Enter a name and a valid email.</p>}</div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-dim">Your name is recorded as the author of review decisions and notes.</p>
            <button className="btn btn-primary btn-sm" disabled={!dirty || !profileValid} onClick={saveProfile}><Save className="size-3.5" /> Save profile</button>
          </div>
        </Panel>

        <Panel title="Notification preferences" icon={<Bell className="size-4 text-cyan" />} bodyClass="px-5 py-2 divide-y divide-line">
          <Toggle label="Status update confirmations" hint="Show a confirmation toast when you change a petition’s status." checked={settings.notifyStatus} onChange={(v) => set('notifyStatus', v)} />
          <Toggle label="Critical petition alerts" hint="Highlight open critical petitions in the sidebar." checked={settings.notifyCritical} onChange={(v) => set('notifyCritical', v)} />
          <Toggle label="Duplicate detection notices" hint="Show the ‘may describe the same incident’ banner on petitions." checked={settings.notifyDuplicates} onChange={(v) => set('notifyDuplicates', v)} />
        </Panel>

        <Panel title="Dashboard preferences" icon={<LayoutDashboard className="size-4 text-cyan" />} bodyClass="px-5 py-2 divide-y divide-line">
          <Row label="Default date range"><Segmented label="Default date range" value={settings.defaultRange} onChange={(v) => set('defaultRange', v)} options={[{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }]} /></Row>
          <Row label="Table density"><Segmented label="Table density" value={settings.density} onChange={(v) => set('density', v)} options={[{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }]} /></Row>
        </Panel>

        <Panel title="Theme" icon={<Palette className="size-4 text-cyan" />} bodyClass="px-5 py-2 divide-y divide-line">
          <Row label="Appearance">
            <div className="flex flex-wrap gap-2">
              {([['auto', 'Auto', SunMoon, 'Civic light theme'], ['light', 'Light', Sun, ''], ['dark', 'Dark', Moon, '']] as const).map(([v, l, Icon, hint]) => (
                <button key={v} onClick={() => set('theme', v, 'Theme updated')} aria-pressed={settings.theme === v} title={hint}
                  className={clsx('flex items-center gap-2 rounded-xl border px-3 py-2 text-sm', settings.theme === v ? 'border-cyan/60 bg-cyan/10' : 'border-line-2 text-muted hover:text-fg')}><Icon className="size-4" />{l}</button>
              ))}
            </div>
          </Row>
          <p className="py-2 text-xs text-dim">Auto uses the light civic theme across the portal and command centre. Choose Dark for a low-light console.</p>
          <Row label="Map style"><Segmented label="Map style" value={settings.mapStyle} onChange={(v) => set('mapStyle', v, 'Map style updated')} options={[{ value: 'streets', label: 'Streets' }, { value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }, { value: 'auto', label: 'Auto' }]} /></Row>
        </Panel>

        <Panel title="Language" icon={<Languages className="size-4 text-cyan" />} subtitle="Interface language. Complaint text is always shown as the citizen wrote it.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LANGUAGES.map((l) => (
              <button key={l.code} onClick={() => { void setLanguage(l.code); toast('success', l.native) }} aria-pressed={i18n.language === l.code}
                className={clsx('rounded-xl border px-3 py-2 text-left text-sm', i18n.language === l.code ? 'border-cyan/60 bg-cyan/10' : 'border-line-2 hover:border-cyan/40')}>
                <span className="block font-medium" lang={l.code}>{l.native}</span>
                <span className="text-[11px] text-dim">{l.english}{l.coverage === 'partial' ? ' · partial' : ''}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-dim">Tamil and Hindi cover the full citizen portal; other languages cover navigation, actions, form steps and statuses, with English for the rest. Translations are drafts and should be reviewed by native speakers.</p>
        </Panel>

        <Panel title="Accessibility" icon={<Accessibility className="size-4 text-cyan" />} bodyClass="px-5 py-2 divide-y divide-line">
          <Row label="Text size"><Segmented label="Text size" value={settings.fontScale} onChange={(v) => set('fontScale', v)} options={[{ value: 100, label: 'Default' }, { value: 112, label: 'Large' }, { value: 125, label: 'Larger' }]} /></Row>
          <Toggle label="High contrast" hint="Stronger text and borders." checked={settings.highContrast} onChange={(v) => set('highContrast', v)} />
          <Toggle label="Underline links" hint="Makes links easier to spot." checked={settings.underlineLinks} onChange={(v) => set('underlineLinks', v)} />
          <Toggle label="Reduce motion" hint="Turn off animations and transitions." checked={settings.reduceMotion} onChange={(v) => set('reduceMotion', v)} />
        </Panel>

        <Panel title="Department preferences" icon={<Building2 className="size-4 text-cyan" />} subtitle="Your departments pre-filter the dashboard and enable the ‘My departments’ filter on Petitions.">
          <div className="flex flex-wrap gap-2">
            {DEPARTMENTS.map((d) => {
              const on = settings.myDepartments.includes(d)
              const m = DEPT_META[d]
              return (
                <button key={d} aria-pressed={on} onClick={() => set('myDepartments', on ? settings.myDepartments.filter((x) => x !== d) : [...settings.myDepartments, d], 'Departments updated')}
                  className={clsx('inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm', on ? 'border-transparent text-white' : 'border-line-2 text-muted hover:text-fg')} style={on ? { background: m.color } : undefined}>
                  <m.icon className="size-4" />{d}
                </button>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-dim">{settings.myDepartments.length ? `${settings.myDepartments.length} selected.` : 'None selected: you see all departments.'}</p>
        </Panel>

        <Panel title="About CivicPulse AI" icon={<Info className="size-4 text-cyan" />}>
          <p className="text-sm leading-relaxed text-muted">CivicPulse AI is a petition triage engine for citizen grievances (HackNorth: Polar Edition, Track 1, PS 1.3). It classifies petitions into six departments, assigns and explains urgency, writes one-line summaries and detects duplicates, with every decision left to officials.</p>
          <dl className="mt-4 grid grid-cols-[130px_1fr] gap-y-2 text-sm">
            <dt className="text-dim">Data mode</dt><dd>{DATA_MODE === 'mock' ? 'Demo (synthetic data)' : 'Live API'}</dd>
            <dt className="text-dim">Backend URL</dt><dd className="font-mono text-xs break-all">{API_BASE_URL}</dd>
            <dt className="text-dim">Connection</dt><dd className="capitalize">{connection}</dd>
            <dt className="text-dim">Sign-in</dt><dd>Demo only ({settings.demoRole === 'admin' ? 'Administrator' : `${settings.demoDepartment} officer`}). No real authentication.</dd>
            <dt className="text-dim">Team</dt><dd>CODENOVA</dd>
            <dt className="text-dim">Frontend</dt><dd>React, TypeScript, Vite, Tailwind CSS, Recharts, Leaflet + leaflet.heat, Framer Motion, i18next</dd>
          </dl>
        </Panel>
      </div>
    </div>
  )
}
