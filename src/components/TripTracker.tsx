import { useEffect, useState } from 'react'
import { addDays, fmtDate } from '../lib/format'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { MapPin, MessageCircle } from 'lucide-react'
import type { Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { fmtRange } from '../lib/format'
import { YellowTick } from './BookingSteps'
import { LogoMark } from './Logo'

const DAY = 86400000
const at = (d: string, h = 0) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00+05:30`).getTime()

/** Where a trip stands right now: before it leaves, on the road, or done. */
export function tripPhase(trip: Pick<Trip, 'start_date' | 'end_date'>, now = Date.now()) {
  const start = at(trip.start_date), end = at(trip.end_date, 23)
  const days = Math.round((at(trip.end_date) - start) / DAY) + 1
  if (now < start) return { phase: 'before' as const, days, day: 0, progress: 0, left: start - now }
  if (now > end) return { phase: 'done' as const, days, day: days, progress: 1, left: 0 }
  const day = Math.min(days, Math.floor((now - start) / DAY) + 1)
  return { phase: 'on' as const, days, day, progress: (now - start) / (end - start), left: end - now }
}

/** A live card for a trip you're going on, like tracking a flight: from your city to the place, with the traveller on the road. */
export function TripTracker({ trip, className = '' }: { trip: Trip; className?: string }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i) }, [])
  const ph = tripPhase(trip, now)
  const pick = trip.pickup_points?.[0]
  const d = Math.floor(ph.left / DAY), h = Math.floor((ph.left % DAY) / 3600000), m = Math.floor((ph.left % 3600000) / 60000)
  // before the trip the traveller waits near home and creeps forward over the last week
  const pos = ph.phase === 'before' ? Math.max(0.04, 0.18 - Math.min(7, ph.left / DAY) * 0.02) : ph.phase === 'on' ? 0.2 + ph.progress * 0.75 : 1
  const status = ph.phase === 'before' ? (d > 0 ? t('tt_leaves', { d, h, m }) : t('tt_leaves_h', { h, m })) : ph.phase === 'on' ? t('tt_day', { n: ph.day, of: ph.days }) : t('tt_done')
  return (
    <div className={`relative overflow-hidden rounded-[28px] border border-white/10 bg-night-900 p-5 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)] ${className}`}>
      <div className="pointer-events-none absolute -right-14 -top-14 size-44 rounded-full bg-marigold-500/20 blur-3xl" />
      <div className="relative flex items-center justify-between">
        <span className="eyebrow flex items-center gap-2 text-marigold-400">
          {ph.phase !== 'done' && <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>}
          {ph.phase === 'on' ? t('tt_live') : t('tt_next')}
        </span>
        <span className="font-mono text-[12px] tabular-nums text-white/60">{fmtRange(trip.start_date, trip.end_date, lang)}</span>
      </div>
      <Link to={`/app/trip/${trip.id}`} className="relative mt-3 block font-display text-[22px] leading-tight">{trip.title}</Link>

      {/* the road: home city on the left, the place on the right */}
      <div className="relative mt-5">
        <div className="flex items-end justify-between text-[12px] font-bold"><span>{trip.start_city || t('tt_home')}</span><span className="flex items-center gap-1 text-marigold-400"><MapPin className="size-3.5" />{trip.place?.name ?? ''}</span></div>
        <div className="relative mt-3 h-10">
          <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full [background:repeating-linear-gradient(90deg,rgba(255,255,255,.25)_0_10px,transparent_10px_18px)]" />
          <motion.div className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-marigold-500" initial={{ width: 0 }} animate={{ width: `${pos * 100}%` }} transition={{ duration: reduce ? 0 : 1.2, ease: [0.2, 0.8, 0.2, 1] }} />
          <span className="absolute left-0 top-1/2 size-3 -translate-y-1/2 rounded-full bg-marigold-500 ring-4 ring-night-900" />
          <span className="absolute right-0 top-1/2 size-3 -translate-y-1/2 rounded-full border-2 border-marigold-500 bg-night-900" />
          <motion.div className="absolute top-1/2" initial={{ left: '0%' }} animate={{ left: `${pos * 100}%` }} transition={{ duration: reduce ? 0 : 1.2, ease: [0.2, 0.8, 0.2, 1] }} style={{ x: '-50%', y: '-62%' }}>
            <motion.div animate={reduce || ph.phase === 'done' ? {} : { y: [0, -3, 0] }} transition={{ duration: 0.6, repeat: Infinity }}><LogoMark size={30} foil /></motion.div>
          </motion.div>
        </div>
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-3">
        <div className="min-w-0"><div className="text-[17px] font-bold tabular-nums">{status}</div>{pick && ph.phase === 'before' && <div className="truncate text-[13px] text-white/60">{t('tt_pickup', { place: pick.place, time: pick.time })}</div>}</div>
        <Link to={`/app/room/${trip.id}`} className="plunk inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-marigold-500 px-3.5 text-sm font-extrabold text-ink-900"><MessageCircle className="size-4" />{t('tt_room')}</Link>
      </div>
    </div>
  )
}

/** Day by day plan as a timeline. Past days get a yellow tick and today glows. */
export function DayTimeline({ days, trip }: { days: { day_no: number; title: string; details: string }[]; trip: Pick<Trip, 'start_date' | 'end_date'> }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const ph = tripPhase(trip)
  const [open, setOpen] = useState<Record<number, boolean>>({})
  return (
    <ol className="relative">
      <span className="absolute bottom-2 left-[13px] top-2 w-[2px] rounded-full bg-black/10 dark:bg-white/10" />
      {ph.day > 0 && <motion.span className="absolute left-[13px] top-2 w-[2px] origin-top rounded-full bg-marigold-500" style={{ height: `${Math.min(1, (ph.day - (ph.phase === 'on' ? 0.5 : 0)) / days.length) * 100}%` }} initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: reduce ? 0 : 0.9 }} />}
      {days.map((d, k) => {
        const past = ph.phase === 'done' || (ph.phase === 'on' && d.day_no < ph.day)
        const today = ph.phase === 'on' && d.day_no === ph.day
        return (
          <motion.li key={d.day_no} className="relative flex gap-4 pb-6 last:pb-0" initial={{ opacity: 0, x: reduce ? 0 : -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: reduce ? 0 : k * 0.08, type: 'spring', stiffness: 300, damping: 28 }}>
            <span className="relative z-10 grid size-7 shrink-0 place-items-center">
              {past ? <YellowTick size={26} /> : <span className={`grid size-7 place-items-center rounded-full border-2 bg-sand-50 text-[11px] font-extrabold dark:bg-night-950 ${today ? 'border-marigold-500 text-marigold-600 dark:text-marigold-400' : 'border-black/15 dark:border-white/20'}`}>{d.day_no}</span>}
              {today && !reduce && <motion.span className="absolute inset-0 rounded-full border-2 border-marigold-500" animate={{ scale: [1, 1.7], opacity: [0.8, 0] }} transition={{ duration: 1.4, repeat: Infinity }} />}
            </span>
            <div className={`min-w-0 flex-1 ${today ? 'rounded-2xl bg-marigold-500/10 p-3 -mt-1.5 -ml-1' : ''}`}>
              <div className="flex flex-wrap items-center gap-x-2 text-[11.5px] font-bold uppercase tracking-wider text-marigold-700 dark:text-marigold-400">
                <span>{t('t_day', { n: d.day_no })}</span><span className="muted font-semibold normal-case tracking-normal">{fmtDate(addDays(trip.start_date, d.day_no - 1), lang, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                {today && <span className="rounded-full bg-marigold-500 px-2 py-0.5 text-[10px] font-extrabold uppercase text-ink-900">{t('tt_today')}</span>}
              </div>
              {d.title && !/^day \d+$/i.test(d.title) && <div className="mt-0.5 font-display text-[17px] leading-snug">{d.title}</div>}
              {d.details && <p className={`mt-1 whitespace-pre-line text-[15px] leading-relaxed text-ink-700 dark:text-sand-100/80 ${d.details.length > 220 && !open[d.day_no] ? 'line-clamp-4' : ''}`}>{d.details}</p>}
              {d.details?.length > 220 && <button type="button" onClick={() => setOpen((o) => ({ ...o, [d.day_no]: !o[d.day_no] }))} className="mt-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{open[d.day_no] ? t('tp_less') : t('tp_more')}</button>}
            </div>
          </motion.li>
        )
      })}
    </ol>
  )
}
