export function Logo({ compact, tagline }: { compact?: boolean; tagline?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-cyan" />
        <path d="M5 17h5l3-7 4 13 3-8 2 2h5" fill="none" className="stroke-on-accent" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[17px] font-bold tracking-tight">CivicPulse <span className="text-cyan">AI</span></span>
          {tagline && <span className="block text-[10.5px] text-dim">CODENOVA · HackNorth PS 1.3</span>}
        </span>
      )}
    </span>
  )
}
