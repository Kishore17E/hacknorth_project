import clsx from 'clsx'
import { ArrowRight, Building2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useSettings } from '../../context/SettingsContext'
import { DEPARTMENTS, type Department, type DemoRole } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'

/** Demo sign-in. There is no backend authentication: this only sets a role for the demo UI. */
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
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-20">
      <div>
        <p className="eyebrow">Command centre</p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Official sign-in</h1>
        <p className="mt-3 text-muted">The command centre is for grievance-cell staff and department officers. Choose a role to explore it.</p>
        <div className="mt-6 flex gap-3 rounded-[10px] border border-med/30 bg-med/10 p-4 text-sm">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-med" />
          <p><span className="font-semibold">Demo sign-in.</span> <span className="text-muted">There is no real authentication. No password is checked and nothing is sent to a server. A production deployment needs backend authentication and role-based access control.</span></p>
        </div>
      </div>
      <form onSubmit={submit} className="panel space-y-5 p-6 sm:p-8">
        <div>
          <label htmlFor="name" className="label">Display name</label>
          <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <fieldset>
          <legend className="label">Role</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {([['admin', 'Administrator', 'All departments, assignment and analytics', ShieldCheck], ['officer', 'Department officer', 'Your department’s queue and workspace', Building2]] as const).map(([v, l, d, Icon]) => (
              <button type="button" key={v} onClick={() => setRole(v)} aria-pressed={role === v}
                className={clsx('rounded-lg border p-4 text-left transition-colors', role === v ? 'border-cyan bg-cyan/10' : 'border-line-2 hover:border-cyan/40')}>
                <Icon className="size-5 text-cyan" />
                <p className="mt-2 text-sm font-semibold">{l}</p>
                <p className="mt-0.5 text-xs text-muted">{d}</p>
              </button>
            ))}
          </div>
        </fieldset>
        {role === 'officer' && (
          <fieldset>
            <legend className="label">Department</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {DEPARTMENTS.map((d) => {
                const M = DEPT_META[d]
                return (
                  <button type="button" key={d} onClick={() => setDept(d)} aria-pressed={dept === d} className={clsx('flex items-center gap-2 rounded-lg border px-3 py-2 text-sm', dept === d ? 'border-cyan bg-cyan/10' : 'border-line-2 text-muted hover:text-fg')}>
                    <M.icon className="size-4" style={{ color: M.color }} />{d}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}
        <button className="btn btn-primary w-full py-3">Enter command centre (demo) <ArrowRight className="size-4" /></button>
      </form>
    </div>
  )
}
