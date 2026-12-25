import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Avatar } from '../ui'

/** The profile photo inside a highway yellow ring that sweeps in, with a small stamp count that opens the passport. */
export function AvatarRing({ url, name, size = 92, stamps, to, label }: { url: string | null; name: string; size?: number; stamps?: number; to?: string; label?: string }) {
  const reduce = useReducedMotion()
  const R = size / 2 + 6, C = 2 * Math.PI * R, box = size + 16
  return (
    <div className="relative shrink-0" style={{ width: box, height: box }}>
      <svg viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={box / 2} cy={box / 2} r={R} fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="3" />
        <motion.circle cx={box / 2} cy={box / 2} r={R} fill="none" stroke="var(--color-marigold-500, #FFC400)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${C * 0.08} ${C * 0.04}`}
          initial={reduce ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <motion.div className="absolute inset-2 grid place-items-center" initial={reduce ? false : { scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
        <Avatar url={url} name={name} size={size} />
      </motion.div>
      {stamps != null && stamps > 0 && to && (
        <motion.span className="absolute -bottom-0.5 -right-0.5" initial={reduce ? false : { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: -8 }} transition={{ delay: 0.7, type: 'spring', stiffness: 500, damping: 18 }}>
          <Link to={to} aria-label={label} className="press grid size-9 place-items-center rounded-full border-2 border-dashed border-marigold-500 bg-night-950 font-display text-[13px] text-marigold-400 shadow-lg">{stamps}</Link>
        </motion.span>
      )}
    </div>
  )
}
