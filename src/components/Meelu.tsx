import { useId } from 'react'

const CAPS: Record<string, [string, string, string]> = {
  state: ['#ffe27e', '#ffc400', '#d39500'],
  within: ['#5cc496', '#0e7a4f', '#0a5a3a'],
  city: ['#7fa8f0', '#1d5fd1', '#13449a'],
  village: ['#ffb27a', '#f07a1a', '#b85a12'],
}

/**
 * Meelu, the Sanchaari milestone mascot. The plate on its chest changes with the moment
 * (vibe match, founding member number, kilometres). Its cap takes the trip's colour.
 */
export function Meelu({ size = 120, plate, cap = 'state', bob = true, label = 'Meelu, the Sanchaari milestone' }: { size?: number; plate?: string; cap?: keyof typeof CAPS; bob?: boolean; label?: string }) {
  const id = useId().replace(/:/g, '')
  const [c1, c2, c3] = CAPS[cap] ?? CAPS.state
  const text = plate ?? ''
  const fs = text.length > 5 ? 11 : text.length > 3 ? 13 : 15
  return (
    <svg role="img" aria-label={label} width={size * 0.75} height={size} viewBox="0 0 120 160" className={bob ? 'meelu-bob' : undefined}>
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffffff" /><stop offset="0.6" stopColor="#f1ede3" /><stop offset="1" stopColor="#c9c1af" /></linearGradient>
        <linearGradient id={`c${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c1} /><stop offset="0.55" stopColor={c2} /><stop offset="1" stopColor={c3} /></linearGradient>
        <clipPath id={`k${id}`}><path d="M22 148V66a38 38 0 0 1 76 0v82z" /></clipPath>
      </defs>
      <ellipse cx="60" cy="153" rx="42" ry="6" fill="#000" opacity="0.18" />
      <rect x="32" y="144" width="18" height="10" rx="5" fill="#17150f" />
      <rect x="70" y="144" width="18" height="10" rx="5" fill="#17150f" />
      <g clipPath={`url(#k${id})`}>
        <rect x="0" y="0" width="120" height="160" fill={`url(#b${id})`} />
        <rect x="0" y="0" width="120" height="58" fill={`url(#c${id})`} />
        <rect x="0" y="56" width="120" height="3" fill="#000" opacity="0.08" />
      </g>
      <path d="M35 46a27 27 0 0 1 19-16" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.75" />
      <ellipse cx="47" cy="82" rx="6" ry="8" fill="#17150f" /><circle cx="49" cy="79" r="2.2" fill="#fff" />
      <ellipse cx="73" cy="82" rx="6" ry="8" fill="#17150f" /><circle cx="75" cy="79" r="2.2" fill="#fff" />
      <ellipse cx="38" cy="95" rx="5" ry="3" fill="#ff8a65" opacity="0.55" /><ellipse cx="82" cy="95" rx="5" ry="3" fill="#ff8a65" opacity="0.55" />
      <path d="M53 95q7 6 14 0" stroke="#17150f" strokeWidth="3" fill="none" strokeLinecap="round" />
      {text && <>
        <rect x="35" y="106" width="50" height="24" rx="5" fill="#17150f" />
        <text x="60" y="123" textAnchor="middle" fontFamily="Anek Latin, sans-serif" fontWeight="700" fontSize={fs} fill="#ffc400">{text}</text>
      </>}
    </svg>
  )
}
