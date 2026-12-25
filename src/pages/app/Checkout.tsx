import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ShieldCheck, FlaskConical, Check, CalendarPlus, Share2, MapPin, ChevronDown, Lock } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { BookingSteps, YellowTick, NextTimeline } from '../../components/BookingSteps'
import { sb, TRIP_SELECT, type Booking, type Trip } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { addDays, fmtDate, fmtRange, img, inr } from '../../lib/format'
import { Button, Spinner, TopBar, useToast } from '../../components/ui'
import { HoldRing, useHoldText } from '../../components/trips/HoldTimer'
import { Confetti } from '../../components/trips/Confetti'
import { share } from '../../components/PostCard'
import { EASE } from '../../components/fx'

/** Saves an all-day calendar entry for the trip. Works with Google, Apple and Outlook calendars. */
function addToCalendar(trip: Trip) {
  const d = (x: string) => x.replace(/-/g, '')
  const esc = (x: string) => x.replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n')
  const pick = trip.pickup_points?.[0]
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sanchaari//Trips//EN', 'BEGIN:VEVENT',
    `UID:${trip.id}@sanchaari`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${d(trip.start_date)}`, `DTEND;VALUE=DATE:${d(addDays(trip.end_date, 1))}`,
    `SUMMARY:${esc(trip.title)}`, `LOCATION:${esc(pick ? `${pick.place} ${pick.time}` : trip.place?.name ?? trip.start_city ?? '')}`,
    `URL:${location.origin}/app/trip/${trip.id}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
  a.download = `${trip.title.replace(/[^\w]+/g, '-').toLowerCase()}.ics`
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

export default function Checkout() {
  const { id } = useParams(); const nav = useNavigate(); const { t, lang } = useT(); const toast = useToast(); const reduce = useReducedMotion()
  const [b, setB] = useState<Booking | null | undefined>(undefined); const [trip, setTrip] = useState<Trip | null>(null)
  const [busy, setBusy] = useState(false); const [done, setDone] = useState<string | null>(null); const [policy, setPolicy] = useState(false)
  const hold = useHoldText(b?.pay_by)
  useEffect(() => {
    sb.from('sn_bookings').select('*').eq('id', id!).maybeSingle().then(async ({ data }) => {
      if (data) { const { data: tr } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', data.trip_id).single(); setTrip(tr as Trip) }
      setB((data as Booking) ?? null)
    })
  }, [id])
  if (b === null) return <><TopBar title={t('checkout')} /><div className="p-8 text-center"><p className="muted">{t('co_not_found')}</p><Link to="/app/trips" className="mt-3 inline-block font-semibold text-teal-800 dark:text-marigold-400">{t('my_trips')}</Link></div></>
  if (!b || !trip) return <><TopBar title={t('checkout')} /><Spinner /></>
  const live = b.status === 'approved' && !!b.pay_by && !!hold && !hold.done
  const pay = async () => {
    setBusy(true)
    const { data, error } = await sb.rpc('sn_pay_booking', { p_booking: b.id })
    setBusy(false)
    if (error) { toast(error.message.includes('hold_expired') ? t('hold_gone') : t('something_wrong')); return }
    setDone((data as { ref: string }).ref)
    window.scrollTo({ top: 0 })
  }
  const cover = trip.cover_url || trip.place?.photo_url

  if (done || b.status === 'confirmed') {
    const pick = trip.pickup_points?.[0]
    const steps = [
      { title: t('nx_confirmed'), when: done ? t('nx_now') : undefined, done: true },
      { title: t('nx_room'), when: t('nx_room_sub'), done: true },
      { title: t('nx_pickup'), when: pick ? `${pick.place} · ${pick.time}` : fmtDate(trip.start_date, lang) },
      { title: t('nx_trip'), when: fmtRange(trip.start_date, trip.end_date, lang) },
      { title: t('nx_stamp'), when: t('nx_stamp_sub') },
    ]
    const ref = done ?? b.id.slice(0, 8).toUpperCase()
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10 pt-14">
        {done && <Confetti />}
        <div className="flex flex-col items-center text-center">
          <YellowTick size={88} big delay={0.15} />
          <motion.h1 initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.45, ease: EASE, duration: 0.6 }} className="mt-5 font-display text-[34px] leading-tight">{t('ok_title')}</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: reduce ? 0 : 0.6 }} className="muted mt-1">{t('ok_sub', { trip: trip.title })}</motion.p>
        </div>

        {/* boarding pass */}
        <motion.div initial={{ opacity: 0, y: reduce ? 0 : 40, rotate: reduce ? 0 : -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: reduce ? 0 : 0.7, type: 'spring', stiffness: 160, damping: 20 }}
          className="relative mt-8 overflow-hidden rounded-[26px] bg-night-900 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
          {cover && <div className="relative h-28"><img src={img(cover, 800)} alt="" className="size-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-night-900 to-transparent" /></div>}
          <div className="px-5 pb-4 pt-2">
            <div className="eyebrow text-marigold-400">{t('ok_ticket')}</div>
            <div className="mt-3 flex items-end justify-between gap-3">
              <div className="min-w-0"><div className="text-[11px] uppercase tracking-wider text-white/50">{t('ok_from')}</div><div className="truncate font-display text-[22px] leading-tight">{trip.start_city || '·'}</div></div>
              <div className="mb-2 flex flex-1 items-center gap-1 text-marigold-500" aria-hidden><span className="h-[2px] flex-1 [background:repeating-linear-gradient(90deg,currentColor_0_6px,transparent_6px_11px)]" /><MapPin className="size-4" /></div>
              <div className="min-w-0 text-right"><div className="text-[11px] uppercase tracking-wider text-white/50">{t('ok_to')}</div><div className="truncate font-display text-[22px] leading-tight">{trip.place?.name ?? trip.title}</div></div>
            </div>
          </div>
          <div className="relative flex items-center" aria-hidden><span className="absolute -left-3 size-6 rounded-full bg-sand-50 dark:bg-night-950" /><span className="mx-5 h-px flex-1 border-t-2 border-dashed border-white/15" /><span className="absolute -right-3 size-6 rounded-full bg-sand-50 dark:bg-night-950" /></div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 pb-5 pt-4 text-[13px]">
            <div><dt className="text-white/50">{t('ok_dates')}</dt><dd className="font-semibold">{fmtRange(trip.start_date, trip.end_date, lang)}</dd></div>
            <div><dt className="text-white/50">{t('ok_ref')}</dt><dd className="font-mono font-semibold tracking-wider">{ref}</dd></div>
            {pick && <div className="col-span-2"><dt className="text-white/50">{t('ok_pickup')}</dt><dd className="font-semibold">{pick.place} · {pick.time}</dd></div>}
            {done && <div className="col-span-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-marigold-500/15 px-2.5 py-1 text-[11px] font-bold text-marigold-400"><FlaskConical className="size-3" />{t('ok_test')}</span></div>}
          </dl>
        </motion.div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => addToCalendar(trip)}><CalendarPlus className="size-4" />{t('ok_calendar')}</Button>
          <Button variant="outline" onClick={() => share(`/app/trip/${trip.id}`, trip.title, toast, t, { type: 'trip', id: trip.id })}><Share2 className="size-4" />{t('ok_share')}</Button>
        </div>
        <BookingSteps done={4} className="mt-8" />
        <div className="card mt-8 p-5"><div className="eyebrow muted mb-4">{t('nx_title')}</div><NextTimeline items={steps} /></div>
        <Button className="mt-8 w-full" size="lg" onClick={() => nav(`/app/room/${trip.id}`, { replace: true })}>{t('open_room')}</Button>
        <Link to={`/app/trip/${trip.id}`} className="muted mt-3 text-center text-sm">{t('back')}</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg pb-40">
      <TopBar title={t('checkout')} />
      <div className="space-y-4 p-5">
        <BookingSteps done={b.status === "requested" ? 1 : 2} className="mb-2" />
        <Link to={`/app/trip/${trip.id}`} className="card flex gap-3 overflow-hidden p-3">
          {cover && <img src={img(cover, 300)} alt="" className="size-20 rounded-xl object-cover" />}
          <div className="min-w-0 py-0.5"><div className="font-semibold leading-snug">{trip.title}</div><div className="muted text-sm">{fmtRange(trip.start_date, trip.end_date, lang)}</div><div className="muted text-sm">{trip.host?.name}</div></div>
        </Link>

        {live ? (
          <div className={`card flex items-center gap-4 p-4 ${hold!.low ? 'ring-2 ring-red-500/40' : ''}`}>
            <HoldRing payBy={b.pay_by!} from={b.decided_at} size={84} />
            <div className="min-w-0"><div className={`font-semibold ${hold!.low ? 'text-red-600 dark:text-red-400' : ''}`}>{hold!.low ? t('co_hold_low') : t('co_hold')}</div><p className="muted text-[13px] leading-snug">{t('co_hold_end')}</p></div>
          </div>
        ) : b.status === 'requested' ? <p className="rounded-xl bg-sand-100 px-3.5 py-3 text-center text-sm font-medium dark:bg-night-800">{t('tp_status_requested')}</p>
          : <p className="rounded-xl bg-red-50 px-3.5 py-3 text-center text-sm font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">{t(b.status === 'approved' || b.status === 'expired' ? 'hold_gone' : 'status_' + b.status)}</p>}

        <div className="card p-5">
          <div className="mb-3 font-semibold">{t('price_breakdown')}</div>
          <div className="flex justify-between gap-3 py-1.5 text-[15px]"><span>{t('trip_price')}<span className="muted block text-[12px]">{t('co_trip_price_sub')}</span></span><span className="tabular-nums">{inr(b.price)}</span></div>
          <div className="flex justify-between gap-3 py-1.5 text-[15px]"><span>{t('platform_fee')}<span className="muted block text-[12px]">{t('co_per_seat')}</span></span><span className="tabular-nums">{inr(b.fee)}</span></div>
          <div className="mt-2 flex items-baseline justify-between border-t border-dashed hairline pt-3"><span className="font-semibold">{t('co_you_pay')}</span><span className="font-display text-[26px] tabular-nums">{inr(b.total)}</span></div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-teal-700 dark:text-marigold-400" />{t('co_safe_title')}</div>
          <ul className="space-y-2 text-[14px]">{['tp_trust_1', 'tp_trust_2', 'tp_trust_3'].map((k) => <li key={k} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-marigold-600 dark:text-marigold-400" />{t(k)}</li>)}</ul>
          <button onClick={() => setPolicy(!policy)} className="mt-4 flex w-full items-center justify-between border-t hairline pt-3 text-sm font-semibold" aria-expanded={policy}>{t('co_policy')}<ChevronDown className={`size-4 transition ${policy ? 'rotate-180' : ''}`} /></button>
          {policy && <p className="muted mt-2 whitespace-pre-line text-[13.5px] leading-relaxed">{trip.cancel_policy || t('cancel_refund_rule')}</p>}
        </div>
        <p className="flex items-center gap-2 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900"><FlaskConical className="size-4 shrink-0" />{t('checkout_test')}</p>
      </div>

      {live && <div className="safe-b fixed inset-x-0 bottom-0 z-40 px-3 pb-3 lg:left-72">
        <div className="mx-auto max-w-lg rounded-[26px] border border-black/5 bg-white/85 p-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,.5)] backdrop-blur-2xl dark:border-white/10 dark:bg-night-800/85">
          <Button size="lg" variant="accent" className="w-full" busy={busy} onClick={pay}><Lock className="size-4" />{t('pay_test', { amount: inr(b.total) })}</Button>
          <p className="muted mt-1.5 text-center text-[11.5px]">{t('co_secure')} · <span className="font-mono tabular-nums">{hold!.text}</span></p>
        </div>
      </div>}
    </div>
  )
}
