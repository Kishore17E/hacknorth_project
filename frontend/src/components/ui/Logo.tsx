export function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden>
        <defs>
          <linearGradient id="cp-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#53E0D0" /><stop offset="1" stopColor="#579BFF" /></linearGradient>
        </defs>
        <rect width="32" height="32" rx="9" fill="#0B1929" stroke="rgba(146,164,184,.25)" />
        <path d="M5 17h5l3-7 4 13 3-8 2 2h5" fill="none" stroke="url(#cp-g)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!compact && (
        <span className="leading-none">
          <span className="font-display text-[17px] font-semibold tracking-tight">CivicPulse</span>
          <span className="ml-1 rounded bg-cyan/15 px-1 py-0.5 align-middle font-mono text-[10px] font-medium text-cyan">AI</span>
        </span>
      )}
    </span>
  )
}
