import { motion } from 'motion/react'
import { Check } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { EASE } from '../fx'

const INK = ['#ffc400', '#4fd1a5', '#7aa7ff', '#ff9a4d', '#f4f1ea']

/**
 * Progress as a passport filling up: one visa box for every chapter. A chapter you have filled
 * gets a small ink stamp that thumps in; the page you are on glows; the counter shows how much
 * of the passport is filled. Tap a box to jump back to that chapter.
 */
export function PassportProgress({ chapters, done, step, canJump, onJump, reduce }: {
  chapters: string[]; done: boolean[]; step: number; canJump: (i: number) => boolean; onJump: (i: number) => void; reduce: boolean
}) {
  const { t } = useT()
  const fillable = chapters.length - 1
  const filled = done.slice(0, fillable).filter(Boolean).length
  const pct = Math.round((filled / fillable) * 100)
  return (
    <div className="min-w-0 flex-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t('ob_progress', { p: pct })}>
      <div className="flex items-baseline justify-between px-0.5">
        <span className="truncate text-[10px] font-extrabold uppercase tracking-[.22em] text-white/50">{t('ob_page', { a: step + 1, b: chapters.length })}</span>
        <span className="text-[11px] font-bold text-marigold-400 tabular-nums">{t('ob_filled', { p: pct })}</span>
      </div>
      <div className="mt-1.5 grid gap-1" style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }}>
        {chapters.map((c, i) => {
          const on = done[i]; const cur = i === step; const ok = canJump(i)
          return (
            <button key={i} type="button" disabled={!ok} onClick={() => onJump(i)} aria-label={`${i + 1}. ${c}${on ? ' ✓' : ''}`} aria-current={cur ? 'step' : undefined}
              className={`relative grid aspect-square place-items-center rounded-[5px] border text-[9px] font-extrabold tabular-nums transition-colors ${cur ? 'border-marigold-500 bg-marigold-500/15 text-marigold-400' : on ? 'border-transparent' : 'border-dashed border-white/20 text-white/35'} disabled:opacity-60`}>
              {!on && <span>{i + 1}</span>}
              {on && <motion.span key="ink" className="absolute inset-0 grid place-items-center rounded-[5px]" style={{ background: INK[i % INK.length], color: '#17150f' }}
                initial={reduce ? false : { scale: 2.2, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: ((i * 23) % 13) - 6, opacity: 1 }} transition={{ duration: 0.28, ease: [0.6, 0, 0.9, 0.4] }}>
                <Check className="size-3" strokeWidth={3.5} />
              </motion.span>}
              {cur && !reduce && <motion.span aria-hidden className="pointer-events-none absolute -inset-[3px] rounded-[7px] border border-marigold-500" animate={{ opacity: [0.9, 0.2, 0.9] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />}
            </button>)
        })}
      </div>
      <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full rounded-full bg-[repeating-linear-gradient(90deg,#ffc400_0_10px,#ffc40088_10px_14px)]" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: EASE }} />
      </div>
    </div>
  )
}
