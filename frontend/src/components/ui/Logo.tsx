/**
 * Grid wordmark: the name on two lines at one size (the first word bold, the second regular),
 * hung beside a Swiss red square exactly two lines tall.
 */
export function Logo({ compact, tagline }: { compact?: boolean; tagline?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span className="grid grid-cols-[auto_auto] items-stretch gap-x-2.5 font-display text-[17px] leading-[0.95]">
        <span aria-hidden className="row-span-2 w-[2.05em] bg-[var(--color-mark)]" />
        <span className="font-bold">CivicPulse</span>
        <span className="font-normal">{compact ? 'AI' : 'AI triage'}</span>
      </span>
      {tagline && <span className="hidden border-l border-current/30 pl-3 text-[12px] leading-tight opacity-75 xl:block">Team CODENOVA<br />HackNorth PS 1.3</span>}
    </span>
  )
}
