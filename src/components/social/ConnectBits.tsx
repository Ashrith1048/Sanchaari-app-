import { motion, useReducedMotion } from 'motion/react'
import { TrainFront, ShieldCheck, Lock, EyeOff, Clock, Check, X } from 'lucide-react'
import { useT } from '../../lib/i18n'

/** Header for Same train: a small train runs along a dashed track between two stations. */
export function RouteHero({ title, sub }: { title: string; sub: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="relative overflow-hidden rounded-3xl bg-night-950 p-5 text-sand-50">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-marigold-500/20 blur-3xl" />
      <h1 className="relative font-display text-[26px] leading-tight">{title}</h1>
      <p className="relative mt-1.5 text-[13.5px] text-sand-50/70">{sub}</p>
      <div className="relative mt-5 flex items-center gap-2" aria-hidden>
        <span className="size-3 shrink-0 rounded-full border-2 border-marigold-500" />
        <div className="relative h-6 flex-1">
          <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-sand-50/25" />
          <motion.span className="absolute top-0 grid h-6 w-9 place-items-center rounded-md bg-marigold-500 text-ink-900"
            initial={{ left: '0%' }} animate={reduce ? { left: '45%' } : { left: ['0%', '82%'] }}
            transition={reduce ? { duration: 0 } : { duration: 3.2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}>
            <TrainFront className="size-4" />
          </motion.span>
        </div>
        <span className="size-3 shrink-0 rounded-full bg-marigold-500" />
      </div>
    </div>
  )
}

export function SafetyCard() {
  const { t } = useT()
  const rows = [{ I: Lock, k: 'so_cn_safe_1' }, { I: ShieldCheck, k: 'so_cn_safe_2' }, { I: EyeOff, k: 'so_cn_safe_3' }]
  return (
    <div className="rounded-3xl border hairline p-5">
      <h3 className="flex items-center gap-2 text-[15px] font-bold"><ShieldCheck className="size-5 text-marigold-600 dark:text-marigold-400" />{t('so_cn_safe_title')}</h3>
      <ul className="mt-3 space-y-2.5">{rows.map(({ I, k }) => <li key={k} className="flex gap-3 text-[13.5px]"><I className="muted mt-0.5 size-4 shrink-0" />{t(k)}</li>)}</ul>
    </div>
  )
}

export function StatusChip({ status }: { status: string }) {
  const { t } = useT()
  const m = status === 'accepted' ? { I: Check, k: 'so_cn_accepted', c: 'bg-marigold-500 text-ink-900' }
    : status === 'declined' ? { I: X, k: 'so_cn_declined', c: 'bg-sand-100 text-ink-700 dark:bg-white/10 dark:text-sand-100/70' }
    : { I: Clock, k: 'so_cn_pending', c: 'bg-sand-100 text-ink-700 dark:bg-white/10 dark:text-sand-100/70' }
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${m.c}`}><m.I className="size-3" />{t(m.k)}</span>
}
