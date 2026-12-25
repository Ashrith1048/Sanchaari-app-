import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, MapPin, Map as MapIcon, TrainFront, Mountain, Waves, Leaf, Wallet, Bike, Landmark, Soup, Trees, MountainSnow, ArrowRight, X, RotateCcw, Compass, ChevronRight, UserSearch, CalendarHeart } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PlaceLink } from '../../components/explore/PlaceLink'
import { ResultCount } from '../../components/explore/ResultCount'
import { SearchSheet } from '../../components/SearchSheet'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Place, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, fitsWeekend, img, todayIST, weekends } from '../../lib/format'
import { TripCard } from '../../components/cards'
import { Avatar, Empty, Shimmer, Spinner, Seg } from '../../components/ui'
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
  const reduce = useReducedMotion()
  // press / anywhere on Explore to jump into search
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const el = e.target as HTMLElement; if (e.key === '/' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test(el.tagName) && !el.isContentEditable) { e.preventDefault(); setSearching(true) } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])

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

  const filtersOn = !!(q || vibe || when !== 'any' || budget)
  const clearAll = () => { setQ(''); setVibe(''); setWhen('any'); setBudget('') }
  const tripCount = (slug: string) => trips?.filter((x) => x.place_slug === slug).length ?? 0
  const countText = tab === 'trips' ? (!filtered ? '' : !filtersOn ? t('xp_all_trips', { n: filtered.length }) : t(filtered.length === 1 ? 'xp_results_trip' : 'xp_results_trips', { n: filtered.length }))
    : tab === 'places' ? (!places.length ? '' : !filtersOn ? t('xp_all_places', { n: fplaces.length }) : t(fplaces.length === 1 ? 'xp_results_place' : 'xp_results_places', { n: fplaces.length }))
    : people && q.trim() ? t('xp_results_people', { n: people.length }) : t('xp_people_hint')
  const chip = (on: boolean) => `chip shrink-0 transition-colors ${on ? 'chip-on' : ''}`
  const vibePlaces = vibe ? places.filter((p) => p.vibes.includes(vibe) && p.photo_url).slice(0, 6) : []

  return (
    <div className="mx-auto max-w-5xl">
      <div className="safe-t sticky top-0 z-30 space-y-3 border-b hairline bg-sand-50/95 px-5 pb-3 pt-3 backdrop-blur dark:bg-night-950/95">
        <div className="relative">
          <button type="button" onClick={() => setSearching(true)} className="field flex w-full items-center pl-11 pr-20 text-left" aria-label={t('explore_search')}>
            <Search className="muted absolute left-3.5 top-3 size-5" /><span className={`truncate ${q ? 'font-semibold' : 'muted'}`}>{q || t('explore_search')}</span>
            {!q && <kbd className="muted absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border hairline px-1.5 text-[11px] font-bold lg:block" title={t('xp_kbd_hint')}>/</kbd>}
          </button>
          {q && <button type="button" onClick={() => setQ('')} className="muted absolute right-2 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-full px-2.5 text-sm font-semibold" aria-label={t('clear')}><X className="size-4" />{t('clear')}</button>}
        </div>
        <Seg value={tab} onChange={setTab} options={[{ v: 'trips', l: t('trips') }, { v: 'places', l: t('places') }, { v: 'people', l: t('people') }]} />
        {tab !== 'people' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          <button className={chip(!vibe)} aria-pressed={!vibe} onClick={() => setVibe('')}>{t('vibe')}: {lang === 'hi' ? 'सब' : 'All'}</button>
          {VIBES.map((v) => <button key={v} className={chip(vibe === v)} aria-pressed={vibe === v} onClick={() => setVibe(vibe === v ? '' : v)}>{t('v_' + v)}</button>)}
        </div>}
        {tab === 'trips' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {[['any', t('any_time')], ['wk1', t('this_wknd')], ['wk2', t('next_wknd')], ['30', t('this_month')], ['free', t('my_free')]].map(([v, l]) => <button key={v} className={chip(when === v)} aria-pressed={when === v} onClick={() => setWhen(when === v ? 'any' : v)}>{l}</button>)}
        </div>}
        {tab === 'trips' && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {[['free', t('b_free')], ['u3', t('b_u3')], ['3to6', t('b_3to6')], ['o6', t('b_o6')]].map(([v, l]) => <button key={v} className={chip(budget === v)} aria-pressed={budget === v} onClick={() => setBudget(budget === v ? '' : v)}>{l}</button>)}
        </div>}
        <ResultCount text={countText} action={filtersOn && tab !== 'people' ? <button onClick={clearAll} className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400"><RotateCcw className="size-3.5" />{t('xp_clear_all')}</button> : undefined} />
      </div>
      <SearchSheet open={searching} initial={q} places={places} trips={trips} onClose={(v) => { setSearching(false); if (v != null) setQ(v) }} />
      <GuestBanner />
      {tab === 'trips' && !filtersOn && <ExploreHome places={places} trips={trips} onVibe={(v) => { setVibe(v); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) }} onWeekend={() => { setWhen('wk1'); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }) }} />}
      {!filtersOn && <div className="grid grid-cols-2 gap-3 px-5 pt-4">
        <Link to="/app/map" viewTransition className="group relative overflow-hidden rounded-3xl bg-night-900 p-5 text-white">
          <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-marigold-500/30 blur-2xl transition group-hover:scale-125" />
          <MapIcon className="relative size-6 text-marigold-400" /><div className="relative mt-3 font-display text-[20px] leading-tight">{t('map_title')}</div><div className="relative text-[12px] text-white/60">{t('map_l_photos')} · {t('map_l_scam')}</div>
        </Link>
        <Link to="/app/connect" className="group relative overflow-hidden rounded-3xl border hairline bg-white/60 p-5 dark:bg-white/[.04]">
          <TrainFront className="size-6" /><div className="mt-3 font-display text-[20px] leading-tight">{t('nav_connect')}</div><div className="muted text-[12px]">{t('cn_train')} · {t('cn_bus')}</div>
        </Link>
      </div>}
      <div className="p-5">
        {tab === 'trips' && (when === 'free' && freeSats.length === 0
          ? <Empty icon={<CalendarHeart className="size-8" />} text={t('free_wknd_none')} action={<Link to={me ? '/app/settings#weekends' : '/app/login'} className="font-semibold text-teal-800 underline dark:text-teal-500">{t('set_free')}</Link>} />
          : !filtered ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((k) => <Shimmer key={k} className="aspect-[4/5] rounded-[28px]" />)}</div>
          : filtered.length === 0 ? <NoMatch onClear={clearAll} places={vibePlaces} />
          : <motion.div layout={!reduce} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><AnimatePresence initial={false} mode="popLayout">
              {filtered.map((x, k) => <motion.div key={x.id} layout={!reduce && filtered.length < 40 ? 'position' : false} initial={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                transition={{ type: 'spring', stiffness: 380, damping: 34, delay: reduce ? 0 : Math.min(k, 8) * 0.025 }}><TripCard trip={x} counts={counts[x.id]} /></motion.div>)}
            </AnimatePresence></motion.div>)}
        {tab === 'places' && (fplaces.length === 0 && places.length > 0 ? <Empty icon={<MapPin className="size-8" />} text={t('xp_empty_places')} action={filtersOn ? <button onClick={clearAll} className="font-semibold text-teal-800 underline dark:text-marigold-400">{t('xp_clear_all')}</button> : undefined} />
          : <motion.div layout={!reduce} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"><AnimatePresence initial={false} mode="popLayout">
          {fplaces.map((p, k) => (
            <motion.div key={p.slug} layout={!reduce ? 'position' : false} initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.94 }} transition={{ type: 'spring', stiffness: 380, damping: 30, delay: reduce ? 0 : Math.min(k, 10) * 0.02 }}>
            <PlaceLink slug={p.slug} className="press group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 to-teal-600">
              {p.photo_url && <img data-morph src={img(p.photo_url, 500)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <div className="absolute inset-x-3 bottom-3 text-white"><div className="font-display text-lg font-semibold leading-tight">{lang === 'hi' ? p.name_hi || p.name : p.name}</div><div className="text-xs text-white/80">{p.state}</div></div>
              {trips && tripCount(p.slug) > 0 && <span className="absolute right-2 top-2 rounded-full bg-marigold-500 px-2 py-0.5 text-[11px] font-extrabold text-ink-900">{tripCount(p.slug)} {t(tripCount(p.slug) === 1 ? 'ex_trip' : 'ex_trips')}</span>}
            </PlaceLink></motion.div>
          ))}
        </AnimatePresence></motion.div>)}
        {tab === 'people' && (!people ? <Spinner /> : people.length === 0 ? <Empty icon={<UserSearch className="size-8" />} text={q.trim() ? t('xp_empty_people') : t('xp_people_hint')} /> : <ul className="divide-y hairline">
          {people.map((p, k) => (
            <motion.li key={p.id} initial={{ opacity: 0, x: reduce ? 0 : -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: reduce ? 0 : Math.min(k, 12) * 0.03 }}><Link to={`/app/u/${p.handle}`} className="flex items-center gap-3 py-3">
              <Avatar url={p.avatar_url} name={p.name} size={48} />
              <div className="min-w-0 flex-1"><div className="flex items-center gap-1.5 font-semibold"><span className="truncate">{p.name}</span>{p.account_type === 'host' && <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-night-800 dark:text-teal-500">Host</span>}</div>
                <div className="muted flex items-center gap-1 text-sm"><MapPin className="size-3" />{p.home_city || '—'}{p.travel_styles.length > 0 && <> · {p.travel_styles.slice(0, 3).map((s) => t('v_' + s)).join(', ')}</>}</div></div>
              <ChevronRight className="muted size-4" />
            </Link></motion.li>
          ))}
        </ul>)}
      </div>
    </div>
  )
}

/** Shown when the trip filters leave nothing: a way back, and places that fit the vibe. */
function NoMatch({ onClear, places }: { onClear: () => void; places: Place[] }) {
  const { t, lang } = useT()
  return (
    <div className="flex flex-col items-center px-2 py-10 text-center">
      <motion.div initial={{ rotate: -12, scale: 0.8, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="grid size-16 place-items-center rounded-[22px] bg-marigold-500 text-ink-900"><Compass className="size-8" /></motion.div>
      <p className="mt-4 font-display text-[22px] leading-tight">{t('xp_empty_title')}</p>
      <p className="muted mt-1.5 max-w-xs text-[14px]">{t('xp_empty_hint')}</p>
      <button onClick={onClear} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-ink-900 px-5 text-sm font-bold text-sand-50 dark:bg-sand-50 dark:text-night-950"><RotateCcw className="size-4" />{t('xp_clear_all')}</button>
      {places.length > 0 && <div className="no-scrollbar -mx-7 mt-8 flex w-[calc(100%+3.5rem)] gap-3 overflow-x-auto px-5">
        {places.map((p) => <PlaceLink key={p.slug} slug={p.slug} className="press group relative block h-[170px] w-[130px] shrink-0 overflow-hidden rounded-[20px] bg-night-800 text-left">
          <img data-morph src={img(p.photo_url!, 360)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
          <div className="absolute inset-x-3 bottom-3 font-display text-[17px] leading-none text-white">{lang === 'hi' ? p.name_hi || p.name : p.name}</div>
        </PlaceLink>)}
      </div>}
    </div>
  )
}

const VIBE_ICON: Record<string, typeof Mountain> = { trek: Mountain, beach: Waves, slow: Leaf, budget: Wallet, ride: Bike, culture: Landmark, food: Soup, nature: Trees, mountains: MountainSnow }

/** What Explore opens on: places people are heading to, and a way in by vibe. */
function ExploreHome({ places, trips, onVibe, onWeekend }: { places: Place[]; trips: Trip[] | null; onVibe: (v: string) => void; onWeekend: () => void }) {
  const { t, lang } = useT()
  const reduce = useReducedMotion()
  const n = (slug: string) => trips?.filter((x) => x.place_slug === slug).length ?? 0
  // rank once trips are in; ranking before then reordered the cards under a snapping scroller,
  // which pulled the row past its first card
  const ranked = useMemo(() => !trips ? [] : [...places].filter((p) => p.photo_url).sort((a, b) => n(b.slug) - n(a.slug)).slice(0, 8), [places, trips]) // eslint-disable-line
  const row = useRef<HTMLDivElement>(null)
  const sat = weekends(1)[0]
  const wk = trips?.filter((x) => fitsWeekend(x.start_date, x.end_date, sat)).length ?? 0
  useLayoutEffect(() => { if (row.current) row.current.scrollLeft = 0 }, [ranked])
  return (
    <div className="pt-6">
      <div className="flex items-end justify-between px-5"><h2 className="font-display text-[22px] font-semibold leading-tight">{t('ex_heading')}</h2><Link to="/app/map" className="inline-flex items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{t('map_title')}<ArrowRight className="size-3.5" /></Link></div>
      {ranked.length === 0 && <div className="mt-4 flex gap-3 overflow-hidden px-5 pb-2">{[0, 1, 2].map((k) => <Shimmer key={k} className="h-[260px] w-[190px] shrink-0 rounded-[26px]" />)}</div>}
      <div ref={row} className="no-scrollbar mt-4 flex snap-x snap-proximity gap-3 overflow-x-auto scroll-px-5 px-5 pb-2">
        {ranked.map((p, k) => {
          const c = n(p.slug)
          return (
            <motion.div key={p.slug} className="shrink-0 snap-start" initial={{ opacity: 0, y: reduce ? 0 : 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : k * 0.05, type: 'spring', stiffness: 300, damping: 28 }}>
              <PlaceLink slug={p.slug} className="press group relative block h-[260px] w-[190px] overflow-hidden rounded-[26px] bg-night-800">
                <img data-morph src={img(p.photo_url!, 500)} alt="" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                {k === 0 && <span className="absolute left-3 top-3 rounded-full bg-marigold-500 px-2.5 py-1 text-[11px] font-extrabold text-ink-900">{t('ex_top')}</span>}
                <div className="absolute inset-x-4 bottom-4 text-white"><div className="font-display text-[22px] leading-none">{lang === 'hi' ? p.name_hi || p.name : p.name}</div><div className="mt-1 text-[12px] text-white/70">{p.state}{c > 0 ? ` · ${c} ${t(c === 1 ? 'ex_trip' : 'ex_trips')}` : ''}</div></div>
              </PlaceLink>
            </motion.div>)
        })}
      </div>
      {wk > 0 && <motion.button onClick={onWeekend} initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.3, type: 'spring', stiffness: 320, damping: 28 }}
        className="relative mx-5 mt-6 flex w-[calc(100%-2.5rem)] items-center gap-4 overflow-hidden rounded-3xl bg-marigold-500 p-5 text-left text-ink-900">
        <span className="font-display text-[44px] leading-none tabular-nums">{wk}</span>
        <span className="min-w-0 flex-1"><span className="block font-display text-[19px] leading-tight">{t(wk === 1 ? 'xp_wknd_one' : 'xp_wknd_many', { n: wk })}</span><span className="block text-[13px] font-semibold opacity-70">{t('xp_wknd_cta')}</span></span>
        <ArrowRight className="size-5 shrink-0" />
      </motion.button>}
      <h2 className="mt-8 px-5 font-display text-[22px] font-semibold leading-tight">{t('ex_by_vibe')}</h2>
      <div className="mt-4 grid grid-cols-3 gap-2.5 px-5">
        {VIBES.map((v, k) => { const I = VIBE_ICON[v] ?? Mountain; return (
          <motion.button key={v} onClick={() => onVibe(v)} className="press flex flex-col items-start gap-6 rounded-2xl border hairline bg-white/60 p-3.5 text-left dark:bg-white/[.04]"
            initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : 0.15 + k * 0.03, type: 'spring', stiffness: 380, damping: 26 }}>
            <span className="grid size-9 place-items-center rounded-xl bg-marigold-500 text-ink-900"><I className="size-[18px]" /></span><span className="text-[14px] font-bold">{t('v_' + v)}</span>
          </motion.button>) })}
      </div>
      <h2 className="mt-8 px-5 font-display text-[22px] font-semibold leading-tight">{t('ex_all')}</h2>
    </div>
  )
}
