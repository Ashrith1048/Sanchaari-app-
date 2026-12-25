import { motion, useReducedMotion } from 'motion/react'

/** Segmented tabs with a sliding pill and an optional count on each tab. */
export function TripTabs<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string; n?: number; dot?: boolean }[]; onChange: (v: T) => void }) {
  const reduce = useReducedMotion()
  return (
    <div role="tablist" className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl bg-sand-100 p-1 dark:bg-white/[.06]">
      {options.map((o) => {
        const on = o.v === value
        return (
          <button key={o.v} role="tab" aria-selected={on} type="button" onClick={() => onChange(o.v)}
            className={`relative flex min-w-fit flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors active:scale-[.97] ${on ? 'text-ink-900 dark:text-night-950' : 'text-ink-500 dark:text-sand-100/55'}`}>
            {on && <motion.span layoutId="trip-tab-pill" className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-sand-50" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 38 }} />}
            <span className="relative">{o.l}</span>
            {!!o.n && <span className={`relative grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10.5px] font-extrabold tabular-nums ${o.dot ? 'bg-marigold-500 text-ink-900' : on ? 'bg-ink-900/10 dark:bg-night-950/10' : 'bg-black/5 dark:bg-white/10'}`}>{o.n}</span>}
          </button>
        )
      })}
    </div>
  )
}
