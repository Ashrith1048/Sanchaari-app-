import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { MapPin } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { fmtRange, img } from '../../lib/format'
import type { PassportData } from '../../pages/app/PassportBook'

/** Trips a traveller has completed, shown as postcards with a passport stamp in the corner. */
export function TravelledTrips({ trips }: { trips: PassportData['trips'] }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  if (!trips.length) return <p className="muted p-8 text-center">{t('pf_no_travelled')}</p>
  return (
    <div className="grid gap-4 p-5 sm:grid-cols-2">
      {[...trips].sort((a, b) => b.start_date.localeCompare(a.start_date)).map((x, k) => {
        const name = (lang === 'hi' && x.place_hi) || x.place || x.title
        return (
          <motion.div key={x.trip_id} initial={reduce ? false : { opacity: 0, y: 20, rotate: k % 2 ? 1.5 : -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 22, delay: Math.min(k, 6) * 0.06 }}>
            <Link to={`/app/trip/${x.trip_id}`} className="press group relative block overflow-hidden rounded-3xl bg-night-900 text-white">
              <div className="relative aspect-[16/10]">
                {x.photos[0] ? <img src={img(x.photos[0], 700)} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="size-full bg-gradient-to-br from-night-800 to-night-950" />}
                <div className="absolute inset-0 bg-gradient-to-t from-night-950/90 via-night-950/20 to-transparent" />
                <span className="absolute right-3 top-3 grid size-16 rotate-[-12deg] place-items-center rounded-full border-[3px] border-double border-marigold-400 text-center text-[8px] font-extrabold uppercase leading-tight tracking-wider text-marigold-400 backdrop-blur-[2px]">
                  <span className="px-1">{t('pf_done_stamp')}<br /><span className="font-display text-[11px] normal-case tracking-normal">{x.start_date.slice(0, 4)}</span></span>
                </span>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="font-display text-[22px] leading-tight">{name}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-white/70"><MapPin className="size-3.5" />{x.state ? x.state + ' · ' : ''}{fmtRange(x.start_date, x.end_date, lang)}</div>
              </div>
            </Link>
          </motion.div>
        )
      })}
    </div>
  )
}
