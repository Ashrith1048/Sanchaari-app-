import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Users, Sparkles } from 'lucide-react'
import type { Counts, Trip } from '../lib/supabase'
import { fmtRange, img, inr, photoCredit } from '../lib/format'
import { useT } from '../lib/i18n'
import { Avatar, SampleTag } from './ui'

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
  return (
    <Link to={`/app/trip/${trip.id}`} className={`card group block overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md ${wide ? 'w-72 shrink-0 snap-start' : ''}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-teal-100 dark:bg-night-800">
        {cover && <img src={img(cover, 700)} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.03]" />}
        <div className="absolute left-3 top-3 flex gap-1.5">
          {trip.is_sample && <SampleTag />}
          {eb && <span className="rounded-md bg-marigold-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink-900">{t('early_bird')}</span>}
        </div>
        {trip.cover_credit && <span className="absolute bottom-1.5 right-2 text-[10px] text-white/85 drop-shadow">{photoCredit(trip.cover_credit, lang === 'hi')}</span>}
      </div>
      <div className="p-3.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-500"><MapPin className="size-3.5" />{(lang === 'hi' && trip.place?.name_hi) || trip.place?.name || trip.start_city}</div>
        <h3 className="mt-1 line-clamp-2 font-semibold leading-snug">{trip.title}</h3>
        <div className="muted mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
          <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{fmtRange(trip.start_date, trip.end_date, lang)}</span>
          {trip.start_city && <span>{t('from_city', { city: trip.start_city })}</span>}
        </div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="flex items-center gap-2">
            {trip.host && <Avatar url={trip.host.avatar_url} name={trip.host.name} size={24} />}
            <span className="text-[13px]">
              {s.total === 0 ? <b className="text-red-600">{t('full')}</b> : <><Users className="mr-1 inline size-3.5" />{t('seats_left', { n: s.total })}</>}
              {s.women > 0 && <span className="ml-1.5 text-marigold-600"><Sparkles className="mr-0.5 inline size-3" />{t('women_left', { n: s.women })}</span>}
            </span>
          </div>
          <div className="text-right">
            {trip.kind === 'free' ? <span className="text-sm font-semibold text-teal-800 dark:text-teal-500">{t('free_trip')}</span> : <>
              {eb && <div className="muted text-xs line-through">{inr(trip.price_per_head)}</div>}
              <div className="font-semibold">{inr(price)}</div>
            </>}
          </div>
        </div>
      </div>
    </Link>
  )
}
