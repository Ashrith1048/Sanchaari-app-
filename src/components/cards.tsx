import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Users, Sparkles } from 'lucide-react'
import type { Counts, Trip } from '../lib/supabase'
import { fmtRange, img, inr, todayIST } from '../lib/format'
import { useT } from '../lib/i18n'
import { Avatar } from './ui'
import { SeatMeter, Tilt } from './fx'
import { seatsText, urgencyText, womenText } from './trips/words'

export function seatsLeft(t: Trip, c?: Counts) {
  const open = Math.max(0, t.seats_total - t.seats_women - (c?.open_taken ?? 0))
  const women = Math.max(0, t.seats_women - (c?.women_taken ?? 0))
  return { open, women, total: open + women }
}
export function priceNow(t: Trip, c?: Counts) {
  if (t.kind === 'free') return 0
  return t.early_bird_price != null && (c?.early_left ?? t.early_bird_seats) > 0 ? t.early_bird_price : t.price_per_head
}

export function TripCard({ trip, counts, wide }: { trip: Trip; counts?: Counts; wide?: boolean }) {
  const { t, lang } = useT()
  const s = seatsLeft(trip, counts)
  const price = priceNow(trip, counts)
  const eb = trip.kind === 'paid' && trip.early_bird_price != null && price === trip.early_bird_price
  const cover = trip.cover_url || trip.place?.photo_url
  const place = (lang === 'hi' && trip.place?.name_hi) || trip.place?.name || trip.start_city
  // days until it leaves, counted in India time; shown only when it is close
  const toGo = Math.round((new Date(trip.start_date + 'T00:00:00Z').getTime() - new Date(todayIST() + 'T00:00:00Z').getTime()) / 864e5)
  const soon = trip.status !== 'cancelled' && s.total > 0 && toGo >= 0 && toGo <= 14 ? (toGo === 0 ? t('tc_today') : toGo === 1 ? t('tc_tomorrow') : t('tc_in_days', { n: toGo })) : null
  return (
    <Tilt className={`rounded-[28px] ${wide ? 'w-[80vw] max-w-[320px] shrink-0 snap-center' : ''}`} max={5}>
      <Link to={`/app/trip/${trip.id}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[28px] bg-night-800 text-white shadow-[0_24px_50px_-24px_rgba(0,0,0,.6)]">
        {cover && <img src={img(cover, 800)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-[1.2s] ease-out group-hover:scale-[1.06]" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/10" />
        <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {eb && <span className="rounded-full bg-marigold-500 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[.14em] text-ink-900">{t('early_bird')}</span>}
            {soon && <span className="glass rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide">{soon}</span>}
          </div>
          <div className="glass rounded-2xl px-3 py-1.5 text-right leading-tight">
            {trip.kind === 'free' ? <span className="text-[13px] font-bold">{t('free_trip')}</span> : <>
              {eb && <div className="text-[10px] text-white/60 line-through">{inr(trip.price_per_head)}</div>}
              <div className="text-[15px] font-extrabold tracking-tight">{inr(price)}</div>
            </>}
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <div className="eyebrow flex items-center gap-1.5 text-marigold-400"><MapPin className="size-3" />{place}</div>
          <h3 className="mt-1.5 line-clamp-2 font-display text-[26px] leading-[1.05]">{trip.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] font-medium text-white/70">
            <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{fmtRange(trip.start_date, trip.end_date, lang)}</span>
            {trip.start_city && <span>{t('from_city', { city: trip.start_city })}</span>}
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            {trip.host && <Avatar url={trip.host.avatar_url} name={trip.host.name} size={26} />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[12px] font-semibold">
                {s.total === 0 ? <b className="text-red-400">{t('full')}</b> : urgencyText(t, s.total) ? <span className="text-marigold-400"><Users className="mr-1 inline size-3.5" />{urgencyText(t, s.total)}</span> : <span><Users className="mr-1 inline size-3.5" />{seatsText(t, s.total)}</span>}
                {s.women > 0 && <span className="text-marigold-400"><Sparkles className="mr-0.5 inline size-3" />{womenText(t, s.women)}</span>}
              </div>
              <SeatMeter taken={trip.seats_total - s.total} total={trip.seats_total} className="mt-1.5" />
            </div>
          </div>
        </div>
      </Link>
    </Tilt>
  )
}
