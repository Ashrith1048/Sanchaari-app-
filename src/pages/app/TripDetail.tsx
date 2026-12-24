import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Check, Clock, Flag, MapPin, Share2, Star, Users, X, Bus, BedDouble, Sparkles, MessageCircle } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Booking, type Counts, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { BookingSteps } from '../../components/BookingSteps'
import { DayTimeline } from '../../components/TripTracker'
import { DepthCarousel } from '../../components/DepthCarousel'
import { PeggedPostcards } from '../../components/Postcards'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtDateTime, fmtRange, img, inr, left, nights, todayIST } from '../../lib/format'
import { Avatar, Button, NameLine, SampleTag, Sheet, Spinner, useToast, Verified } from '../../components/ui'
import { motion, useScroll, useTransform } from 'motion/react'
import { EASE, SeatMeter, WordReveal } from '../../components/fx'
import { seatsLeft, priceNow } from '../../components/cards'
import { ReportSheet } from '../../components/ReportSheet'
import { share } from '../../components/PostCard'

type Member = { id: string; handle: string | null; name: string; avatar_url: string | null; is_sample: boolean; hidden: boolean }
type Review = { rating: number; body: string; created_at: string; user_id: string; author: { name: string; handle: string } }
type Host = { status: string; brand_name: string; instagram: string; city: string } | null

export function List({ title, items, icon }: { title: string; items: string[]; icon?: 'check' | 'x' }) {
  if (!items?.length) return null
  return (
    <section className="mt-6"><h3 className="mb-2 font-semibold">{title}</h3>
      <ul className="space-y-1.5">{items.map((x, i) => <li key={i} className="flex gap-2 text-[15px]">{icon === 'x' ? <X className="mt-0.5 size-4 shrink-0 text-ink-500" /> : <Check className="mt-0.5 size-4 shrink-0 text-teal-700 dark:text-marigold-400" />}<span>{x}</span></li>)}</ul>
    </section>
  )
}

export default function TripDetail() {
  const { id } = useParams(); const nav = useNavigate()
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const { scrollY } = useScroll(); const heroY = useTransform(scrollY, [0, 600], [0, 140])
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined)
  const [counts, setCounts] = useState<Counts | undefined>()
  const [days, setDays] = useState<{ day_no: number; title: string; details: string }[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [crowd, setCrowd] = useState<{ going: number; women: number; men: number; other: number } | null>(null)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [reviews, setReviews] = useState<Review[]>([])
  const [host, setHost] = useState<Host>(null)
  const [hostStats, setHostStats] = useState<{ rating: number | null; rating_count: number; trips_hosted: number } | null>(null)
  const [ask, setAsk] = useState(false); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false)
  const [rep, setRep] = useState(false); const [cancelOpen, setCancelOpen] = useState(false)
  const [rv, setRv] = useState({ rating: 5, body: '' })

  const load = useCallback(async () => {
    const { data } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', id!).maybeSingle()
    setTrip((data as Trip) ?? null)
    if (!data) return
    const tr = data as Trip
    const [c, d, r, h, gp] = await Promise.all([
      seatCounts([tr.id]),
      sb.from('sn_trip_days').select('day_no,title,details').eq('trip_id', tr.id).order('day_no'),
      sb.from('sn_reviews').select('rating,body,created_at,user_id,author:sn_profiles!sn_reviews_user_id_fkey(name,handle)').eq('trip_id', tr.id).order('created_at', { ascending: false }),
      sb.from('sn_hosts').select('status,brand_name,instagram,city').eq('id', tr.host_id).maybeSingle(),
      tr.host ? sb.rpc('sn_get_profile', { p_handle: tr.host.handle }) : Promise.resolve({ data: null }),
    ])
    sb.rpc('sn_trip_crowd', { p_trip: tr.id }).then(({ data }) => setCrowd(data as typeof crowd))
    setCounts(c[tr.id]); setDays(d.data ?? []); setReviews((r.data as unknown as Review[]) ?? []); setHost((h.data as Host) ?? null)
    if (gp.data) setHostStats(gp.data as { rating: number | null; rating_count: number; trips_hosted: number })
    if (me) {
      const [b, m] = await Promise.all([
        sb.from('sn_bookings').select('*').eq('trip_id', tr.id).eq('user_id', me.profile.id).maybeSingle(),
        sb.rpc('sn_trip_members', { p_trip: tr.id }),
      ])
      setBooking((b.data as Booking) ?? null); setMembers((m.data as Member[]) ?? [])
    }
  }, [id, me?.profile.id]) // eslint-disable-line
  useEffect(() => { load() }, [load])

  if (trip === undefined) return <Spinner className="py-24" />
  if (trip === null) return <div className="p-8 text-center"><p className="muted">This trip is not available.</p><Link to="/app/explore" className="mt-3 inline-block font-semibold text-teal-800 dark:text-marigold-400">{t('nav_explore')}</Link></div>

  const s = seatsLeft(trip, counts)
  const price = priceNow(trip, counts)
  const isHost = me?.profile.id === trip.host_id
  const ended = trip.end_date < todayIST() || trip.status === 'completed'
  const notOpen = trip.drop_at && new Date(trip.drop_at) > new Date()
  const cover = trip.cover_url || trip.place?.photo_url
  const canReview = booking?.status === 'confirmed' && ended && !reviews.some((r) => r.user_id === me?.profile.id)

  const requestSeat = async () => {
    setBusy(true)
    const { error } = await sb.rpc('sn_request_seat', { p_trip: trip.id, p_note: note })
    setBusy(false)
    if (error) {
      const m = error.message
      toast(m.includes('full') ? t('full') : m.includes('travellers_only') ? t('traveller_only') : m.includes('not_open_yet') ? t('not_open', { when: fmtDateTime(trip.drop_at!, lang) }) : m.includes('declined_before') ? t('req_declined') : t('something_wrong'))
      return
    }
    setAsk(false); toast(t('req_sent')); load()
  }
  const cancelMine = async () => {
    if (!booking) return
    setBusy(true)
    const { data, error } = await sb.rpc('sn_cancel_my_booking', { p_booking: booking.id })
    setBusy(false); setCancelOpen(false)
    if (error) { toast(t('something_wrong')); return }
    const refund = (data as { refund: number })?.refund ?? 0
    toast(refund > 0 ? `${t('status_refunded')}: ${inr(refund)}` : t('status_cancelled')); load()
  }
  const review = async () => {
    if (!me) return
    const { error } = await sb.from('sn_reviews').insert({ trip_id: trip.id, user_id: me.profile.id, rating: rv.rating, body: rv.body })
    if (error) toast(t('something_wrong')); else { toast(t('saved_ok')); load() }
  }
  const messageHost = async () => {
    if (!me) { nav('/app/login'); return }
    const { data, error } = await sb.rpc('sn_start_thread', { p_other: trip.host_id })
    if (error) { toast(error.message.includes('request_limit') ? t('request_limit') : t('something_wrong')); return }
    nav(`/app/m/${data}`)
  }

  let cta: React.ReactNode
  if (trip.status === 'cancelled') cta = <p className="text-sm font-medium text-red-600">{t('cancelled_trip')}</p>
  else if (ended) cta = <p className="muted text-sm">{t('completed_trip')}</p>
  else if (!me) cta = <Button className="flex-1" onClick={() => nav('/app/login', { state: { from: `/app/trip/${trip.id}` } })}>{t('ask_seat')}</Button>
  else if (isHost) cta = <Link className="flex-1" to={me.profile.account_type === 'host' ? `/host/trips/${trip.id}` : '/app/trips?tab=listed'}><Button className="w-full" variant="outline">{t('manage_requests')}</Button></Link>
  else if (me.profile.account_type !== 'traveller') cta = <p className="muted text-sm">{t('traveller_only')}</p>
  else if (booking?.status === 'requested') cta = <><span className="flex-1 text-sm font-medium"><Clock className="mr-1 inline size-4" />{t('status_requested')}</span><Button variant="ghost" size="sm" busy={busy} onClick={cancelMine}>{t('cancel')}</Button></>
  else if (booking?.status === 'approved' && booking.pay_by && new Date(booking.pay_by) > new Date()) cta = <Link className="flex-1" to={`/app/checkout/${booking.id}`}><Button variant="accent" className="w-full">{t('pay_now', { amount: inr(booking.total) })} · {left(booking.pay_by, lang)}</Button></Link>
  else if (booking?.status === 'confirmed') cta = <><Link className="flex-1" to={`/app/room/${trip.id}`}><Button className="w-full">{t('open_room')}</Button></Link><Button variant="ghost" size="sm" onClick={() => setCancelOpen(true)}>{t('cancel_seat')}</Button></>
  else if (booking?.status === 'declined') cta = <p className="muted text-sm">{t('req_declined')}</p>
  else if (notOpen) cta = <p className="text-sm font-medium"><Clock className="mr-1 inline size-4" />{t('not_open', { when: fmtDateTime(trip.drop_at!, lang) })}</p>
  else if (s.total === 0) cta = <p className="font-semibold text-red-600">{t('full')}</p>
  else cta = <Button variant="accent" className="flex-1" onClick={() => setAsk(true)}>{t('ask_seat')}</Button>

  return (
    <div className="mx-auto max-w-3xl pb-28">
      <div className="relative h-[68svh] max-h-[620px] min-h-[420px] w-full overflow-hidden bg-night-800 text-white sm:rounded-b-[36px]">
        {cover && <motion.img initial={{ scale: 1.18 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: EASE }} style={{ y: heroY }} src={img(cover, 1400)} alt="" className="size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-black/30 to-black/40" />
        <div className="absolute inset-x-0 bottom-0 px-5 pb-7">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.8, ease: EASE }} className="flex flex-wrap items-center gap-2">
            {trip.is_sample && <SampleTag />}
            <span className="eyebrow text-marigold-400">{(lang === 'hi' && trip.place?.name_hi) || trip.place?.name}{trip.place?.state ? ` · ${trip.place.state}` : ''}</span>
          </motion.div>
          <h1 className="mt-2 font-display text-[44px] leading-[.98] sm:text-[60px]"><WordReveal text={trip.title} delay={0.25} /></h1>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.8 }} className="mt-4">
            <div className="flex items-center justify-between text-[13px] font-semibold text-white/80"><span>{s.total === 0 ? t('full') : t('seats_left', { n: s.total })}</span><span>{trip.seats_total - s.total}/{trip.seats_total}</span></div>
            <SeatMeter taken={trip.seats_total - s.total} total={trip.seats_total} className="mt-2 !h-1.5" />
          </motion.div>
        </div>
        <div className="safe-t absolute inset-x-0 top-0 flex justify-between p-3">
          <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app/explore'))} className="glass grid size-10 place-items-center rounded-full text-white transition active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
          <div className="flex gap-2">
            <button onClick={() => share(`/app/trip/${trip.id}`, trip.title, toast, t, { type: 'trip', id: trip.id })} className="glass grid size-10 place-items-center rounded-full text-white transition active:scale-90" aria-label={t('share_trip')}><Share2 className="size-5" /></button>
            {me && !isHost && <button onClick={() => setRep(true)} className="glass grid size-10 place-items-center rounded-full text-white transition active:scale-90" aria-label={t('report_trip')}><Flag className="size-5" /></button>}
          </div>
        </div>
      </div>

      <div className="px-5 pt-5">
        <Link to={trip.place ? `/app/place/${trip.place.slug}` : '#'} className="inline-flex items-center gap-1.5 text-[13px] font-bold text-teal-800 dark:text-teal-400"><MapPin className="size-4" />{(lang === 'hi' && trip.place?.name_hi) || trip.place?.name}</Link>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[15px]">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4 text-teal-700 dark:text-marigold-400" />{fmtRange(trip.start_date, trip.end_date, lang)} · {nights(trip.start_date, trip.end_date)}N</span>
          {trip.start_city && <Link to={`/app/map?city=${encodeURIComponent(trip.start_city)}`} className="inline-flex items-center gap-1.5 underline-offset-2 hover:underline"><MapPin className="size-4 text-teal-700 dark:text-marigold-400" />{t('from_city', { city: trip.start_city })}</Link>}
          <span className="inline-flex items-center gap-1.5"><Users className="size-4 text-teal-700 dark:text-marigold-400" />{s.total === 0 ? t('full') : t('seats_left', { n: s.total })}</span>
        </div>
        {trip.seats_women > 0 && <p className="mt-3 flex items-center gap-2 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900"><Sparkles className="size-4 text-marigold-600" />{t('women_seats_note', { n: trip.seats_women, total: trip.seats_total })} {s.women > 0 && s.women < trip.seats_women && t('women_open', { n: s.women })}</p>}
        {trip.status === 'cancelled' && <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{t('cancelled_trip')}</p>}
        {notOpen && <p className="mt-3 rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900 dark:bg-night-800 dark:text-teal-100"><Clock className="mr-1 inline size-4" />{t('opens_at', { when: fmtDateTime(trip.drop_at!, lang) })}{trip.followers_early && ` · ${t('early_access')}`}</p>}

        {trip.host && (
          <div className="card mt-5 flex items-center gap-3 p-5">
            <Link to={`/app/u/${trip.host.handle}`}><Avatar url={trip.host.avatar_url} name={trip.host.name} size={52} /></Link>
            <div className="min-w-0 flex-1">
              <div className="muted text-xs">{t('trip_host')}</div>
              <div className="flex items-center gap-1.5"><NameLine p={trip.host} />{host?.status === 'approved' && <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-night-800 dark:text-teal-500">Host</span>}</div>
              <div className="muted text-sm">{host?.brand_name && host.brand_name !== trip.host.name ? host.brand_name + ' · ' : ''}{hostStats?.rating ? <><Star className="mb-0.5 inline size-3.5 fill-marigold-500 text-marigold-500" /> {t('host_rating', { r: hostStats.rating, n: hostStats.rating_count })}</> : t('new_host')}{hostStats ? ` · ${hostStats.trips_hosted} ${t(hostStats.trips_hosted === 1 ? 'trip_hosted_1' : 'trips_hosted')}` : ''}</div>
            </div>
            {!isHost && <button onClick={messageHost} className="grid size-10 place-items-center rounded-full border hairline" aria-label={t('message')}><MessageCircle className="size-5" /></button>}
          </div>
        )}

        {booking && ['requested', 'approved', 'confirmed'].includes(booking.status) && !ended && <section className="card mt-6 p-5"><div className="eyebrow muted mb-4">{t('bs_title')}</div><BookingSteps done={booking.status === 'requested' ? 1 : booking.status === 'approved' ? 2 : 4} /></section>}
        {/* Outside the group people see only how many are going and the mix. Names are for members. */}
        <section className="card mt-6 p-5">
          <h3 className="font-semibold">{t('crowd_title')}</h3>
          {crowd && crowd.going > 0 ? <>
            <div className="mt-2 flex items-baseline gap-2"><span className="font-display text-[34px] leading-none">{crowd.going}</span><span className="muted text-sm">{crowd.women} {t(crowd.women === 1 ? 'c_woman' : 'c_women')} · {crowd.men} {t(crowd.men === 1 ? 'c_man' : 'c_men')}{crowd.other > 0 ? (crowd.other === 1 ? t('crowd_other_1') : t('crowd_other', { o: crowd.other })) : ''}</span></div>
            <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
              <div className="bg-marigold-500" style={{ width: `${(crowd.women / crowd.going) * 100}%` }} />
              <div className="bg-teal-700 dark:bg-teal-400" style={{ width: `${(crowd.men / crowd.going) * 100}%` }} />
            </div>
          </> : crowd ? <p className="muted mt-1 text-sm">{t('crowd_none')}</p> : <div className="mt-2 h-9 w-24 animate-pulse rounded-lg bg-black/5 dark:bg-white/10" />}
          {members.length > 0 ? (
            <div className="mt-5 pb-6"><div className="eyebrow muted mb-3">{t('members_title')}</div>
              <DepthCarousel items={members.map((m) => ({ key: m.id, node: m.hidden
                ? <div className="grid h-full place-items-center rounded-3xl border hairline bg-sand-100 p-4 text-center dark:bg-night-800"><div><Avatar name="?" size={64} /><div className="mt-3 text-sm font-semibold">{t('hidden_member')}</div></div></div>
                : <Link to={`/app/u/${m.handle}`} className="relative block h-full overflow-hidden rounded-3xl bg-night-900 text-white shadow-[0_20px_40px_-20px_rgba(0,0,0,.8)]">
                    {m.avatar_url ? <img src={m.avatar_url} alt="" className="absolute inset-0 size-full object-cover" /> : <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-night-700 to-night-900"><Avatar name={m.name} size={72} /></div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                    <div className="absolute inset-x-3 bottom-3"><div className="truncate font-bold">{m.name.split(' ')[0]}</div><div className="truncate text-[12px] text-white/70">@{m.handle}</div></div>
                  </Link> }))} />
            </div>
          ) : crowd && crowd.going > 0 && <p className="muted mt-3 text-xs">{t('crowd_private')}</p>}
        </section>

        {trip.summary && <p className="mt-6 whitespace-pre-line text-[16px] leading-relaxed">{trip.summary}</p>}

        {days.length > 0 && <section className="mt-6"><h3 className="mb-3 font-semibold">{t('trip_plan')}</h3>
          <DayTimeline days={days} trip={trip} /></section>}

        {trip.pickup_points?.length > 0 && <section className="mt-6"><h3 className="mb-2 font-semibold">{t('pickup')}</h3>
          <ul className="space-y-2">{trip.pickup_points.map((p, i) => <li key={i} className="flex justify-between gap-3 rounded-xl bg-sand-100 px-3.5 py-2.5 text-[15px] dark:bg-night-800"><span>{p.place}</span><span className="muted shrink-0">{p.time}</span></li>)}</ul></section>}

        <div className="grid gap-x-8 sm:grid-cols-2"><List title={t('included')} items={trip.inclusions} /><List title={t('excluded')} items={trip.exclusions} icon="x" /></div>
        <div className="grid gap-x-8 sm:grid-cols-2"><List title={t('dos')} items={trip.dos} /><List title={t('donts')} items={trip.donts} icon="x" /></div>
        {(trip.stay || trip.transport) && <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {trip.stay && <div className="card p-5"><BedDouble className="mb-1 size-5 text-teal-700 dark:text-marigold-400" /><div className="muted text-xs">{t('stay')}</div><div className="font-medium">{trip.stay}</div></div>}
          {trip.transport && <div className="card p-5"><Bus className="mb-1 size-5 text-teal-700 dark:text-marigold-400" /><div className="muted text-xs">{t('transport')}</div><div className="font-medium">{trip.transport}</div></div>}
        </div>}
        {trip.cancel_policy && <section className="mt-6"><h3 className="mb-1 font-semibold">{t('policy')}</h3><p className="muted text-[15px]">{trip.cancel_policy}</p></section>}

        {(reviews.length > 0 || canReview) && <section className="mt-8"><h3 className="mb-3 font-semibold">{t('reviews')}</h3>
          {canReview && <div className="card mb-4 p-5">
            <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => setRv({ ...rv, rating: n })} aria-label={`${n}`}><Star className={`size-7 ${n <= rv.rating ? 'fill-marigold-500 text-marigold-500' : 'text-sand-200'}`} /></button>)}</div>
            <textarea className="field mt-3 min-h-20" placeholder={t('review_ph')} maxLength={600} value={rv.body} onChange={(e) => setRv({ ...rv, body: e.target.value })} />
            <Button className="mt-3" onClick={review}>{t('write_review')}</Button>
          </div>}
          <PeggedPostcards cards={reviews.filter((r) => r.body).map((r, i) => ({ key: String(i), body: r.body, rating: r.rating, name: r.author?.name ?? '', handle: r.author?.handle, where: trip.place?.name, when: fmtDate(r.created_at, lang) }))} />
        </section>}
      </div>

      <div className="safe-b pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 lg:left-72">
        <motion.div initial={{ y: 100 }} animate={{ y: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 260, damping: 28 }} className="pointer-events-auto mx-auto flex max-w-3xl items-center gap-3 rounded-[26px] border border-black/5 bg-white/80 px-5 py-3 shadow-[0_20px_50px_-20px_rgba(0,0,0,.5)] backdrop-blur-2xl dark:border-white/10 dark:bg-night-800/80">
          {trip.status === 'published' && !ended && <div className="shrink-0">
            {trip.kind === 'free' ? <div className="font-semibold text-teal-800 dark:text-teal-500">{t('free_trip')}</div> : <>
              <div className="text-[20px] font-extrabold leading-tight tracking-tight">{inr(price)}{price !== trip.price_per_head && <span className="muted ml-1.5 text-sm font-normal line-through">{inr(trip.price_per_head)}</span>}</div>
              <div className="muted text-xs">{t('per_head')}</div>
            </>}
          </div>}
          <div className="flex flex-1 items-center justify-end gap-2">{cta}</div>
        </motion.div>
      </div>

      <Sheet open={ask} onClose={() => setAsk(false)} title={t('ask_seat')}>
        <p className="muted text-sm">{trip.title} · {fmtRange(trip.start_date, trip.end_date, lang)}</p>
        <label className="mt-4 block"><span className="label">{t('ask_note')}</span><textarea className="field min-h-24" placeholder={t('ask_note_ph')} maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {trip.kind === 'paid' && <p className="muted mt-3 text-sm">{t('pay_held')}</p>}
        <Button variant="accent" className="mt-4 w-full" busy={busy} onClick={requestSeat}>{t('send')}</Button>
      </Sheet>
      <Sheet open={cancelOpen} onClose={() => setCancelOpen(false)} title={t('cancel_confirm')}>
        <p className="text-[15px]">{t('cancel_refund_rule')}</p>
        <div className="mt-5 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setCancelOpen(false)}>{t('no')}</Button><Button variant="danger" className="flex-1" busy={busy} onClick={cancelMine}>{t('cancel_seat')}</Button></div>
      </Sheet>
      <ReportSheet open={rep} onClose={() => setRep(false)} type="trip" id={trip.id} />
    </div>
  )
}
export { Verified }
