import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowRight, Clock, MapPin } from 'lucide-react'
import { Reveal, useCountdown } from '../fx'
import { useT } from '../../lib/i18n'
import { fmtDateTime } from '../../lib/format'

export type NextDrop = { drop_at: string; trip_id: string; title: string; place: string; place_slug: string | null; followers_early: boolean } | null

/** The next trip release, with a ticking countdown. Each digit flips when it changes. Once live, it says so. */
export function DropCard({ drop }: { drop: NonNullable<NextDrop> }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const cd = useCountdown(drop.drop_at)
  const live = !!cd?.done
  return (
    <Reveal className="relative mx-5 mt-4 overflow-hidden rounded-[28px] border border-white/10 bg-night-900 p-6 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
      <div className="glow pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-marigold-500/25 blur-3xl" />
      <div className="relative">
        <Link to={`/app/trip/${drop.trip_id}`} className="block">
          <div className="eyebrow flex items-center gap-2 text-marigold-400"><span className="relative flex size-2"><span className={`absolute inset-0 rounded-full bg-marigold-400 opacity-75 ${reduce ? '' : 'animate-ping'}`} /><span className="relative size-2 rounded-full bg-marigold-500" /></span>{t('drop_title')}</div>
          <p className="mt-3 font-display text-[26px] leading-[1.08]">{live ? t('hm_drop_live') : t('drop_next', { date: fmtDateTime(drop.drop_at, lang) })}</p>
          <p className="mt-2 text-[14px] leading-snug text-white/70">{drop.title}</p>
        </Link>
        {drop.place && (drop.place_slug
          ? <Link to={`/app/place/${drop.place_slug}`} className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-white/80 underline-offset-4 hover:underline"><MapPin className="size-3.5 text-marigold-400" />{drop.place}</Link>
          : <span className="mt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-white/80"><MapPin className="size-3.5 text-marigold-400" />{drop.place}</span>)}
        {cd && !live && (
          <Link to={`/app/trip/${drop.trip_id}`} className="mt-5 grid grid-cols-4 gap-2.5" aria-label={t('drop_next', { date: fmtDateTime(drop.drop_at, lang) })}>
            {([['d', cd.d], ['h', cd.h], ['m', cd.m], ['s', cd.s]] as const).map(([k, v]) => (
              <div key={k} className="overflow-hidden rounded-2xl border border-white/10 bg-black/25 py-3 text-center backdrop-blur">
                <div className="relative h-[26px] font-mono text-[26px] font-semibold leading-none tabular-nums">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span key={v} className="absolute inset-0" initial={reduce ? false : { y: '-100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduce ? { opacity: 0 } : { y: '100%', opacity: 0 }} transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                      {String(v).padStart(2, '0')}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/50">{k}</div>
              </div>))}
          </Link>
        )}
        {live && <Link to={`/app/trip/${drop.trip_id}`} className="plunk mt-5 inline-flex h-11 items-center gap-2 rounded-2xl bg-marigold-500 px-5 text-sm font-extrabold text-ink-900">{t('hm_drop_cta')}<ArrowRight className="size-4" /></Link>}
        {drop.followers_early && !live && <p className="mt-4 text-[13px] text-white/70"><Clock className="mr-1 inline size-3.5" />{t('early_access')}</p>}
      </div>
    </Reveal>
  )
}
