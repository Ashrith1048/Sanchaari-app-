import { useState, type ReactNode } from 'react'
import { motion, useReducedMotion, type PanInfo } from 'motion/react'

/**
 * Cards on a curved shelf: the one in front is big and flat, the ones beside it turn away
 * and sink back. Drag or tap a side card to bring it forward.
 */
export function DepthCarousel({ items, height = 210, width = 150 }: { items: { key: string; node: ReactNode }[]; height?: number; width?: number }) {
  const [at, setAt] = useState(0)
  const reduce = useReducedMotion()
  const go = (n: number) => { const v = Math.max(0, Math.min(items.length - 1, n)); if (v !== at) { setAt(v); try { navigator.vibrate?.(5) } catch { /* ignore */ } } }
  const end = (_: unknown, i: PanInfo) => { const steps = Math.round(-(i.offset.x + i.velocity.x * 0.15) / (width * 0.6)); go(at + steps) }
  return (
    <motion.div className="relative touch-pan-y select-none rounded-3xl outline-none [perspective:1000px] focus-visible:ring-2 focus-visible:ring-marigold-500" style={{ height }} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.08} dragSnapToOrigin onDragEnd={end}
      tabIndex={0} role="group" aria-roledescription="carousel" onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1) } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1) } }}>
      {items.map((it, k) => {
        const off = k - at, a = Math.abs(off)
        if (a > 3) return null
        return (
          <motion.div key={it.key} onClick={() => { if (off !== 0) go(k) }} aria-current={off === 0}
            className="absolute left-1/2 top-0 text-left [transform-style:preserve-3d]" style={{ width, height, marginLeft: -width / 2, zIndex: 10 - a }}
            animate={reduce ? { x: off * (width * 0.9), opacity: a > 2 ? 0 : 1 } : { x: off * (width * 0.58), rotateY: off * -38, z: -a * 90, scale: 1 - a * 0.06, opacity: a > 2 ? 0 : 1 - a * 0.18 }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}>
            <div className={`h-full ${off === 0 ? '' : 'pointer-events-none'}`}>{it.node}</div>
          </motion.div>
        )
      })}
      <div className="absolute inset-x-0 -bottom-6 flex justify-center gap-1.5">{items.map((it, k) => <button key={it.key} onClick={() => go(k)} aria-label={`${k + 1}`} className={`h-1.5 rounded-full transition-all ${k === at ? 'w-5 bg-marigold-500' : 'w-1.5 bg-black/20 dark:bg-white/25'}`} />)}</div>
    </motion.div>
  )
}
