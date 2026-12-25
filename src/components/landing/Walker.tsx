import { motion } from 'motion/react'

/**
  The stick traveller from the logo, walking on a loop: legs swing from the hip,
  the body bobs and the walking stick rocks. Static when motion is reduced.
*/
export function Walker({ size = 64, ink = '#f4f1ea', reduce, speed = 0.9 }: { size?: number; ink?: string; reduce?: boolean | null; speed?: number }) {
  const loop = { duration: speed, repeat: Infinity, ease: 'easeInOut' as const }
  const on = !reduce
  return (
    <svg viewBox="14 0 66 100" width={size * 0.66} height={size} aria-hidden style={{ overflow: 'visible' }}>
      <ellipse cx="50" cy="94" rx="20" ry="3.5" fill="#000" opacity=".35" />
      <motion.g animate={on ? { y: [0, -2.5, 0, -2.5, 0] } : undefined} transition={loop}>
        <rect x="22" y="26" width="24" height="34" rx="8" transform="rotate(-10 34 43)" fill="#ffc400" stroke="#17150f" strokeWidth="3.5" />
        <rect x="24" y="19" width="22" height="9" rx="4.5" transform="rotate(-10 35 23)" fill={ink} />
        <path d="M30 40h12" transform="rotate(-10 34 43)" stroke="#17150f" strokeWidth="3" strokeLinecap="round" />
        <g stroke={ink} strokeLinecap="round" fill="none">
          <motion.path d="M48 58L36 88" strokeWidth="8" animate={on ? { rotate: [16, -16, 16] } : undefined} transition={loop} style={{ originX: 1, originY: 0 }} />
          <motion.path d="M48 58L62 87" strokeWidth="8" animate={on ? { rotate: [-16, 16, -16] } : undefined} transition={loop} style={{ originX: 0, originY: 0 }} />
          <path d="M53 27L48 58" strokeWidth="8" />
          <motion.g animate={on ? { rotate: [-6, 6, -6] } : undefined} transition={loop} style={{ originX: 0, originY: 0 }}>
            <path d="M52 34L64 46" strokeWidth="6" /><path d="M66 40L72 92" strokeWidth="3.5" />
          </motion.g>
        </g>
        <circle cx="56" cy="15" r="8.5" fill={ink} />
      </motion.g>
    </svg>
  )
}

/** An Indian roadside milestone: a chalk stone with a Highway Yellow cap. */
export function Milestone({ top, bottom, lit = true, className = '' }: { top: string; bottom: string; lit?: boolean; className?: string }) {
  return (
    <div className={`relative grid w-14 shrink-0 overflow-hidden rounded-t-[28px] rounded-b-md bg-sand-50 text-center text-ink-900 shadow-[0_10px_30px_-10px_rgba(0,0,0,.8)] ${className}`}>
      <div className={`h-6 transition-colors duration-700 ${lit ? 'bg-marigold-500' : 'bg-sand-200'}`} />
      <div className="px-1 pb-2 pt-1.5">
        <div className="text-[8.5px] font-extrabold uppercase leading-none tracking-[.12em] text-ink-700">{top}</div>
        <div className="mt-1 font-display text-[20px] leading-none">{bottom}</div>
      </div>
    </div>
  )
}
