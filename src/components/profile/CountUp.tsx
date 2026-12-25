import { useEffect, useRef } from 'react'
import { animate, useInView, useReducedMotion } from 'motion/react'

/** A number that counts up from zero the first time it is seen. Shows the final value at once when motion is reduced. */
export function CountUp({ value, className = '', duration = 1.1, delay = 0 }: { value: number; className?: string; duration?: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const seen = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const fmt = (v: number) => Math.round(v).toLocaleString('en-IN')
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduce) { el.textContent = fmt(value); return }
    if (!seen) return
    const c = animate(0, value, { duration, delay, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => { el.textContent = fmt(v) } })
    return () => c.stop()
  }, [seen, value, reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={`tabular-nums ${className}`}>{reduce ? fmt(value) : '0'}</span>
}
