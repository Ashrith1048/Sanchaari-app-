import { Link } from 'react-router-dom'

/** The Milestone mark: a roadside milestone with a Highway Yellow cap. Tarmac on light grounds, chalk on dark. */
export function LogoMark({ size = 32, foil, tone }: { size?: number; foil?: boolean; tone?: 'dark' | 'light' }) {
  const body = foil || tone === 'light' ? '#f4f1ea' : tone === 'dark' ? '#17150f' : 'var(--logo-body)'
  return (
    <svg viewBox="0 0 24 30" width={size * 0.8} height={size} aria-hidden>
      <path d="M3 29V12a9 9 0 0 1 18 0v17z" style={{ fill: body }} />
      <path d="M3 13v-1a9 9 0 0 1 18 0v1z" style={{ fill: 'var(--logo-cap)' }} />
    </svg>
  )
}

/** The app icon: the milestone alone, chalk on tarmac. */
export function AppIcon({ size = 48 }: { size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center bg-[#17150f]" style={{ width: size, height: size, borderRadius: size * 0.25 }}>
      <LogoMark size={size * 0.56} tone="light" />
    </span>
  )
}

export function Wordmark({ light, className = '' }: { light?: boolean; className?: string }) {
  return <span className={`font-display text-[27px] lowercase leading-none [font-stretch:115%] ${light ? 'text-sand-50' : 'text-ink-900 dark:text-sand-50'} ${className}`}>sanchaari</span>
}

export function Logo({ light, compact, to }: { light?: boolean; compact?: boolean; to?: string | false }) {
  const inner = (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={30} tone={light ? 'light' : undefined} />
      {!compact && <Wordmark light={light} />}
    </span>
  )
  // Tapping the logo always takes you home.
  if (to === false) return inner
  return <Link to={to ?? '/app'} aria-label="Sanchaari home" className="rounded-xl focus-visible:outline-2">{inner}</Link>
}
