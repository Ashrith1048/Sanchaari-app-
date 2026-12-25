import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring, useTransform, useInView, animate, useReducedMotion, type HTMLMotionProps } from 'motion/react'

const EASE = [0.16, 1, 0.3, 1] as const

/** Fades and lifts its children in when they scroll into view. */
export function Reveal({ children, delay = 0, y = 24, className = '', as = 'div', ...p }: { children: ReactNode; delay?: number; y?: number; className?: string; as?: 'div' | 'section' | 'li' } & HTMLMotionProps<'div'>) {
  const reduce = useReducedMotion()
  const M = motion[as] as typeof motion.div
  return (
    <M initial={reduce ? false : { opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-8% 0px' }} transition={{ duration: 0.8, delay, ease: EASE }} className={className} {...p}>
      {children}
    </M>
  )
}

/** Each word rises out of a soft blur, one after another. Used for big headlines. */
export function WordReveal({ text, className = '', delay = 0, accent }: { text: string; className?: string; delay?: number; accent?: string }) {
  const reduce = useReducedMotion()
  const words = text.split(' ')
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => {
        const isAccent = accent && w.replace(/[.,!?]/g, '') === accent
        return (
          <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
            <motion.span
              className={`inline-block ${isAccent ? 'italic-accent' : ''}`}
              initial={reduce ? false : { y: '100%', opacity: 0, filter: 'blur(8px)' }}
              animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
              transition={{ duration: 0.9, delay: delay + i * 0.06, ease: EASE }}
            >{w}{i < words.length - 1 ? '\u00a0' : ''}</motion.span>
          </span>
        )
      })}
    </span>
  )
}

/** Tilts toward the pointer with a soft glare. Falls back to a gentle press on touch. */
export function Tilt({ children, className = '', max = 8 }: { children: ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion()
  const x = useMotionValue(0.5), y = useMotionValue(0.5)
  const rx = useSpring(useTransform(y, [0, 1], [max, -max]), { stiffness: 200, damping: 20 })
  const ry = useSpring(useTransform(x, [0, 1], [-max, max]), { stiffness: 200, damping: 20 })
  const gx = useTransform(x, [0, 1], ['0%', '100%']), gy = useTransform(y, [0, 1], ['0%', '100%'])
  const glare = useTransform([gx, gy], ([a, b]) => `radial-gradient(circle at ${a} ${b}, rgba(255,255,255,.16), transparent 55%)`)
  const glareOn = useSpring(0, { stiffness: 200, damping: 30 })
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={`relative [transform-style:preserve-3d] ${className}`}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left) / r.width); y.set((e.clientY - r.top) / r.height); glareOn.set(1) }}
      onPointerLeave={() => { x.set(0.5); y.set(0.5); glareOn.set(0) }}
      whileTap={{ scale: 0.98 }}
    >
      {children}
      <motion.div className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: glare, opacity: glareOn }} />
    </motion.div>
  )
}

/** Children appear one after another as the group scrolls into view. */
export function Stagger({ children, className = '', gap = 0.07 }: { children: ReactNode; className?: string; gap?: number }) {
  return <motion.div className={className} initial="hide" whileInView="show" viewport={{ once: true, margin: '-5% 0px' }} variants={{ show: { transition: { staggerChildren: gap } } }}>{children}</motion.div>
}
export function StaggerItem({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={{ hide: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}>{children}</motion.div>
}

/** Counts up to a real number once it is on screen. */
export function Ticker({ value, className = '' }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const calm = useReducedMotion()
  useEffect(() => {
    if (!inView || !ref.current) return
    if (calm) { ref.current.textContent = value.toLocaleString('en-IN'); return }
    const c = animate(0, value, { duration: 1.4, ease: EASE, onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString('en-IN') } })
    return () => c.stop()
  }, [inView, value, calm])
  return <span ref={ref} className={`tabular-nums ${className}`}>0</span>
}

/** Live countdown to a moment, ticking every second. */
export function useCountdown(target: string | Date | null | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [])
  if (!target) return null
  const ms = Math.max(0, new Date(target).getTime() - now)
  return { done: ms === 0, d: Math.floor(ms / 864e5), h: Math.floor(ms / 36e5) % 24, m: Math.floor(ms / 6e4) % 60, s: Math.floor(ms / 1e3) % 60 }
}

/** A thin bar showing how full a trip is. Animates in from zero. */
export function SeatMeter({ taken, total, className = '' }: { taken: number; total: number; className?: string }) {
  const pct = total ? Math.min(100, Math.round((taken / total) * 100)) : 0
  const hot = pct >= 70
  return (
    <div className={`h-1 overflow-hidden rounded-full bg-white/15 ${className}`}>
      <motion.div className={`h-full rounded-full ${hot ? 'bg-marigold-500' : 'bg-teal-400'}`} initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1.1, ease: EASE, delay: 0.15 }} />
    </div>
  )
}

/** Rises in with a spring, one after another by index. Used for rows of cards. */
export function Rise({ children, i = 0, className = '' }: { children: ReactNode; i?: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div className={className} initial={reduce ? false : { opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 26, delay: Math.min(i, 6) * 0.07 }}>{children}</motion.div>
  )
}

export { motion, EASE }
