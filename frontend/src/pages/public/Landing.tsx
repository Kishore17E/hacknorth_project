import { Check, ChevronRight, Search } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { TourButton } from '../../components/tour/DemoTour'
import { StatusBadge } from '../../components/ui/Badges'
import { usePetitions } from '../../context/PetitionsContext'
import { setLanguage } from '../../i18n'
import { LANGUAGES } from '../../i18n/languages'
import { IS_MOCK } from '../../services/config'
import { DEPARTMENTS } from '../../types/petition'
import { isOpen, officialDepartment } from '../../utils/analytics'
import { DEPT_META } from '../../utils/meta'
import { timeAgo } from '../../utils/format'

/** "Report a problem" as each locale file already words it (landing.ctaReport). */
const REPORT_IN: Record<string, string> = {
  en: 'Report a problem',
  ta: 'புகார் அளி',
  hi: 'शिकायत दर्ज करें',
  te: 'ఫిర్యాదు చేయండి',
  ml: 'പരാതി നൽകുക',
  kn: 'ದೂರು ನೀಡಿ',
  bn: 'অভিযোগ জানান',
  mr: 'तक्रार नोंदवा',
  gu: 'ફરિયાદ નોંધાવો',
  pa: 'ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰੋ',
  ur: 'شکایت درج کریں',
}

const WEEK = 7 * 24 * 3600 * 1000

export default function Landing() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const { allPetitions: petitions, loading } = usePetitions()
  const [ref, setRef] = useState('')
  const english = i18n.language.startsWith('en')

  const figures = useMemo(() => {
    const now = Date.now()
    return {
      week: petitions.filter((p) => now - new Date(p.created_at).getTime() < WEEK).length,
      open: petitions.filter(isOpen).length,
      resolved: petitions.filter((p) => !isOpen(p)).length,
    }
  }, [petitions])
  const recent = useMemo(() => [...petitions].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4), [petitions])
  const fixedAt = (p: (typeof petitions)[number]) => p.resolved_at ?? p.updated_at ?? p.created_at
  const fixed = useMemo(() => petitions.filter((p) => p.status === 'Resolved' || p.status === 'Closed')
    .sort((a, b) => fixedAt(b).localeCompare(fixedAt(a))).slice(0, 3), [petitions])

  const track = (e: FormEvent) => {
    e.preventDefault()
    const code = ref.trim().toUpperCase()
    navigate(code ? `/track/${encodeURIComponent(code)}` : '/track')
  }
  const startIn = async (code: string) => {
    await setLanguage(code)
    navigate('/submit')
  }

  return <div>
    <section className="city-shell front" data-tour="hero">
      <div>
        <h1>{english ? 'Report a problem on your street.' : t('landing.ctaReport')}</h1>
        <p className="front-lead">{english
          ? 'A broken water line, a dark streetlight, garbage left for days. Tell us in your own language and we send it to the department that fixes it. You get a reference number to follow it up.'
          : t('landing.lead')}</p>
        <div className="front-actions">
          <Link to="/submit" className="btn btn-primary">{english ? 'Start your report' : t('landing.ctaReport')}</Link>
          <TourButton className="btn btn-ghost" label={english ? 'See how it works' : t('landing.tour')} />
        </div>
      </div>

      <div className="front-side">
      {fixed.length > 0 && <section className="fixed-list" aria-labelledby="fixed-title">
        <h2 id="fixed-title">{english ? 'Recently fixed' : t('status.Resolved')}</h2>
        <ul>
          {fixed.map((p) => {
            const dept = officialDepartment(p)
            return <li key={p.reference_code}>
              <Check size={16} strokeWidth={2.4} aria-hidden />
              <div>
                <p dir="auto">{p.summary}</p>
                <small>{[p.location_name?.split(',')[0], dept && t('dept.' + dept), timeAgo(fixedAt(p))].filter(Boolean).join(', ')}</small>
              </div>
            </li>
          })}
        </ul>
      </section>}
      <aside className="track-box" aria-labelledby="track-title">
        <h2 id="track-title">{english ? 'Already reported?' : t('landing.ctaTrack')}</h2>
        <p>{english ? 'Enter the reference number from your receipt.' : t('track.placeholder')}</p>
        <form onSubmit={track}>
          <label htmlFor="front-ref" className="sr-only">Reference number</label>
          <input id="front-ref" value={ref} onChange={(e) => setRef(e.target.value)} className="field" placeholder="CP-0000" autoComplete="off" spellCheck={false} />
          <button type="submit" className="btn btn-ghost"><Search size={16} />{english ? 'Track' : t('landing.ctaTrack')}</button>
        </form>
        <dl className="city-figures">
          <div><dt>{english ? 'Reported this week' : t('landing.stat1')}</dt><dd>{loading ? '–' : figures.week}</dd></div>
          <div><dt>{english ? 'Being worked on' : t('status.Under Review')}</dt><dd>{loading ? '–' : figures.open}</dd></div>
          <div><dt>{english ? 'Fixed' : t('status.Resolved')}</dt><dd>{loading ? '–' : figures.resolved}</dd></div>
        </dl>
        <p className="mt-3 text-[13px] text-dim">{IS_MOCK ? t('landing.statsNote') : t('landing.statsLive')}</p>
      </aside>
      </div>
    </section>

    <section className="scripts" aria-labelledby="scripts-title">
      <div className="city-shell scripts-inner">
        <p id="scripts-title">{english ? 'Write in the language you think in. Pick one to start.' : t('landing.c6d')}</p>
        <ul>
          {LANGUAGES.map((l) => (
            <li key={l.code} lang={l.code} dir={l.dir}>
              <button type="button" onClick={() => void startIn(l.code)} aria-current={i18n.language === l.code ? 'true' : undefined}>
                <span>{REPORT_IN[l.code]}</span>
                <span lang="en" dir="ltr">{l.english}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>

    <section className="city-shell front-section" aria-labelledby="problems-title">
      <h2 id="problems-title">{english ? 'What is the problem about?' : t('landing.deptTitle')}</h2>
      <div className="problem-list">
        {DEPARTMENTS.map((d) => {
          const Icon = DEPT_META[d].icon
          return <Link key={d} to={'/submit?department=' + d}>
            <Icon size={20} strokeWidth={1.8} aria-hidden />
            <span><strong>{t('dept.' + d)}</strong><small>{t('deptBlurb.' + d)}</small></span>
            <ChevronRight size={18} className="rtl-flip" aria-hidden />
          </Link>
        })}
      </div>
      <p className="mt-4 text-[15px] text-muted">{english ? 'Not sure which one? ' : ''}<Link to="/submit" className="font-semibold text-cyan underline underline-offset-2">{english ? 'Describe it and we will suggest a department.' : t('deptBlurb.unknown')}</Link></p>
    </section>

    <section className="city-shell front-section front-split">
      <div>
        <h2>{english ? 'What happens after you report' : t('landing.stepsTitle')}</h2>
        <ol className="steps">
          {english ? <>
            <li><h3>You get a reference number</h3><p>Keep it. It is the only thing you need to follow up, no account required.</p></li>
            <li><h3>It goes to the right desk</h3><p>The department and urgency are suggested from what you wrote. Danger to life is flagged first.</p></li>
            <li><h3>An officer checks it</h3><p>A person confirms the department, assigns a field team and can merge it with reports of the same problem nearby.</p></li>
            <li><h3>You say whether it was fixed</h3><p>If it is not fixed, reopen it from the tracking page and it goes back to the top of the queue.</p></li>
          </> : [1, 2, 3, 4].map((i) => <li key={i}><h3>{t(`landing.s${i}t`)}</h3><p>{t(`landing.s${i}d`)}</p></li>)}
        </ol>
      </div>
      <div>
        <h2>{english ? 'Recently reported' : t('landing.recentTitle')}</h2>
        <ul className="mt-5 border-t border-line">
          {recent.map((p) => <li key={p.reference_code} className="border-b border-line py-4">
            <div className="flex items-start justify-between gap-3">
              <p className="line-clamp-2 text-[16px] font-medium" dir="auto">{p.summary}</p>
              <StatusBadge status={p.status} />
            </div>
            <p className="mt-1 text-[14px] text-muted">{p.location_name}, {timeAgo(p.created_at)}</p>
          </li>)}
        </ul>
        {!loading && !petitions.length && <p className="my-6 text-muted">No reports yet.</p>}
        <Link to="/transparency" className="mt-4 inline-block text-[15px] font-semibold text-cyan underline underline-offset-2">{english ? 'See figures for the whole city' : t('nav.transparency')}</Link>
      </div>
    </section>
  </div>
}
