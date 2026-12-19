import { Link } from 'react-router-dom'

/** Placeholder mark until the brand and mascot are picked. Colours come from the theme variables. */
export function LogoMark({ size = 32, foil }: { size?: number; foil?: boolean }) {
  const fg = foil ? 'var(--accent-500)' : 'var(--logo-fg)'
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden>
      <rect width="64" height="64" rx="18" style={{ fill: foil ? 'transparent' : 'var(--logo-bg)' }} />
      <path d="M13 41c8-15 14-21 19-21s11 6 19 21" fill="none" style={{ stroke: fg }} strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="20" r="5" style={{ fill: fg }} />
    </svg>
  )
}

export function Logo({ light, compact, to }: { light?: boolean; compact?: boolean; to?: string | false }) {
  const inner = (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      {!compact && <span className={`font-display text-[26px] leading-none ${light ? 'text-white' : 'text-ink-900 dark:text-sand-50'}`}>Sanchaari</span>}
    </span>
  )
  // Tapping the logo always takes you home.
  if (to === false) return inner
  return <Link to={to ?? '/app'} aria-label="Sanchaari home" className="rounded-xl focus-visible:outline-2">{inner}</Link>
}
