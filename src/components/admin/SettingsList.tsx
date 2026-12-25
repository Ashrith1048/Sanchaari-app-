import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

/** A titled group of rows, like an iOS or One UI settings section. */
export function Group({ title, foot, children, id, tone }: { title?: string; foot?: string; children: ReactNode; id?: string; tone?: 'danger' }) {
  return (
    <section id={id} className="scroll-mt-24">
      {title && <h2 className={`eyebrow mb-2 px-4 ${tone === 'danger' ? 'text-red-600 dark:text-red-400' : 'muted'}`}>{title}</h2>}
      <div className={`card divide-y hairline overflow-hidden ${tone === 'danger' ? '!border-red-500/30' : ''}`}>{children}</div>
      {foot && <p className="muted mt-2 px-4 text-xs">{foot}</p>}
    </section>
  )
}

type RowProps = { icon?: ReactNode; label: ReactNode; sub?: ReactNode; right?: ReactNode; to?: string; onClick?: () => void; danger?: boolean; chevron?: boolean }
/** One settings row. With to or onClick the whole row is tappable and shows a chevron. */
export function Row({ icon, label, sub, right, to, onClick, danger, chevron }: RowProps) {
  const inner = (
    <>
      {icon && <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${danger ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-sand-100 text-ink-700 dark:bg-white/[.06] dark:text-sand-100/80'}`}>{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block text-[15px] font-semibold ${danger ? 'text-red-600 dark:text-red-400' : ''}`}>{label}</span>
        {sub && <span className="muted mt-0.5 block text-[13px] leading-snug">{sub}</span>}
      </span>
      {right}
      {(to || onClick) && chevron !== false && <ChevronRight className="muted size-5 shrink-0" />}
    </>
  )
  const cls = 'flex w-full items-center gap-3 px-4 py-3.5 text-left transition'
  if (to) return <Link to={to} className={`${cls} hover:bg-sand-50 dark:hover:bg-white/[.03]`}>{inner}</Link>
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} hover:bg-sand-50 dark:hover:bg-white/[.03]`}>{inner}</button>
  return <div className={cls}>{inner}</div>
}

/** A row whose control sits under the label, for segmented choices and chip grids. */
export function Block({ icon, label, sub, children }: { icon?: ReactNode; label: ReactNode; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center gap-3">
        {icon && <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sand-100 text-ink-700 dark:bg-white/[.06] dark:text-sand-100/80">{icon}</span>}
        <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{label}</span>{sub && <span className="muted mt-0.5 block text-[13px] leading-snug">{sub}</span>}</span>
      </div>
      <div className="mt-3">{children}</div>
    </div>
  )
}
