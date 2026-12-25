import { motion, useReducedMotion } from 'motion/react'
import { useMemo } from 'react'

const COLORS = ['#FFC400', '#F4F1EA', '#FFD84D', '#17150F', '#E0A800']

/** A short burst of paper bits in brand colours. Silent, and skipped for reduced motion. */
export function Confetti({ count = 46 }: { count?: number }) {
  const reduce = useReducedMotion()
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({
    i, x: (Math.random() - 0.5) * 760, y: 380 + Math.random() * 380, r: (Math.random() - 0.5) * 720,
    d: 1.6 + Math.random() * 1.4, delay: Math.random() * 0.25, w: 6 + Math.random() * 6, h: 8 + Math.random() * 10, c: COLORS[i % COLORS.length],
  })), [count])
  if (reduce) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {bits.map((b) => (
        <motion.span key={b.i} className="absolute left-1/2 top-[22%] rounded-[2px]" style={{ width: b.w, height: b.h, background: b.c, boxShadow: b.c === '#17150F' ? '0 0 0 1px rgba(255,255,255,.25)' : undefined }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: [0, b.x * 0.6, b.x], y: [0, -160 - Math.random() * 120, b.y], rotate: b.r, opacity: [1, 1, 0] }}
          transition={{ duration: b.d, delay: b.delay, ease: [0.2, 0.7, 0.3, 1] }} />
      ))}
    </div>
  )
}
