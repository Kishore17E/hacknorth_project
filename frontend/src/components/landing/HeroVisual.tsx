import { motion } from 'framer-motion'
import { DEPARTMENTS } from '../../types/petition'
import { DEPT_META } from '../../utils/meta'

/**
 * Animated illustration of the triage pipeline: petitions flow into the analysis core
 * and are routed to the six departments. Purely decorative (aria-hidden).
 */
const CORE = { x: 280, y: 220 }
const inputs = [70, 145, 220, 295, 370]
const depts = DEPARTMENTS.map((d, i) => ({ d, y: 58 + i * 65 }))

export function HeroVisual() {
  return (
    <div className="relative aspect-[560/440] w-full" aria-hidden>
      <svg viewBox="0 0 560 440" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id="core-glow">
            <stop offset="0" stopColor="var(--cp-ok)" stopOpacity="0.55" />
            <stop offset="1" stopColor="var(--cp-ok)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="in-line" x1="0" x2="1">
            <stop offset="0" stopColor="var(--cp-dim)" stopOpacity="0.05" />
            <stop offset="1" stopColor="var(--cp-ok)" stopOpacity="0.45" />
          </linearGradient>
          {inputs.map((y, i) => (
            <path key={i} id={`in-${i}`} d={`M 74 ${y} C 170 ${y}, 190 ${CORE.y}, ${CORE.x - 34} ${CORE.y}`} />
          ))}
          {depts.map(({ y }, i) => (
            <path key={i} id={`out-${i}`} d={`M ${CORE.x + 34} ${CORE.y} C 380 ${CORE.y}, 390 ${y}, 466 ${y}`} />
          ))}
        </defs>

        {/* connection lines */}
        {inputs.map((_, i) => <use key={i} href={`#in-${i}`} stroke="url(#in-line)" strokeWidth="1.2" fill="none" />)}
        {depts.map(({ d }, i) => <use key={d} href={`#out-${i}`} stroke={DEPT_META[d].color} strokeOpacity="0.28" strokeWidth="1.2" fill="none" />)}

        {/* incoming petitions */}
        {inputs.map((y, i) => (
          <g key={i}>
            <rect x="18" y={y - 13} width="56" height="26" rx="7" className="fill-card stroke-line-2" />
            <rect x="27" y={y - 5} width="28" height="3" rx="1.5" className="fill-muted" opacity=".6" />
            <rect x="27" y={y + 2} width="38" height="3" rx="1.5" className="fill-muted" opacity=".3" />
            <circle r="3" className="fill-fg">
              <animateMotion dur={`${2.6 + i * 0.35}s`} begin={`${i * 0.45}s`} repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.4 0 0.6 1">
                <mpath href={`#in-${i}`} />
              </animateMotion>
              <animate attributeName="opacity" values="0;1;1;0" dur={`${2.6 + i * 0.35}s`} begin={`${i * 0.45}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}

        {/* outgoing, colour-coded by department */}
        {depts.map(({ d }, i) => (
          <circle key={d} r="3.2" fill={DEPT_META[d].color}>
            <animateMotion dur={`${2.2 + (i % 3) * 0.4}s`} begin={`${0.8 + i * 0.37}s`} repeatCount="indefinite" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines="0.4 0 0.6 1">
              <mpath href={`#out-${i}`} />
            </animateMotion>
            <animate attributeName="opacity" values="0;1;1;0" dur={`${2.2 + (i % 3) * 0.4}s`} begin={`${0.8 + i * 0.37}s`} repeatCount="indefinite" />
          </circle>
        ))}

        {/* core */}
        <circle cx={CORE.x} cy={CORE.y} r="92" fill="url(#core-glow)" />
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
          <circle cx={CORE.x} cy={CORE.y} r="62" fill="none" stroke="var(--cp-ok)" strokeOpacity=".35" strokeDasharray="2 7" />
        </motion.g>
        <motion.g style={{ transformBox: 'fill-box', transformOrigin: 'center' }} animate={{ rotate: -360 }} transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}>
          <circle cx={CORE.x} cy={CORE.y} r="48" fill="none" stroke="var(--cp-muted)" strokeOpacity=".5" strokeDasharray="40 14 6 14" />
        </motion.g>
        <circle cx={CORE.x} cy={CORE.y} r="34" className="fill-bg-2 stroke-cyan" strokeOpacity=".7" />
        <path d={`M ${CORE.x - 18} ${CORE.y + 1} h7 l4 -9 l6 18 l4 -11 l3 2 h6`} fill="none" stroke="var(--cp-ok)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <text x={CORE.x} y={CORE.y + 56} textAnchor="middle" className="fill-muted tabular-nums" fontSize="9" letterSpacing="2">AI TRIAGE</text>

        {/* departments */}
        {depts.map(({ d, y }) => (
          <g key={d}>
            <rect x="466" y={y - 15} width="90" height="30" rx="9" className="fill-card" stroke={DEPT_META[d].color} strokeOpacity=".45" />
            <circle cx="481" cy={y} r="4" fill={DEPT_META[d].color} />
            <text x="491" y={y + 3.5} className="fill-fg" fontSize="10.5" fontFamily="Inter">{d}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}
