import { AlertOctagon, CheckCircle2, Clock, FileText, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SampleTag } from '../components/common/Badges'
import { PageHeader } from '../components/common/PageHeader'
import { StatCard } from '../components/common/StatCard'
import { ErrorState, LoadingState } from '../components/common/States'
import { DepartmentChart } from '../components/dashboard/DepartmentChart'
import { RecentComplaints } from '../components/dashboard/RecentComplaints'
import { RepeatHotspots } from '../components/dashboard/RepeatHotspots'
import { UrgencyChart } from '../components/dashboard/UrgencyChart'
import { useAsync } from '../hooks/useAsync'
import { USE_MOCK } from '../services/api'
import { complaintService } from '../services/complaintService'

function Panel({ title, subtitle, action, children, flush }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; flush?: boolean }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            {title} {USE_MOCK && <SampleTag />}
          </h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className={flush ? '' : 'p-5'}>{children}</div>
    </section>
  )
}

export default function Dashboard() {
  const { data, loading, error, reload } = useAsync(async () => {
    const [stats, complaints] = await Promise.all([complaintService.stats(), complaintService.list()])
    const recent = [...complaints].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6)
    return { stats, recent }
  })

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Grievance overview"
        description="Live picture of incoming citizen complaints, priorities and recurring problems."
        actions={
          <Link to="/submit" className="btn btn-primary">
            <Plus className="size-4" /> New complaint
          </Link>
        }
      />

      {loading && !data ? (
        <LoadingState label="Loading dashboard…" />
      ) : error ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total complaints" value={data.stats.total} icon={FileText} tone="slate" />
            <StatCard label="Pending review" value={data.stats.pending} icon={Clock} tone="amber" />
            <StatCard label="High priority" value={data.stats.high_priority} icon={AlertOctagon} tone="red" />
            <StatCard label="Resolved" value={data.stats.resolved} icon={CheckCircle2} tone="green" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Panel title="Complaints by department">
                <DepartmentChart data={data.stats.by_department} />
              </Panel>
            </div>
            <Panel title="Urgency distribution">
              <UrgencyChart data={data.stats.by_urgency} />
            </Panel>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Panel
                title="Recent complaints"
                flush
                action={
                  <Link to="/complaints" className="text-xs font-medium text-brand-700 hover:underline">
                    View all
                  </Link>
                }
              >
                <RecentComplaints items={data.recent} />
              </Panel>
            </div>
            <Panel title="Recurring problem hotspots" subtitle="Localities with 3+ related complaints in one department" flush>
              <RepeatHotspots data={data.stats.repeat_hotspots} />
            </Panel>
          </div>
        </div>
      ) : null}
    </div>
  )
}
