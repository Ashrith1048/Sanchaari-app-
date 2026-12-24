import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, MapPin, Map as MapIcon, TrainFront, Mountain, Waves, Leaf, Wallet, Bike, Landmark, Soup, Trees, MountainSnow, ArrowRight } from 'lucide-react'
import { motion } from 'motion/react'
import { SearchSheet } from '../../components/SearchSheet'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Place, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, fitsWeekend, img, todayIST, weekends } from '../../lib/format'
import { TripCard } from '../../components/cards'
import { Avatar, Empty, SampleTag, Spinner, Seg } from '../../components/ui'
import { GuestBanner } from './Home'

export const VIBES = ['trek', 'beach', 'slow', 'budget', 'ride', 'culture', 'food', 'nature', 'mountains']
type Person = { id: string; handle: string; name: string; avatar_url: string | null; home_city: string; travel_styles: string[]; account_type: string; is_sample: boolean }

export default function Explore() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') ?? '')
  const [vibe, setVibe] = useState<string>(sp.get('vibe') ?? '')
  const [when, setWhen] = useState<string>(sp.get('when') ?? 'any')
  const [budget, setBudget] = useState<string>(sp.get('budget') ?? '')
  const [tab, setTab] = useState<'trips' | 'places' | 'people'>((sp.get('tab') as 'trips') ?? 'trips')
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [places, setPlaces] = useState<Place[]>([])
  const [people, setPeople] = useState<Person[] | null>(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => { setSp((p) => { p.set('tab', tab); vibe ? p.set('vibe', vibe) : p.delete('vibe'); when !== 'any' ? p.set('when', when) : p.delete('when'); q ? p.set('q', q) : p.delete('q'); budget ? p.set('budget', budget) : p.delete('budget'); return p }, { replace: true }) }, [tab, vibe, when, q, budget]) // eslint-disable-line

  useEffect(() => {
    sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', todayIST()).order('start_date').limit(100)
      .then(async ({ data }) => { const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) })
    sb.from('sn_places').select('*').order('sort').then(({ data }) => setPlaces((data ?? []) as Place[]))
  }, [])
  useEffect(() => {
    if (tab !== 'people') return
    const h = setTimeout(() => sb.rpc('sn_discover_people', { p_q: q, p_city: '', p_limit: 40 }).then(({ data }) => setPeople((data ?? []) as Person[])), 250)
    return () => clearTimeout(h)
  }, [q, tab])

  const sats = weekends(8)
  const freeSats = me?.profile.free_weekends ?? []
  const filtered = useMemo(() => {
    if (!trips) return null
    const ql = q.trim().toLowerCase()
    const today = todayIST()
    return trips.filter((x) => {
      if (vibe && !x.vibes.includes(vibe) && !(x.place?.vibes ?? []).includes(vibe)) return false
      if (ql && ![x.title, x.place?.name, x.place?.name_hi, x.place?.state, x.start_city, x.host?.name].some((v) => (v ?? '').toLowerCase().includes(ql))) return false
      if (when === 'wk1' && !fitsWeekend(x.start_date, x.end_date, sats[0])) return false
      if (when === 'wk2' && !fitsWeekend(x.start_date, x.end_date, sats[1])) return false
      if (when === '30' && x.start_date > addDays(today, 30)) return false
      const pr = x.kind === 'free' ? 0 : x.early_bird_price ?? x.price_per_head
      if (budget === 'free' && pr > 0) return false
      if (budget === 'u3' && pr > 3000) return false
      if (budget === '3to6' && (pr < 3000 || pr > 6000)) return false
      if (budget === 'o6' && pr <= 6000) return false
      if (when === 'free' && !freeSats.some((s) => fitsWeekend(x.start_date, x.end_date, s))) return false
      return true
    })
  }, [trips, vibe, q, when, budget, freeSats.join()]) // eslint-disable-line
  const fplaces = places.filter((p) => (!vibe || p.vibes.includes(vibe)) && (!q || [p.name, p.name_hi, p.state].some((v) => v.toLowerCase().includes(q.toLowerCase()))))

  return (
    <div className="mx-auto max-w-5xl">
      <div className="safe-t sticky top-0 z-30 space-y-4 border-b hairline bg-sand-50/95 px-5 pb-3 pt-3 backdrop-blur dark:bg-night-950/95">
        <button type="button" onClick={() => setSearching(true)} className="field relative flex w-full items-center pl-11 text-left" aria-label={t('explore_search')}><Search className="muted absolute left-3.5 top-3 size-5" /><span className={q ? '' : 'muted'}>{q || t('explore_search')}</span>{q && <span role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); setQ('') }} className="muted ml-auto pr-1 text-sm font-semibold">{t('clear')}</span>}</button>
        <Seg value={tab} onChange={setTab} options={[{ v: 'trips', l: t('trips') }, { v: 'places', l: t('places') }, { v: 'people', l: t('people') }]} />
        {tab !== 'people' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          <button className={`chip shrink-0 ${!vibe ? 'chip-on' : ''}`} aria-pressed={!vibe} onClick={() => setVibe('')}>{t('vibe')}: {lang === 'hi' ? 'सब' : 'All'}</button>
          {VIBES.map((v) => <button key={v} className={`chip shrink-0 ${vibe === v ? 'chip-on' : ''}`} onClick={() => setVibe(vibe === v ? '' : v)}>{t('v_' + v)}</button>)}
        </div>}
        {tab === 'trips' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {[['any', t('any_time')], ['wk1', t('this_wknd')], ['wk2', t('next_wknd')], ['30', t('this_month')], ['free', t('my_free')]].map(([v, l]) => <button key={v} className={`chip shrink-0 ${when === v ? 'chip-on' : ''}`} onClick={() => setWhen(when === v ? 'any' : v)}>{l}</button>)}
        </div>}
        {tab === 'trips' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {[['free', t('b_free')], ['u3', t('b_u3')], ['3to6', t('b_3to6')], ['o6', t('b_o6')]].map(([v, l]) => <button key={v} className={`chip shrink-0 ${budget === v ? 'chip-on' : ''}`} aria-pressed={budget === v} onClick={() => setBudget(budget === v ? '' : v)}>{l}</button>)}
        </div>}
      </div>
      <SearchSheet open={searching} initial={q} places={places} trips={trips} onClose={(v) => { setSearching(false); if (v != null) setQ(v) }} />
      <GuestBanner />
      {tab === 'trips' && !q && !vibe && when === 'any' && !budget && <ExploreHome places={places} trips={trips} onVibe={setVibe} />}
      <div className="grid grid-cols-2 gap-3 px-5 pt-4">
        <Link to="/app/map" viewTransition className="group relative overflow-hidden rounded-3xl bg-night-900 p-5 text-white">
          <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-marigold-500/30 blur-2xl transition group-hover:scale-125" />
          <MapIcon className="relative size-6 text-marigold-400" /><div className="relative mt-3 font-display text-[20px] leading-tight">{t('map_title')}</div><div className="relative text-[12px] text-white/60">{t('map_l_photos')} · {t('map_l_scam')}</div>
        </Link>
        <Link to="/app/connect" className="group relative overflow-hidden rounded-3xl border hairline bg-white/60 p-5 dark:bg-white/[.04]">
          <TrainFront className="size-6" /><div className="mt-3 font-display text-[20px] leading-tight">{t('nav_connect')}</div><div className="muted text-[12px]">{t('cn_train')} · {t('cn_bus')}</div>
        </Link>
      </div>
      <div className="p-5">
        {tab === 'trips' && (when === 'free' && freeSats.length === 0
          ? <Empty text={t('free_wknd_none')} action={<Link to={me ? '/app/settings#weekends' : '/app/login'} className="font-semibold text-teal-800 underline dark:text-teal-500">{t('set_free')}</Link>} />
          : !filtered ? <Spinner /> : filtered.length === 0 ? <Empty text={t('no_results')} />
          : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filtered.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} />)}</div>)}
        {tab === 'places' && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {fplaces.map((p) => (
            <Link key={p.slug} to={`/app/place/${p.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 to-teal-600">
              {p.photo_url && <img src={img(p.photo_url, 500)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-white"><div className="font-display text-lg font-semibold leading-tight">{lang === 'hi' ? p.name_hi || p.name : p.name}</div><div className="text-xs text-white/80">{p.state}</div></div>
              {trips && <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-bold text-ink-900">{trips.filter((x) => x.place_slug === p.slug).length} {t('trips').toLowerCase()}</span>}
            </Link>
          ))}
        </div>}
        {tab === 'people' && (!people ? <Spinner /> : people.length === 0 ? <Empty text={t('no_results')} /> : <ul className="divide-y hairline">
          {people.map((p) => (
            <li key={p.id}><Link to={`/app/u/${p.handle}`} className="flex items-center gap-3 py-3">
              <Avatar url={p.avatar_url} name={p.name} size={48} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 font-semibold"><span className="truncate">{p.name}</span>{p.is_sample && <SampleTag />}{p.account_type === 'host' && <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-night-800 dark:text-teal-500">Host</span>}</div>
                <div className="muted flex items-center gap-1 text-sm"><MapPin className="size-3" />{p.home_city || '—'}{p.travel_styles.length > 0 && <> · {p.travel_styles.slice(0, 3).map((s) => t('v_' + s)).join(', ')}</>}</div></div>
            </Link></li>
          ))}
        </ul>)}
      </div>
    </div>
  )
}

const VIBE_ICON: Record<string, typeof Mountain> = { trek: Mountain, beach: Waves, slow: Leaf, budget: Wallet, ride: Bike, culture: Landmark, food: Soup, nature: Trees, mountains: MountainSnow }

/** What Explore opens on: places people are heading to, and a way in by vibe. */
function ExploreHome({ places, trips, onVibe }: { places: Place[]; trips: Trip[] | null; onVibe: (v: string) => void }) {
  const { t, lang } = useT()
  const ranked = [...places].filter((p) => p.photo_url).sort((a, b) => (trips?.filter((x) => x.place_slug === b.slug).length ?? 0) - (trips?.filter((x) => x.place_slug === a.slug).length ?? 0)).slice(0, 8)
  return (
    <div className="pt-6">
      <div className="flex items-end justify-between px-5"><h2 className="font-display text-[22px] font-semibold leading-tight">{t('ex_heading')}</h2><Link to="/app/map" className="inline-flex items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{t('map_title')}<ArrowRight className="size-3.5" /></Link></div>
      <div className="no-scrollbar mt-4 flex snap-x snap-proximity gap-3 overflow-x-auto scroll-px-5 px-5 pb-2">
        {ranked.map((p, k) => {
          const n = trips?.filter((x) => x.place_slug === p.slug).length ?? 0
          return (
            <motion.div key={p.slug} className="shrink-0 snap-start" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05, type: 'spring', stiffness: 300, damping: 28 }}>
              <Link to={`/app/place/${p.slug}`} className="press group relative block h-[260px] w-[190px] overflow-hidden rounded-[26px] bg-night-800">
                <img src={img(p.photo_url!, 500)} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                {k === 0 && <span className="absolute left-3 top-3 rounded-full bg-marigold-500 px-2.5 py-1 text-[11px] font-extrabold text-ink-900">{t('ex_top')}</span>}
                <div className="absolute inset-x-4 bottom-4 text-white"><div className="font-display text-[22px] leading-none">{lang === 'hi' ? p.name_hi || p.name : p.name}</div><div className="mt-1 text-[12px] text-white/70">{p.state}{n > 0 ? ` · ${n} ${t(n === 1 ? 'ex_trip' : 'ex_trips')}` : ''}</div></div>
              </Link>
            </motion.div>)
        })}
      </div>
      <h2 className="mt-8 px-5 font-display text-[22px] font-semibold leading-tight">{t('ex_by_vibe')}</h2>
      <div className="mt-4 grid grid-cols-3 gap-2.5 px-5">
        {VIBES.map((v, k) => { const I = VIBE_ICON[v] ?? Mountain; return (
          <motion.button key={v} onClick={() => onVibe(v)} className="press flex flex-col items-start gap-6 rounded-2xl border hairline bg-white/60 p-3.5 text-left dark:bg-white/[.04]"
            initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 + k * 0.03, type: 'spring', stiffness: 380, damping: 26 }}>
            <span className="grid size-9 place-items-center rounded-xl bg-marigold-500 text-ink-900"><I className="size-[18px]" /></span><span className="text-[14px] font-bold">{t('v_' + v)}</span>
          </motion.button>) })}
      </div>
      <h2 className="mt-8 px-5 font-display text-[22px] font-semibold leading-tight">{t('ex_all')}</h2>
    </div>
  )
}
