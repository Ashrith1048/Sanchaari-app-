import { motion, useReducedMotion } from 'motion/react'
import { useT } from '../lib/i18n'

/** A yellow tick that draws itself. */
export function YellowTick({ size = 28, delay = 0, big = false }: { size?: number; delay?: number; big?: boolean }) {
  const reduce = useReducedMotion()
  const d = reduce ? 0 : 1
  return (
    <motion.svg viewBox="0 0 52 52" width={size} height={size} aria-hidden initial={{ scale: reduce ? 1 : 0.6 }} animate={{ scale: big ? [0.6, 1.12, 1] : 1 }} transition={{ duration: 0.5 * d, delay }}>
      <motion.circle cx="26" cy="26" r="24" fill="#FFC400" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 22, delay }} style={{ originX: '50%', originY: '50%' }} />
      {big && <motion.circle cx="26" cy="26" r="24" fill="none" stroke="#FFC400" strokeWidth="2" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.9 * d, delay: delay + 0.25 }} style={{ originX: '50%', originY: '50%' }} />}
      <motion.path d="M15 27 l7 7 l15 -16" fill="none" stroke="#17150F" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 * d, delay: delay + 0.18, ease: 'easeOut' }} />
    </motion.svg>
  )
}

/**
 * The four steps of a booking, left to right: ask, host says yes, pay, you're in.
 * done = how many steps are finished (0..4). The current step pulses.
 */
export function BookingSteps({ done, className = '' }: { done: number; className?: string }) {
  const { t } = useT(); const reduce = useReducedMotion()
  const steps = [t('bs_ask'), t('bs_yes'), t('bs_pay'), t('bs_in')]
  return (
    <ol className={`flex items-start ${className}`} aria-label={t('bs_title')}>
      {steps.map((s, k) => {
        const isDone = k < done, isNow = k === done
        return (
          <li key={k} className="relative flex flex-1 flex-col items-center text-center" aria-current={isNow ? 'step' : undefined}>
            {k > 0 && <span className="absolute top-[13px] h-[3px] overflow-hidden rounded-full bg-black/10 dark:bg-white/10" style={{ width: 'calc(100% - 28px)', right: 'calc(50% + 14px)' }}>
              <motion.span className="block h-full origin-left bg-marigold-500" initial={{ scaleX: 0 }} animate={{ scaleX: k <= done ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.45, delay: reduce ? 0 : k * 0.18 }} />
            </span>}
            <div className="relative grid size-7 place-items-center">
              {isDone ? <YellowTick size={28} delay={reduce ? 0 : k * 0.18 + 0.1} />
                : <span className={`grid size-7 place-items-center rounded-full border-2 text-[11px] font-bold ${isNow ? 'border-marigold-500 text-marigold-600 dark:text-marigold-400' : 'border-black/15 text-ink-400 dark:border-white/15'}`}>{k + 1}</span>}
              {isNow && !reduce && <motion.span className="absolute inset-0 rounded-full border-2 border-marigold-500" animate={{ scale: [1, 1.6], opacity: [0.7, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
            </div>
            <span className={`mt-1.5 px-1 text-[11px] leading-tight ${isDone || isNow ? 'font-semibold' : 'muted'}`}>{s}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** What happens next, as a vertical timeline with a yellow rail that fills in. */
export function NextTimeline({ items }: { items: { title: string; when?: string; done?: boolean }[] }) {
  const reduce = useReducedMotion()
  return (
    <ol className="relative text-left">
      <span className="absolute bottom-3 left-[13px] top-3 w-[2px] rounded-full bg-black/10 dark:bg-white/10" />
      <motion.span className="absolute left-[13px] top-3 w-[2px] origin-top rounded-full bg-marigold-500" style={{ height: `calc(${(items.filter((x) => x.done).length / Math.max(1, items.length - 1)) * 100}% - 24px)` }}
        initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.6 }} />
      {items.map((it, k) => (
        <motion.li key={k} className="relative flex gap-4 pb-5 last:pb-0" initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.5 + k * 0.12 }}>
          <span className="relative z-10 grid size-7 shrink-0 place-items-center">
            {it.done ? <YellowTick size={26} delay={reduce ? 0 : 0.6 + k * 0.12} /> : <span className="size-3 rounded-full border-2 border-marigold-500 bg-[var(--bg,transparent)]" />}
          </span>
          <div className="min-w-0 pt-0.5"><div className="text-[15px] font-semibold leading-snug">{it.title}</div>{it.when && <div className="muted text-[13px]">{it.when}</div>}</div>
        </motion.li>
      ))}
    </ol>
  )
}
