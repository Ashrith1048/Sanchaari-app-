import { motion, useReducedMotion } from 'motion/react'
import { Lock } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { BADGES } from '../../lib/badges'

export const TRAVEL_BADGES = ['passport', 'first_trip', 'trips_3', 'trips_10', 'states_3']
export const MAP_BADGES = ['first_tip', 'helpful_10', 'scam_spotter', 'road_reporter']

/** Badges sit on two shelves: one for travelling, one for helping the map. Every badge opens its story. */
export function BadgeShelf({ earned, onPick, tips, alerts }: { earned: Map<string, string>; onPick: (b: string) => void; tips: number; alerts: number }) {
  const { t } = useT(); const reduce = useReducedMotion()
  const all = [...TRAVEL_BADGES, ...MAP_BADGES, ...Object.keys(BADGES).filter((b) => !TRAVEL_BADGES.includes(b) && !MAP_BADGES.includes(b))]
  const got = all.filter((b) => earned.has(b)).length
  return (
    <div>
      <div className="flex items-baseline justify-between"><span className="eyebrow text-ink-500">{t('pp_badges')}</span><span className="text-[11px] font-bold text-ink-700">{t('pp_badges_count', { a: got, b: all.length })}</span></div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-900/10"><motion.div className="h-full rounded-full bg-marigold-500" initial={reduce ? false : { width: 0 }} animate={{ width: `${(got / all.length) * 100}%` }} transition={{ duration: 1, delay: 0.3 }} /></div>
      <Shelf title={t('pp_shelf_travel')} list={[...TRAVEL_BADGES, ...all.filter((b) => !TRAVEL_BADGES.includes(b) && !MAP_BADGES.includes(b))]} earned={earned} onPick={onPick} />
      <Shelf title={t('pp_shelf_map')} sub={t('pp_shelf_map_sub', { tips, alerts })} list={MAP_BADGES} earned={earned} onPick={onPick} />
    </div>
  )
}

function Shelf({ title, sub, list, earned, onPick }: { title: string; sub?: string; list: string[]; earned: Map<string, string>; onPick: (b: string) => void }) {
  const { t } = useT(); const reduce = useReducedMotion()
  return (
    <section className="mt-5">
      <div className="text-[12px] font-extrabold uppercase tracking-[.16em] text-ink-700">{title}</div>
      {sub && <div className="text-[11px] text-ink-500">{sub}</div>}
      <div className="relative mt-2 grid grid-cols-3 gap-x-2 gap-y-3 pb-3">
        {list.filter((b) => BADGES[b]).map((b, k) => {
          const B = BADGES[b]; const got = earned.has(b)
          return (
            <motion.button key={b} type="button" onClick={() => onPick(b)} onPointerDownCapture={(e) => e.stopPropagation()}
              initial={reduce ? false : { y: -18, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 18, delay: 0.25 + k * 0.06 }}
              whileTap={{ scale: 0.92 }} className="flex flex-col items-center gap-1 text-center">
              <span className={`relative grid size-[58px] place-items-center rounded-full border-4 border-double ${got ? 'bg-white shadow-[0_8px_16px_-8px_rgba(0,0,0,.5)]' : 'border-ink-900/20 bg-ink-900/5 text-ink-500'}`} style={got ? { borderColor: B.tone, color: B.tone } : undefined}>
                <B.icon className={`size-6 ${got ? '' : 'opacity-40'}`} />
                {!got && <Lock className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-[#f4f1ea] p-0.5 text-ink-500" />}
              </span>
              <span className={`text-[10.5px] font-bold leading-tight ${got ? '' : 'text-ink-500'}`}>{t('badge_' + b)}</span>
            </motion.button>
          )
        })}
        {/* the wooden shelf the badges stand on */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5 rounded-full bg-gradient-to-b from-[#c9b994] to-[#a8956b] shadow-[0_4px_6px_-2px_rgba(0,0,0,.3)]" />
      </div>
    </section>
  )
}
