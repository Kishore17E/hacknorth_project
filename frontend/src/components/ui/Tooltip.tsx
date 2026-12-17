import type { ReactNode } from 'react'

/** Lightweight CSS tooltip, shown on hover and keyboard focus. */
export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-56 -translate-x-1/2 rounded-lg border border-line-2 bg-[#0b1929] px-2.5 py-1.5 text-xs leading-snug text-fg hidden shadow-xl group-focus-within/tt:block group-hover/tt:block">
        {content}
      </span>
    </span>
  )
}
