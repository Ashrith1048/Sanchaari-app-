import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

/** Segmented switch whose highlight glides between options. */
export function PillTabs<T extends string>({ value, options, onChange, id }: { value: T; options: { v: T; l: string; icon?: ReactNode }[]; onChange: (v: T) => void; id: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="flex rounded-full bg-sand-100 p-1 dark:bg-white/[.06]" role="tablist">
      {options.map((o) => {
        const on = value === o.v
        return (
          <button key={o.v} type="button" role="tab" aria-selected={on} onClick={() => { onChange(o.v); try { navigator.vibrate?.(6) } catch { /* ignore */ } }}
            className={`relative flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-bold transition-colors ${on ? 'text-ink-900' : 'text-ink-500 dark:text-sand-100/55'}`}>
            {on && <motion.span layoutId={`pill-${id}`} className="absolute inset-0 rounded-full bg-marigold-500 shadow-sm" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }} />}
            <span className="relative flex items-center gap-1.5">{o.icon}{o.l}</span>
          </button>
        )
      })}
    </div>
  )
}
