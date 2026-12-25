import { Link } from 'react-router-dom'
import { useReducedMotion, motion } from 'motion/react'
import { Inbox, FileEdit, Clock, MessageSquare, Megaphone, UserCheck, ChevronRight, CheckCircle2, CalendarDays, Plus } from 'lucide-react'
import type { Counts, Trip } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtRange, img, inr, todayIST } from '../../lib/format'
import { seatsLeft } from '../cards'
import { Button } from '../ui'
import { FillBar } from './CountUp'
import { daysUntil, statusText, type HReq } from './types'

/** A trip as a card with its cover, how full it is and how long until it starts. */
export function UpcomingTripCard({ trip, counts, i = 0 }: { trip: Trip; counts?: Counts; i?: number }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const l = seatsLeft(trip, counts); const taken = Math.max(0, trip.seats_total - l.total)
  const d = daysUntil(trip.start_date, todayIST())
  const cover = trip.cover_url ?? trip.place?.photo_url
  const today = todayIST()
  const when = trip.end_date < today ? t('h_trip_ended', { d: fmtDate(trip.end_date, lang) }) : d <= 0 ? t('h_trip_on_now') : d === 1 ? t('h_trip_tomorrow') : t('h_trip_in_days', { n: d })
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 26, delay: Math.min(i, 5) * 0.06 }}>
      <Link to={`/host/trips/${trip.id}`} className="card press block overflow-hidden">
        <div className="relative h-32 bg-sand-100 dark:bg-white/[.05]">
          {cover && <img src={img(cover, 600)} alt="" className="h-full w-full object-cover" loading="lazy" />}
          <div className="absolute inset-0 bg-gradient-to-t from-night-950/80 via-night-950/10 to-transparent" />
          <span className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold ${trip.status === 'published' ? 'bg-marigold-500 text-ink-900' : trip.status === 'cancelled' ? 'bg-red-600 text-white' : 'bg-sand-50 text-ink-900'}`}>{statusText(t, trip.status)}</span>
          <span className="absolute right-3 top-3 rounded-full bg-night-950/70 px-2.5 py-1 text-[11px] font-semibold text-sand-50 backdrop-blur">{when}</span>
          <div className="absolute inset-x-3 bottom-2.5 text-sand-50"><div className="truncate font-display text-lg font-semibold leading-tight">{trip.title}</div></div>
        </div>
        <div className="p-3.5">
          <div className="muted flex items-center justify-between gap-2 text-xs"><span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{fmtRange(trip.start_date, trip.end_date, lang)}</span><span className="font-semibold">{trip.kind === 'paid' ? inr(trip.price_per_head) : t('h_free')}</span></div>
          <div className="mt-2.5"><FillBar taken={taken} total={trip.seats_total} /></div>
          <div className="mt-1.5 flex items-center justify-between text-xs">
            <span><b>{counts?.confirmed ?? 0}</b> {t('h_going')} · <b>{l.total}</b> {t('h_left')}</span>
            {(counts?.requested ?? 0) > 0 && <span className="rounded-full bg-marigold-500 px-2 py-0.5 text-[11px] font-bold text-ink-900">{t('h_new_n', { n: counts!.requested })}</span>}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}

export function UpcomingTrips({ trips, counts }: { trips: Trip[]; counts: Record<string, Counts> }) {
  const { t } = useT()
  if (!trips.length) return (
    <div className="card mt-3 flex flex-col items-center gap-3 p-8 text-center">
      <p className="font-display text-xl font-semibold">{t('h_first_trip_h')}</p><p className="muted max-w-sm text-sm">{t('h_first_trip_p')}</p>
      <Link to="/host/trips/new"><Button variant="accent"><Plus className="size-4" />{t('h_new_trip')}</Button></Link>
    </div>
  )
  return <div className="no-scrollbar -mx-4 mt-3 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
    {trips.map((x, i) => <div key={x.id} className="w-[78%] shrink-0 snap-start sm:w-auto"><UpcomingTripCard trip={x} counts={counts[x.id]} i={i} /></div>)}
  </div>
}

type Item = { key: string; icon: typeof Inbox; title: string; sub: string; to: string; urgent?: boolean }

/** The short list of things only the host can move forward, most urgent first. Each row opens its screen. */
export function ActionList({ trips, counts, reqs, hostStatus }: { trips: Trip[]; counts: Record<string, Counts>; reqs: HReq[]; hostStatus?: string }) {
  const { t } = useT(); const today = todayIST()
  const items: Item[] = []
  const waiting = reqs.filter((r) => r.status === 'requested')
  if (waiting.length) items.push({ key: 'req', icon: Inbox, urgent: true, title: t(waiting.length === 1 ? 'h_act_req1' : 'h_act_reqN', { n: waiting.length }), sub: t('h_act_req_sub'), to: '/host/requests' })
  const unpaid = reqs.filter((r) => r.status === 'approved' && r.pay_by)
  if (unpaid.length) items.push({ key: 'pay', icon: Clock, title: t(unpaid.length === 1 ? 'h_act_pay1' : 'h_act_payN', { n: unpaid.length }), sub: t('h_act_pay_sub'), to: new Set(unpaid.map((u) => u.trip_id)).size === 1 ? `/host/trips/${unpaid[0].trip_id}` : '/host/requests?tab=approved' })
  if (hostStatus && hostStatus !== 'approved') items.push({ key: 'host', icon: UserCheck, title: t('h_act_host'), sub: t('h_act_host_sub'), to: '/host/apply' })
  for (const x of trips) {
    if (x.end_date < today || x.status === 'cancelled') continue
    const d = daysUntil(x.start_date, today)
    if (x.status === 'draft') { items.push({ key: 'draft' + x.id, icon: FileEdit, title: t('h_act_draft', { title: x.title }), sub: t('h_act_draft_sub'), to: `/host/trips/${x.id}` }); continue }
    if (x.status !== 'published') continue
    if (d >= 0 && d <= 3) items.push({ key: 'soon' + x.id, icon: MessageSquare, urgent: true, title: t('h_act_soon', { title: x.title }), sub: t('h_act_soon_sub'), to: `/host/room/${x.id}` })
    else if (d > 3 && d <= 21) {
      const l = seatsLeft(x, counts[x.id]); const fill = x.seats_total ? (x.seats_total - l.total) / x.seats_total : 1
      if (fill < 0.5) items.push({ key: 'fill' + x.id, icon: Megaphone, title: t('h_act_fill', { title: x.title, n: l.total }), sub: t('h_act_fill_sub'), to: `/host/trips/${x.id}` })
    }
  }
  items.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent))
  if (!items.length) return <div className="card mt-3 flex items-center gap-3 p-4"><CheckCircle2 className="size-6 text-marigold-500" /><div><p className="font-semibold">{t('h_act_none')}</p><p className="muted text-sm">{t('h_act_none_sub')}</p></div></div>
  return (
    <ul className="card mt-3 divide-y hairline overflow-hidden">
      {items.slice(0, 6).map((x) => (
        <li key={x.key}><Link to={x.to} className="flex items-center gap-3 p-3.5 hover:bg-sand-100/60 dark:hover:bg-white/[.04]">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${x.urgent ? 'bg-marigold-500 text-ink-900' : 'bg-sand-100 text-ink-700 dark:bg-white/[.06] dark:text-sand-100'}`}><x.icon className="size-5" /></span>
          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{x.title}</span><span className="muted block truncate text-sm">{x.sub}</span></span>
          <ChevronRight className="muted size-4 shrink-0" />
        </Link></li>
      ))}
    </ul>
  )
}
