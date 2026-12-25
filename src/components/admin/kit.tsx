import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { animate, motion, useInView, useReducedMotion } from 'motion/react'
import { Search, X } from 'lucide-react'

/** A number that counts up from zero the first time it shows. Shows the final value at once with reduced motion. */
export function CountUp({ value: raw, format = (n) => Math.round(n).toLocaleString('en-IN') }: { value: number; format?: (n: number) => string }) {
  const value = Number.isFinite(Number(raw)) ? Number(raw) : 0
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  useEffect(() => {
    if (!ref.current) return
    if (reduce || !inView) { if (reduce) ref.current.textContent = format(value); return }
    const c = animate(0, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v) } })
    return () => c.stop()
  }, [inView, value, reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className="tabular-nums">{format(reduce ? value : 0)}</span>
}

export function Kpi({ label, value, format, to, tone = 'plain', hint, i = 0 }: { label: string; value: number; format?: (n: number) => string; to?: string; tone?: 'plain' | 'alert' | 'good' | 'money'; hint?: string; i?: number }) {
  const reduce = useReducedMotion()
  value = Number(value) || 0
  const ring = { plain: '', alert: value > 0 ? 'ring-2 ring-marigold-500/70' : '', good: '', money: '' }[tone]
  const dot = { plain: 'bg-ink-500/40', alert: value > 0 ? 'bg-marigold-500 animate-pulse' : 'bg-ink-500/40', good: 'bg-emerald-500', money: 'bg-teal-500' }[tone]
  const body = (
    <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className={`card h-full p-4 transition hover:-translate-y-0.5 ${ring}`}>
      <div className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${dot}`} /><span className="muted truncate text-[11px] font-bold uppercase tracking-[.14em]">{label}</span></div>
      <div className="mt-2 font-display text-[28px] leading-none"><CountUp value={value} format={format} /></div>
      {hint && <div className="muted mt-1.5 text-xs">{hint}</div>}
    </motion.div>
  )
  return to ? <Link to={to} className="block">{body}</Link> : body
}

const GOOD = ['approved', 'published', 'captured', 'actioned', 'confirmed', 'active']
const WAIT = ['pending', 'open', 'draft', 'created']
const BAD = ['rejected', 'suspended', 'cancelled', 'refunded', 'removed', 'failed']
export function StatusPill({ s, label }: { s: string; label?: string }) {
  const c = GOOD.includes(s) ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
    : WAIT.includes(s) ? 'bg-marigold-100 text-ink-900 dark:bg-marigold-500/15 dark:text-marigold-300'
    : BAD.includes(s) ? 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300'
    : 'bg-sand-100 text-ink-700 dark:bg-white/[.07] dark:text-sand-100/70'
  const d = GOOD.includes(s) ? 'bg-emerald-500' : WAIT.includes(s) ? 'bg-marigold-500' : BAD.includes(s) ? 'bg-red-500' : 'bg-ink-500'
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${c}`}><span className={`size-1.5 rounded-full ${d}`} />{label ?? s}</span>
}

/** A row of filter chips with a count on each. */
export function Filters<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; l: string; n?: number }[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0" role="tablist">
      {options.map((o) => (
        <button key={o.v} type="button" role="tab" aria-selected={value === o.v} onClick={() => onChange(o.v)} className={`chip shrink-0 ${value === o.v ? 'chip-on' : ''}`}>
          {o.l}{o.n !== undefined && <span className={`ml-1 rounded-full px-1.5 text-[11px] tabular-nums ${value === o.v ? 'bg-white/20 dark:bg-night-950/15' : 'bg-sand-100 dark:bg-white/[.08]'}`}>{o.n}</span>}
        </button>
      ))}
    </div>
  )
}

export function SearchBox({ value, onChange, placeholder, clearLabel }: { value: string; onChange: (v: string) => void; placeholder: string; clearLabel: string }) {
  return (
    <div className="relative w-full max-w-md">
      <Search className="muted pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2" />
      <input className="field pl-10 pr-10" type="search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && <button type="button" onClick={() => onChange('')} aria-label={clearLabel} className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl hover:bg-sand-100 dark:hover:bg-white/[.06]"><X className="size-4" /></button>}
    </div>
  )
}

export function PageHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0"><h1 className="font-display text-[30px] leading-[1.05]">{title}</h1>{sub && <p className="muted mt-1.5 max-w-2xl text-sm">{sub}</p>}</div>
      {right}
    </div>
  )
}

export function AdminEmpty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="grid size-14 place-items-center rounded-2xl bg-marigold-500/15 text-marigold-600 dark:text-marigold-400">{icon}</div>
      <div className="mt-2 font-semibold">{title}</div>{text && <p className="muted max-w-sm text-sm">{text}</p>}{action}
    </div>
  )
}

/** A table on wide screens and a stack of cards on phones, from the same column list. */
export type Col<R> = { k: string; l: string; cell: (r: R) => ReactNode; right?: boolean; hideOnCard?: boolean }
export function DataTable<R>({ rows, cols, rowKey, title, actions, dim }: { rows: R[]; cols: Col<R>[]; rowKey: (r: R) => string; title: (r: R) => ReactNode; actions?: (r: R) => ReactNode; dim?: (r: R) => boolean }) {
  return (
    <>
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-white text-left dark:bg-night-900"><tr className="border-b hairline">{cols.map((c) => <th key={c.k} className={`muted whitespace-nowrap p-3 text-[11px] font-bold uppercase tracking-[.12em] ${c.right ? 'text-right' : ''}`}>{c.l}</th>)}{actions && <th className="p-3" />}</tr></thead>
          <tbody className="divide-y hairline">{rows.map((r) => (
            <tr key={rowKey(r)} className={`transition hover:bg-sand-50 dark:hover:bg-white/[.02] ${dim?.(r) ? 'opacity-55' : ''}`}>
              {cols.map((c) => <td key={c.k} className={`p-3 align-middle ${c.right ? 'text-right tabular-nums' : ''}`}>{c.cell(r)}</td>)}
              {actions && <td className="p-3 text-right"><div className="flex justify-end gap-2">{actions(r)}</div></td>}
            </tr>))}</tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">{rows.map((r) => (
        <li key={rowKey(r)} className={`card p-4 ${dim?.(r) ? 'opacity-60' : ''}`}>
          <div className="font-semibold">{title(r)}</div>
          <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">{cols.filter((c) => !c.hideOnCard).map((c) => <div key={c.k} className="min-w-0"><dt className="muted text-[11px] font-bold uppercase tracking-wide">{c.l}</dt><dd className="truncate">{c.cell(r)}</dd></div>)}</dl>
          {actions && <div className="mt-3 flex flex-wrap gap-2 border-t hairline pt-3">{actions(r)}</div>}
        </li>))}</ul>
    </>
  )
}
