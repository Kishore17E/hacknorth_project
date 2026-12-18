export function Logo({ compact }: { compact?: boolean; tagline?: boolean }) {
  return <span className="civic-logo">
    <svg viewBox="0 0 42 42" width="38" height="38" fill="none" aria-hidden>
      <path fill="currentColor" d="M3 18a18 18 0 0 1 36 0c0 9-7 15-18 23C10 33 3 27 3 18Z"/>
      <path className="pulse-line" d="M8 20h7l4-10 5 16 4-9 2 3h4" stroke="var(--cp-on-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    {!compact && <span>Civic<span>Pulse</span></span>}
  </span>
}
