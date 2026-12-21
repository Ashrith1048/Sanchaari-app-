import { Link } from 'react-router-dom'

/**
  The Sanchaari mark: a stick traveller with a Highway Yellow rucksack and a walking stick (logo option 1).
  Tarmac on light grounds, chalk on dark. The opening animation draws the same shapes (TravellerMark).
*/
export function LogoMark({ size = 32, foil, tone }: { size?: number; foil?: boolean; tone?: 'dark' | 'light' }) {
  const ink = foil || tone === 'light' ? '#f4f1ea' : tone === 'dark' ? '#17150f' : 'var(--logo-body)'
  return (
    <svg viewBox="18 4 60 92" width={size * 0.65} height={size} aria-hidden style={{ overflow: 'visible' }}>
      <rect x="22" y="26" width="24" height="34" rx="8" transform="rotate(-10 34 43)" style={{ fill: 'var(--logo-cap)' }} stroke="#17150f" strokeWidth="3.5" />
      <rect x="24" y="19" width="22" height="9" rx="4.5" transform="rotate(-10 35 23)" style={{ fill: ink }} />
      <path d="M30 40h12" transform="rotate(-10 34 43)" stroke="#17150f" strokeWidth="3" strokeLinecap="round" />
      <g style={{ stroke: ink }} strokeLinecap="round" fill="none">
        <path d="M48 58L36 88" strokeWidth="8" /><path d="M48 58L62 87" strokeWidth="8" /><path d="M53 27L48 58" strokeWidth="8" />
        <path d="M52 34L64 46" strokeWidth="6" /><path d="M66 40L72 92" strokeWidth="3.5" />
      </g>
      <circle cx="56" cy="15" r="8.5" style={{ fill: ink }} />
    </svg>
  )
}

/** The app icon: the traveller alone, chalk on tarmac. */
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
