import { motion, useReducedMotion } from 'motion/react'
import { Bus, TrainFront } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { fmtDate } from '../../lib/format'

type J = { mode: string; from_city: string; to_city: string; travel_date: string; train_no: string | null }
const code = (c: string) => c.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '···'

/** Train and bus journeys kept as ticket stubs, with a punched edge and the date pressed in. */
export function TicketStubs({ list, page }: { list: J[]; page: number }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  return (
    <div>
      <div className="eyebrow text-ink-500">{t('pp_journeys')} · {String(page).padStart(2, '0')}</div>
      <div className="mt-4 space-y-3">
        {list.map((j, k) => {
          const I = j.mode === 'bus' ? Bus : TrainFront
          return (
            <motion.div key={k} initial={reduce ? false : { x: 40, opacity: 0, rotate: 2 }} animate={{ x: 0, opacity: 1, rotate: k % 2 ? 0.6 : -0.6 }} transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.3 + k * 0.08 }}
              className="relative flex overflow-hidden rounded-xl bg-white shadow-[0_6px_14px_-8px_rgba(0,0,0,.45)]">
              <div className="min-w-0 flex-1 p-3">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[.18em] text-ink-500"><I className="size-3.5" />{j.mode === 'bus' ? t('pp_bus') : t('pp_train')}{j.train_no ? ' · ' + j.train_no : ''}</div>
                <div className="mt-1 flex items-center gap-2 font-display text-[22px] leading-none">{code(j.from_city)}<span className="h-px flex-1 border-t-2 border-dotted border-ink-900/25" />{code(j.to_city)}</div>
                <div className="mt-1 flex justify-between text-[11px] text-ink-500"><span className="truncate">{j.from_city}</span><span className="truncate">{j.to_city}</span></div>
              </div>
              <div className="relative grid w-[74px] shrink-0 place-items-center border-l-2 border-dashed border-ink-900/15 bg-marigold-500/90 text-center text-ink-900">
                <span className="absolute -left-2 -top-2 size-4 rounded-full bg-[#f4f1ea]" /><span className="absolute -bottom-2 -left-2 size-4 rounded-full bg-[#f4f1ea]" />
                <div><div className="font-display text-[22px] leading-none">{fmtDate(j.travel_date, lang, { day: 'numeric' })}</div><div className="text-[10px] font-extrabold uppercase">{fmtDate(j.travel_date, lang, { month: 'short', year: '2-digit' })}</div></div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
