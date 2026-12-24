import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ShieldCheck, FlaskConical } from 'lucide-react'
import { BookingSteps, YellowTick, NextTimeline } from '../../components/BookingSteps'
import { sb, TRIP_SELECT, type Booking, type Trip } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtRange, img, inr, left } from '../../lib/format'
import { Button, Spinner, TopBar, useToast } from '../../components/ui'

export default function Checkout() {
  const { id } = useParams(); const nav = useNavigate(); const { t, lang } = useT(); const toast = useToast()
  const [b, setB] = useState<Booking | null>(null); const [trip, setTrip] = useState<Trip | null>(null)
  const [busy, setBusy] = useState(false); const [done, setDone] = useState<string | null>(null); const [, tick] = useState(0)
  useEffect(() => {
    sb.from('sn_bookings').select('*').eq('id', id!).maybeSingle().then(async ({ data }) => {
      setB(data as Booking)
      if (data) { const { data: tr } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', data.trip_id).single(); setTrip(tr as Trip) }
    })
    const i = setInterval(() => tick((x) => x + 1), 30000); return () => clearInterval(i)
  }, [id])
  if (!b || !trip) return <><TopBar title={t('checkout')} /><Spinner /></>
  const live = b.status === 'approved' && b.pay_by && new Date(b.pay_by) > new Date()
  const pay = async () => {
    setBusy(true)
    const { data, error } = await sb.rpc('sn_pay_booking', { p_booking: b.id })
    setBusy(false)
    if (error) { toast(error.message.includes('hold_expired') ? t('hold_gone') : t('something_wrong')); return }
    setDone((data as { ref: string }).ref)
  }
  if (done || b.status === 'confirmed') {
    const pick = trip.pickup_points?.[0]
    const steps = [
      { title: t('nx_confirmed'), when: done ? t('nx_now') : undefined, done: true },
      { title: t('nx_room'), when: t('nx_room_sub'), done: true },
      { title: t('nx_pickup'), when: pick ? `${pick.place} · ${pick.time}` : fmtDate(trip.start_date, lang) },
      { title: t('nx_trip'), when: fmtRange(trip.start_date, trip.end_date, lang) },
      { title: t('nx_stamp'), when: t('nx_stamp_sub') },
    ]
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-10 pt-14">
        <div className="flex flex-col items-center text-center">
          <YellowTick size={88} big delay={0.15} />
          <h1 className="mt-5 font-display text-3xl font-semibold">{t('paid_ok')}</h1>
          <p className="muted mt-1">{trip.title}</p>
          {done && <p className="muted mt-1 text-xs">Ref {done} · test</p>}
        </div>
        <BookingSteps done={4} className="mt-8" />
        <div className="card mt-8 p-5"><div className="eyebrow muted mb-4">{t('nx_title')}</div><NextTimeline items={steps} /></div>
        <Button className="mt-8 w-full" onClick={() => nav(`/app/room/${trip.id}`, { replace: true })}>{t('open_room')}</Button>
        <Link to={`/app/trip/${trip.id}`} className="muted mt-3 text-center text-sm">{t('back')}</Link>
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-lg pb-10">
      <TopBar title={t('checkout')} />
      <div className="space-y-4 p-5">
        <BookingSteps done={2} className="mb-2" />
        <div className="card flex gap-3 overflow-hidden p-3">
          <img src={img(trip.cover_url || trip.place?.photo_url, 300)} alt="" className="size-20 rounded-xl object-cover" />
          <div className="min-w-0"><div className="font-semibold leading-snug">{trip.title}</div><div className="muted text-sm">{fmtRange(trip.start_date, trip.end_date, lang)} · {trip.host?.name}</div></div>
        </div>
        <div className="card p-5">
          <div className="mb-2 font-semibold">{t('price_breakdown')}</div>
          <div className="flex justify-between py-1 text-[15px]"><span>{t('trip_price')}</span><span>{inr(b.price)}</span></div>
          <div className="flex justify-between py-1 text-[15px]"><span>{t('platform_fee')}</span><span>{inr(b.fee)}</span></div>
          <div className="mt-2 flex justify-between border-t hairline pt-3 text-lg font-bold"><span>{t('total')}</span><span>{inr(b.total)}</span></div>
        </div>
        <p className="flex gap-2 text-sm"><ShieldCheck className="size-5 shrink-0 text-teal-700 dark:text-marigold-400" />{t('pay_held')}</p>
        <p className="muted text-sm">{trip.cancel_policy || t('cancel_refund_rule')}</p>
        <p className="flex items-center gap-2 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900"><FlaskConical className="size-4" />{t('checkout_test')}</p>
        {live ? <>
          <p className="text-center text-sm font-medium">{t('pay_by_left', { time: left(b.pay_by!, lang) })}</p>
          <Button size="lg" variant="accent" className="w-full" busy={busy} onClick={pay}>{t('pay_test', { amount: inr(b.total) })}</Button>
        </> : <p className="text-center font-medium text-red-600">{t('hold_gone')}</p>}
      </div>
    </div>
  )
}
