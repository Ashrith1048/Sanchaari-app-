import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/** A small line that rolls to the new number whenever the result count changes. */
export function ResultCount({ text, action }: { text: string; action?: React.ReactNode }) {
  const reduce = useReducedMotion()
  return (
    <div className="flex min-h-7 items-center justify-between gap-3" aria-live="polite">
      <div className="relative h-5 flex-1 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={text} className="muted absolute inset-0 truncate text-[13px] font-semibold"
            initial={{ y: reduce ? 0 : 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: reduce ? 0 : -14, opacity: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 32 }}>
            {text}
          </motion.span>
        </AnimatePresence>
      </div>
      {action}
    </div>
  )
}
