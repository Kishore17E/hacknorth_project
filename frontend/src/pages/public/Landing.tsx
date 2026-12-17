import { motion } from 'framer-motion'
import { ArrowRight, BrainCircuit, ClipboardCheck, FileText, Gauge, GitMerge, MapPin, MessageSquare, ScanSearch, Send, ShieldCheck, Sparkles, UserCheck } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { HeroVisual } from '../../components/landing/HeroVisual'
import { AnimatedNumber } from '../../components/ui/AnimatedNumber'
import { DemoTag, UrgencyBadge } from '../../components/ui/Badges'
import { Skeleton } from '../../components/ui/States'
import { usePetitions } from '../../context/PetitionsContext'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS } from '../../types/petition'
import { byDepartment, hotspots, overview } from '../../utils/analytics'
import { DEPT_META } from '../../utils/meta'

const fade = { initial: { opacity: 0, y: 16 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.5 } }

const WORKFLOW = [
  { icon: Send, title: 'Submit', text: 'Citizen describes the problem in plain language.' },
  { icon: BrainCircuit, title: 'Classify', text: 'Routed to one of six departments, with confidence.' },
  { icon: Gauge, title: 'Prioritise', text: 'Urgency level assigned: Critical to Low.' },
  { icon: MessageSquare, title: 'Explain', text: 'A reason for the urgency, plus a one-line summary.' },
  { icon: GitMerge, title: 'Connect', text: 'Similar or duplicate petitions are linked.' },
  { icon: UserCheck, title: 'Decide', text: 'An official reviews, confirms and acts.' },
]

const FEATURES = [
  { icon: BrainCircuit, title: 'Department classification', text: 'Every petition is routed to Water, Roads, Electricity, Sanitation, Health or Police, with a confidence score.' },
  { icon: Gauge, title: 'Explained urgency', text: 'Critical, High, Medium or Low, always with a human-readable reason officials can check.' },
  { icon: FileText, title: 'One-line summaries', text: 'Long complaints condensed into a single line, so queues can be scanned in seconds.' },
  { icon: ScanSearch, title: 'Duplicate detection', text: 'Semantically similar petitions are grouped, revealing one incident reported many times.' },
  { icon: MapPin, title: 'Geographic intelligence', text: 'Hotspots appear on the map where complaints cluster, pointing to root causes.' },
  { icon: ShieldCheck, title: 'Human in the loop', text: 'AI suggests; officials decide. Every override is recorded separately from the AI output.' },
]

function AnalysisCard() {
  const rows = [
    { k: 'Department', v: <span className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: DEPT_META.Water.color }} />Water <span className="text-dim">· 91%</span></span> },
    { k: 'Urgency', v: <UrgencyBadge urgency="High" /> },
    { k: 'Why', v: <span className="text-muted">Ongoing loss of treated water at a busy public place.</span> },
    { k: 'Similar', v: <span className="text-cyan">2 related petitions · 87% match</span> },
  ]
  return (
    <motion.div initial={{ opacity: 0, y: 20, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: 0.5, duration: 0.6 }}
      className="panel-solid w-[min(340px,90vw)] p-4 shadow-2xl shadow-black/60">
      <div className="mb-3 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-medium text-cyan"><Sparkles className="size-3.5" /> AI analysis</span>
        <span className="font-mono text-[10px] text-dim">ILLUSTRATIVE EXAMPLE</span>
      </div>
      <p className="text-sm leading-snug">“A water pipe is leaking near Central Bus Stand.”</p>
      <dl className="mt-3 space-y-2 border-t border-line pt-3 text-xs">
        {rows.map((r, i) => (
          <motion.div key={r.k} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 + i * 0.18 }} className="grid grid-cols-[72px_1fr] items-center gap-2">
            <dt className="text-dim">{r.k}</dt>
            <dd>{r.v}</dd>
          </motion.div>
        ))}
      </dl>
    </motion.div>
  )
}

export default function Landing() {
  const { petitions, loading } = usePetitions()
  const stats = useMemo(() => {
    const o = overview(petitions)
    return [
      { label: 'Petitions analysed', value: o.total },
      { label: 'Critical cases flagged', value: petitions.filter((p) => p.urgency === 'Critical').length },
      { label: 'Linked to similar petitions', value: o.duplicates },
      { label: 'Repeat-complaint hotspots', value: hotspots(petitions).length },
    ]
  }, [petitions])
  const deptCounts = useMemo(() => Object.fromEntries(byDepartment(petitions).map((d) => [d.department, d.total])), [petitions])

  return (
    <div className="overflow-x-clip">
      {/* HERO */}
      <section className="relative">
        <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-cyan/10 blur-[120px]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-16 lg:pb-24">
          <div>
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="eyebrow inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/5 px-3 py-1">
              <span className="relative flex size-1.5"><span className="absolute size-full animate-ping rounded-full bg-cyan" /><span className="relative size-1.5 rounded-full bg-cyan" /></span>
              Petition triage engine for citizen grievances
            </motion.p>
            <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="mt-5 text-4xl leading-[1.05] font-semibold sm:text-5xl lg:text-[58px]">
              Every grievance <span className="text-gradient">deserves to be heard.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              Government offices receive thousands of complaints and read them one by one. CivicPulse AI sorts each petition by department and urgency, explains why, summarises it,
              and links repeat reports, so officials can act on what matters first.
            </motion.p>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }} className="mt-8 flex flex-wrap gap-3">
              <Link to="/submit" className="btn btn-primary px-5 py-3">Submit a Petition <ArrowRight className="size-4" /></Link>
              <Link to="/admin" className="btn btn-ghost px-5 py-3">Explore Intelligence Dashboard</Link>
            </motion.div>
            <p className="mt-4 text-xs text-dim">Already submitted? <Link to="/track" className="text-cyan hover:underline">Track your petition</Link></p>
          </div>
          <div className="relative">
            <div className="panel relative overflow-hidden p-4 sm:p-6">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-widest text-dim">
                <span>PETITION FLOW</span>
                <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-cyan" /> ANIMATED ILLUSTRATION</span>
              </div>
              <HeroVisual />
            </div>
            <div className="mt-4 flex justify-center lg:absolute lg:-bottom-16 lg:-left-14 lg:mt-0">
              <AnalysisCard />
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-line bg-bg-2/50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <div className="mb-4 flex items-center gap-2">
            {IS_MOCK ? <DemoTag label="Demo dataset" /> : <span className="kicker">Live from the backend</span>}
            <span className="text-xs text-dim">{IS_MOCK ? 'Figures computed from the synthetic petitions in this demo, not real-world results.' : 'Figures computed from petitions currently in the system.'}</span>
          </div>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="font-display text-3xl font-semibold tabular-nums sm:text-4xl">{loading && !petitions.length ? <Skeleton className="h-9 w-20" /> : <AnimatedNumber value={s.value} />}</div>
                <p className="mt-1 text-sm text-muted">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <motion.div {...fade} className="max-w-2xl">
          <p className="eyebrow">How a petition is triaged</p>
          <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">From complaint to decision in six steps</h2>
        </motion.div>
        <div className="relative mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="absolute top-7 right-[8%] left-[8%] hidden h-px bg-gradient-to-r from-transparent via-cyan/40 to-transparent lg:block" />
          {WORKFLOW.map((s, i) => (
            <motion.div key={s.title} {...fade} transition={{ delay: i * 0.07, duration: 0.45 }} className="relative">
              <div className="relative z-10 grid size-14 place-items-center rounded-2xl border border-line-2 bg-card text-cyan shadow-lg shadow-black/30">
                <s.icon className="size-5" />
                <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-bg font-mono text-[10px] text-muted ring-1 ring-line-2">{i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <motion.div {...fade} className="max-w-2xl">
          <p className="eyebrow">Capabilities</p>
          <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Built for the people who read every complaint</h2>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fade} transition={{ delay: (i % 3) * 0.07, duration: 0.45 }} className="panel group p-6 transition-colors hover:border-cyan/30">
              <div className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan/20 to-azure/10 text-cyan ring-1 ring-cyan/25"><f.icon className="size-5" /></div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* DEPARTMENTS */}
      <section className="border-y border-line bg-bg-2/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <motion.div {...fade} className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="eyebrow">Six departments</p>
              <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Every petition finds the right desk</h2>
            </div>
            {IS_MOCK && <DemoTag label="Counts: demo dataset" />}
          </motion.div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPARTMENTS.map((d, i) => {
              const m = DEPT_META[d]
              return (
                <motion.div key={d} {...fade} transition={{ delay: (i % 3) * 0.07, duration: 0.45 }} className="panel relative overflow-hidden p-5">
                  <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${m.color}, transparent)` }} />
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl" style={{ background: `${m.color}1a`, color: m.color }}><m.icon className="size-5" /></span>
                    <span className="text-right">
                      <span className="block font-display text-2xl font-semibold tabular-nums">{deptCounts[d] ?? 0}</span>
                      <span className="text-[11px] text-dim">petitions</span>
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{d}</h3>
                  <p className="mt-1 text-sm text-muted">{m.blurb}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <motion.div {...fade} className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Two experiences, one source of truth</h2>
        </motion.div>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {[
            { who: 'For citizens', icon: Send, steps: ['Describe the problem and pin the location.', 'Get a reference number instantly.', 'Follow every status change on the tracking page.'], cta: { to: '/submit', label: 'Submit a petition' } },
            { who: 'For officials', icon: ClipboardCheck, steps: ['See urgent and repeated problems first on the dashboard.', 'Review the AI recommendation and similar petitions.', 'Confirm, override and update status. Every decision stays human.'], cta: { to: '/admin', label: 'Open the dashboard' } },
          ].map((c) => (
            <motion.div key={c.who} {...fade} className="panel p-6 sm:p-8">
              <div className="flex items-center gap-3"><c.icon className="size-5 text-cyan" /><h3 className="text-xl font-semibold">{c.who}</h3></div>
              <ol className="mt-6 space-y-4">
                {c.steps.map((s, i) => (
                  <li key={s} className="flex gap-4">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line-2 font-mono text-xs text-cyan">{i + 1}</span>
                    <span className="pt-0.5 text-muted">{s}</span>
                  </li>
                ))}
              </ol>
              <Link to={c.cta.to} className="btn btn-ghost mt-7">{c.cta.label} <ArrowRight className="size-4" /></Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <motion.div {...fade} className="panel relative overflow-hidden p-8 text-center sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(83,224,208,0.14),transparent_65%)]" />
          <h2 className="relative text-3xl font-semibold sm:text-4xl">Have a problem in your area?</h2>
          <p className="relative mx-auto mt-3 max-w-xl text-muted">It takes about a minute. You’ll get a reference number to follow your petition until it’s resolved.</p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/submit" className="btn btn-primary px-5 py-3">Submit a Petition <ArrowRight className="size-4" /></Link>
            <Link to="/track" className="btn btn-ghost px-5 py-3">Track a petition</Link>
          </div>
        </motion.div>
      </section>
    </div>
  )
}
