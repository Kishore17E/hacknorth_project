/** Wordmark: a pulse line drawn in ink on a paper square, then the name. */
export function Logo({ compact, tagline }: { compact?: boolean; tagline?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="8" className="fill-fg" />
        <path d="M5 17h5l3-7 4 13 3-8 2 2h5" fill="none" className="stroke-bg" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[17px] font-semibold">CivicPulse AI</span>
          {tagline && <span className="block text-[12px] text-dim">Team CODENOVA, HackNorth PS 1.3</span>}
        </span>
      )}
    </span>
  )
}
