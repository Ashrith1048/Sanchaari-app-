import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { animate, motion, useInView, useReducedMotion } from 'motion/react'
import { ChevronRight } from 'lucide-react'

const fmt = (v: number, money?: boolean) => (money ? '₹' : '') + Math.round(v).toLocaleString('en-IN')

/** Counts up to a real number once it is on screen. Shows the final number at once when motion is reduced. */
export function CountUp({ value, money, className = '' }: { value: number; money?: boolean; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!ref.current) return
    if (reduce || !inView) { if (reduce) ref.current.textContent = fmt(value, money); return }
    const c = animate(0, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = fmt(v, money) } })
    return () => c.stop()
  }, [inView, value, money, reduce])
  return <span ref={ref} className={`tabular-nums ${className}`} aria-label={fmt(value, money)}>{reduce ? fmt(value, money) : fmt(0, money)}</span>
}

/** A dashboard number. With `to` it is a link to the screen behind it; without, it is a plain card. */
export function HostStat({ label, value, money, text, hint, to, onClick, icon, accent }: { label: string; value?: number; money?: boolean; text?: ReactNode; hint?: ReactNode; to?: string; onClick?: () => void; icon?: ReactNode; accent?: boolean }) {
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="muted text-xs font-semibold uppercase tracking-wide">{label}</span>
        {icon && <span className={`grid size-8 place-items-center rounded-lg ${accent ? 'bg-marigold-500 text-ink-900' : 'bg-sand-100 text-ink-700 dark:bg-white/[.06] dark:text-sand-100'}`}>{icon}</span>}
      </div>
      <div className="mt-2 font-display text-3xl font-semibold leading-none">{value != null ? <CountUp value={value} money={money} /> : text}</div>
      {hint && <div className="muted mt-1.5 text-xs">{hint}</div>}
      {(to || onClick) && <ChevronRight className="muted absolute bottom-4 right-3 size-4" aria-hidden />}
    </>
  )
  if (onClick) return <button type="button" onClick={onClick} className={`card press relative block w-full p-4 text-left sm:p-5 ${accent ? 'ring-1 ring-marigold-500/50' : ''}`}>{inner}</button>
  return to ? <Link to={to} className={`card press relative block p-4 sm:p-5 ${accent ? 'ring-1 ring-marigold-500/50' : ''}`}>{inner}</Link> : <div className="card relative p-4 sm:p-5">{inner}</div>
}

/** How full a trip is, as a bar. Turns yellow when it is nearly full. */
export function FillBar({ taken, total }: { taken: number; total: number }) {
  const reduce = useReducedMotion()
  const pct = total ? Math.min(100, Math.round((taken / total) * 100)) : 0
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-white/10" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={`h-full rounded-full ${pct >= 70 ? 'bg-marigold-500' : 'bg-teal-700 dark:bg-sand-100'}`} initial={reduce ? false : { width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.1 }} />
    </div>
  )
}
