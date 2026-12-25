import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'

/** Vibe chips that drop in from above, tumble, bounce and settle into a little pile. */
export function FallingChips({ chips, className = '' }: { chips: { key: string; label: string; to?: string; hot?: boolean }[]; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {chips.map((c, k) => {
        // a steady fake randomness per chip, so the pile looks the same every visit
        const r = ((k * 37) % 11) / 10
        const rest = (r - 0.5) * 6
        // chips that open a screen are filled; plain likes are outlined so they do not look tappable
        const cls = `inline-block rounded-full px-3 py-1.5 text-[12.5px] font-bold ${c.hot ? 'bg-marigold-500 text-ink-900' : c.to ? 'bg-teal-50 text-teal-900 dark:bg-night-800 dark:text-sand-100' : 'border border-ink-900/15 text-ink-700 dark:border-white/15 dark:text-sand-200'}`
        const inner = c.to ? <Link to={c.to} className={`press ${cls}`}>{c.label}</Link> : <span className={cls}>{c.label}</span>
        return (
          <motion.span key={c.key} className="inline-block"
            initial={reduce ? false : { y: -140 - r * 120, rotate: (r - 0.5) * 120, opacity: 0 }}
            whileInView={{ y: 0, rotate: rest, opacity: 1 }} viewport={{ once: true }}
            transition={{ y: { type: 'spring', stiffness: 260, damping: 11, mass: 0.8, delay: k * 0.06 }, rotate: { type: 'spring', stiffness: 160, damping: 9, delay: k * 0.06 }, opacity: { duration: 0.15, delay: k * 0.06 } }}
            whileTap={c.to ? { scale: 0.92, rotate: 0 } : undefined}>
            {inner}
          </motion.span>
        )
      })}
    </div>
  )
}
