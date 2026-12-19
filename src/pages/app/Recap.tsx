import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { X, Share2 } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { Spinner } from '../../components/ui'
import { Ticker, EASE } from '../../components/fx'
import { loadCities, findCity, km, type City } from '../../lib/cities'
import { openShare } from '../../components/ShareSheet'
import type { PassportData } from './PassportBook'

/** A year in travel, told as a story you tap through, like the yearly wraps from food apps. */
export default function Recap() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [sp] = useSearchParams()
  const year = Number(sp.get('year')) || new Date().getFullYear()
  const [d, setD] = useState<PassportData | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [i, setI] = useState(0)
  useEffect(() => { if (me) sb.rpc('sn_passport', { p_user: me.profile.id }).then(({ data }) => setD(data as PassportData)); loadCities().then(setCities) }, [me?.profile.id]) // eslint-disable-line

  const k = useMemo(() => {
    if (!d || !cities.length) return null
    const inYear = (s: string) => s.startsWith(String(year))
    const trips = d.trips.filter((x) => inYear(x.start_date))
    const journeys = d.journeys.filter((x) => inYear(x.travel_date))
    let total = 0; let longest = { km: 0, label: '' }
    const months: Record<string, number> = {}
    for (const x of trips) {
      const a = findCity(cities, x.start_city || d.home_city); const b = x.lat != null ? { lat: x.lat, lng: x.lng! } : null
      if (a && b) { const v = km(a, b) * 2 * 1.25; total += v; if (v > longest.km) longest = { km: v, label: `${x.start_city || d.home_city} → ${x.place}` } }
      const m = x.start_date.slice(5, 7); months[m] = (months[m] ?? 0) + 1
    }
    for (const j of journeys) {
      const a = findCity(cities, j.from_city), b = findCity(cities, j.to_city)
      if (a && b) { const v = km(a, b) * 1.25; total += v; if (v > longest.km) longest = { km: v, label: `${j.from_city} → ${j.to_city}` } }
      const m = j.travel_date.slice(5, 7); months[m] = (months[m] ?? 0) + 1
    }
    const places = new Set([...trips.map((x) => x.place_slug).filter(Boolean), ...d.places.filter((p) => inYear(p.first)).map((p) => p.slug)])
    const states = new Set([...trips.map((x) => x.state).filter(Boolean), ...d.places.filter((p) => inYear(p.first)).map((p) => p.state)])
    const top = Object.entries(trips.reduce<Record<string, number>>((a, x) => { if (x.place) a[x.place] = (a[x.place] ?? 0) + 1; return a }, {})).sort((a, b) => b[1] - a[1])[0]?.[0]
    const busy = Object.entries(months).sort((a, b) => b[1] - a[1])[0]?.[0]
    return { km: Math.round(total), trips: trips.length + journeys.length, places: places.size, states: states.size, people: d.co_travellers, posts: d.posts, tips: d.tips, top, longest, busy }
  }, [d, cities, year])

  if (!me) return null
  if (!k) return <div className="grid min-h-dvh place-items-center bg-night-950"><Spinner /></div>
  const month = (m?: string) => m ? new Date(`${year}-${m}-15`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long' }) : '—'
  const empty = k.trips === 0 && k.places === 0
  const slides = empty ? [
    { big: String(year), label: t('rc_empty'), tone: '#3a3a40' },
  ] : [
    { big: String(year), label: t('rc_title', { year }), tone: '#26262a' },
    { n: k.km, label: t('rc_km'), tone: '#f5a524' },
    { n: k.trips, label: t('rc_trips'), tone: '#2fb67c', foot: k.busy ? `${t('rc_month')}: ${month(k.busy)}` : '' },
    { n: k.places, label: t('rc_places'), tone: '#3e9bff', foot: k.top ? `${t('rc_top')}: ${k.top}` : '' },
    { n: k.states, label: t('rc_states'), tone: '#c084fc' },
    { n: k.people, label: t('rc_people'), tone: '#ff7a59' },
    ...(k.longest.km ? [{ n: Math.round(k.longest.km), label: t('rc_km'), tone: '#e5484d', foot: `${t('rc_longest')}: ${k.longest.label}` }] : []),
    { n: k.posts, label: t('rc_posts'), tone: '#8a8a92', foot: k.tips ? `${k.tips} ${t('rc_tips')}` : '' },
  ]
  const s = slides[Math.min(i, slides.length - 1)]
  const next = () => { try { navigator.vibrate?.(6) } catch { /* ignore */ } setI((x) => Math.min(x + 1, slides.length - 1)) }
  const prev = () => setI((x) => Math.max(0, x - 1))
  return (
    <div className="fixed inset-0 z-50 select-none overflow-hidden bg-night-950 text-white">
      <motion.div key={'bg' + i} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} style={{ background: `radial-gradient(120% 80% at 50% 30%, ${s.tone}66 0%, transparent 65%)` }} />
      <div className="safe-t absolute inset-x-0 top-0 z-10 flex gap-1 p-3">{slides.map((_, j) => <div key={j} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20"><div className={`h-full bg-white transition-all duration-500 ${j <= i ? 'w-full' : 'w-0'}`} /></div>)}</div>
      <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="safe-t absolute right-3 top-6 z-20 grid size-10 place-items-center rounded-full bg-white/10" aria-label="Close"><X className="size-5" /></button>
      <div className="absolute inset-0 grid grid-cols-3">
        <button className="col-span-1" onClick={prev} aria-label="Previous" />
        <button className="col-span-2" onClick={next} aria-label={t('rc_next')} />
      </div>
      <div className="pointer-events-none relative grid h-full place-items-center px-8 text-center">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -30 }} transition={{ duration: 0.6, ease: EASE }}>
            {'n' in s ? <div className="font-display text-[96px] leading-none tabular-nums"><Ticker value={s.n ?? 0} /></div> : <div className="font-display text-[110px] leading-none">{s.big}</div>}
            <div className="mt-4 text-[22px] font-semibold">{s.label}</div>
            {'foot' in s && s.foot && <div className="mt-3 text-[15px] text-white/65">{s.foot}</div>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="safe-b absolute inset-x-0 bottom-0 z-20 flex justify-center p-5">
        {i === slides.length - 1 ? <button onClick={() => openShare(`/app/u/${me.profile.handle}/passport`, `${t('rc_title', { year })}: ${k.km} km, ${k.places} ${t('rc_places')}`)} className="plunk inline-flex h-12 items-center gap-2 rounded-xl bg-marigold-500 px-6 font-bold text-ink-900"><Share2 className="size-4" />{t('rc_share')}</button>
          : <span className="text-[12px] font-semibold text-white/50">{t('rc_next')}</span>}
      </div>
    </div>
  )
}
