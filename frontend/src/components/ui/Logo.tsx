/** Wordmark: a ward-map pin with a tick, set beside the name in condensed Anek. */
export function Logo({ compact }: { compact?: boolean; tagline?: boolean }) {
  return <span className="civic-logo">
    <svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden>
      <path fill="currentColor" d="M16 2C9.4 2 4 7.2 4 13.7 4 22 16 30 16 30s12-8 12-16.3C28 7.2 22.6 2 16 2Z" />
      <path d="m10.5 14 3.8 3.8 7.2-7.6" stroke="var(--cp-card)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
    {!compact && <span>CivicPulse</span>}
  </span>
}
