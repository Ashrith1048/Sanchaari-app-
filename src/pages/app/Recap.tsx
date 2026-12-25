import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type AnimationPlaybackControls, type MotionValue } from 'motion/react'
import { X, Share2, Download, RotateCcw, BookOpen, Pause } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { Spinner } from '../../components/ui'
import { EASE } from '../../components/fx'
import { CountUp } from '../../components/profile/CountUp'
import { recapCard } from '../../components/profile/recapCard'
import { loadCities, findCity, km, type City } from '../../lib/cities'
import { openShare } from '../../components/ShareSheet'
import { img } from '../../lib/format'
import type { PassportData } from './PassportBook'

type Slide = { kind: 'year'; big: string; label: string; tone: string } | { kind: 'num'; n: number; label: string; tone: string; foot?: string } | { kind: 'summary'; tone: string }
const STORY_MS = 5200

/** A year in travel, told as a story you tap through, like the yearly wraps from food apps. It plays by itself; hold to pause. */
export default function Recap() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const reduce = useReducedMotion()
  const [sp] = useSearchParams()
  const year = Number(sp.get('year')) || new Date().getFullYear()
  const [d, setD] = useState<PassportData | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const prog = useMotionValue(0)
  const ctrl = useRef<AnimationPlaybackControls | null>(null)
  const hold = useRef<{ tm: number; held: boolean } | null>(null)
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
      if (a && b) { const v = km(a, b) * 2 * 1.25; total += v; if (v > longest.km) longest = { km: v, label: `${x.start_city || d.home_city} to ${x.place}` } }
      const m = x.start_date.slice(5, 7); months[m] = (months[m] ?? 0) + 1
    }
    for (const j of journeys) {
      const a = findCity(cities, j.from_city), b = findCity(cities, j.to_city)
      if (a && b) { const v = km(a, b) * 1.25; total += v; if (v > longest.km) longest = { km: v, label: `${j.from_city} to ${j.to_city}` } }
      const m = j.travel_date.slice(5, 7); months[m] = (months[m] ?? 0) + 1
    }
    const places = new Set([...trips.map((x) => x.place_slug).filter(Boolean), ...d.places.filter((p) => inYear(p.first)).map((p) => p.slug)])
    const states = new Set([...trips.map((x) => x.state).filter(Boolean), ...d.places.filter((p) => inYear(p.first)).map((p) => p.state)])
    const top = Object.entries(trips.reduce<Record<string, number>>((a, x) => { if (x.place) a[x.place] = (a[x.place] ?? 0) + 1; return a }, {})).sort((a, b) => b[1] - a[1])[0]?.[0]
    const busy = Object.entries(months).sort((a, b) => b[1] - a[1])[0]?.[0]
    const photo = trips.flatMap((x) => x.photos).find(Boolean) ?? d.places.filter((p) => inYear(p.first)).flatMap((p) => p.photos).find(Boolean) ?? null
    return { km: Math.round(total), trips: trips.length + journeys.length, places: places.size, states: states.size, people: d.co_travellers, posts: d.posts, tips: d.tips, top, longest, busy, photo }
  }, [d, cities, year])

  const month = (m?: string) => m ? new Date(`${year}-${m}-15`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'long' }) : ''
  const empty = !k || (k.trips === 0 && k.places === 0)
  const slides: Slide[] = !k ? [] : empty ? [{ kind: 'year', big: String(year), label: t('rc_empty'), tone: '#3a362c' }] : [
    { kind: 'year', big: String(year), label: t('rc_title', { year }), tone: '#3a362c' },
    { kind: 'num', n: k.km, label: t('rc_km'), tone: '#FFC400' },
    { kind: 'num', n: k.trips, label: t('rc_trips'), tone: '#2fb67c', foot: k.busy ? `${t('rc_month')}: ${month(k.busy)}` : '' },
    { kind: 'num', n: k.places, label: t('rc_places'), tone: '#3e9bff', foot: k.top ? `${t('rc_top')}: ${k.top}` : '' },
    { kind: 'num', n: k.states, label: t('rc_states'), tone: '#c084fc' },
    { kind: 'num', n: k.people, label: t('rc_people'), tone: '#ff7a59' },
    ...(k.longest.km ? [{ kind: 'num' as const, n: Math.round(k.longest.km), label: t('rc_km'), tone: '#e5484d', foot: `${t('rc_longest')}: ${k.longest.label}` }] : []),
    { kind: 'num', n: k.posts, label: t('rc_posts'), tone: '#8a8a92', foot: k.tips ? `${k.tips} ${t('rc_tips')}` : '' },
    { kind: 'summary', tone: '#FFC400' },
  ]
  const last = Math.max(0, slides.length - 1)

  const go = (n: number) => { const v = Math.max(0, Math.min(last, n)); if (v !== i) { try { navigator.vibrate?.(6) } catch { /* ignore */ } } setI(v) }
  const close = () => { if (history.length > 1) nav(-1); else nav('/app') }
  // each story runs on its own clock and moves on when its bar is full; with reduced motion you tap instead
  useEffect(() => {
    ctrl.current?.stop(); prog.set(0)
    if (!slides.length || i >= last || reduce) return
    ctrl.current = animate(prog, 1, { duration: STORY_MS / 1000, ease: 'linear', onComplete: () => setI((x) => Math.min(x + 1, last)) })
    return () => ctrl.current?.stop()
  }, [i, last, reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (paused) ctrl.current?.pause(); else ctrl.current?.play() }, [paused])
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1); else if (e.key === 'Escape') close() }
    addEventListener('keydown', kd); return () => removeEventListener('keydown', kd)
  })

  if (!me) return null
  if (!k) return <div className="grid min-h-dvh place-items-center bg-night-950"><Spinner /></div>
  const s = slides[Math.min(i, last)]
  // a quick tap moves on; holding pauses the story until you let go
  const down = () => { const h = { tm: 0, held: false }; h.tm = window.setTimeout(() => { h.held = true; setPaused(true) }, 220); hold.current = h }
  const up = (dir: 1 | -1) => { const h = hold.current; hold.current = null; if (!h) return; clearTimeout(h.tm); if (h.held) { setPaused(false); return } go(i + dir) }
  const cancel = () => { const h = hold.current; hold.current = null; if (h) { clearTimeout(h.tm); if (h.held) setPaused(false) } }
  const zone = (dir: 1 | -1) => ({ onPointerDown: down, onPointerUp: () => up(dir), onPointerLeave: cancel, onPointerCancel: cancel, onContextMenu: (e: React.MouseEvent) => e.preventDefault() })

  return (
    <div className="fixed inset-0 z-50 select-none overflow-hidden bg-night-950 text-white">
      {k.photo && s.kind === 'year' && !empty && <motion.img src={img(k.photo, 1200)} alt="" className="absolute inset-0 size-full object-cover" initial={reduce ? { opacity: 0.22 } : { opacity: 0, scale: 1.12 }} animate={{ opacity: 0.22, scale: 1 }} transition={{ duration: 2.4, ease: EASE }} />}
      <motion.div key={'bg' + i} className="absolute inset-0" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} style={{ background: `radial-gradient(120% 80% at 50% 30%, ${s.tone}55 0%, transparent 65%)` }} />
      <div className="safe-t absolute inset-x-0 top-0 z-10 flex gap-1 p-3 pr-16">{slides.map((_, j) => <Bar key={j} state={j < i || (j === i && (reduce || i === last)) ? 1 : j > i ? 0 : null} prog={prog} />)}</div>
      <button onClick={close} className="safe-t absolute right-3 top-1 z-20 grid size-10 place-items-center rounded-full bg-white/10" aria-label={t('close')}><X className="size-5" /></button>
      {s.kind !== 'summary' && <div className="absolute inset-0 grid grid-cols-3">
        <button className="col-span-1" aria-label={t('back')} {...zone(-1)} />
        <button className="col-span-2" aria-label={t('rc_next')} {...zone(1)} />
      </div>}
      <div className={`relative grid h-full place-items-center px-6 text-center ${s.kind === 'summary' ? '' : 'pointer-events-none'}`}>
        <AnimatePresence mode="wait">
          <motion.div key={i} className="w-full max-w-md" initial={reduce ? false : { opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? undefined : { opacity: 0, y: -30 }} transition={{ duration: 0.55, ease: EASE }}>
            {s.kind === 'summary'
              ? <Summary year={year} k={k} name={me.profile.name || me.profile.handle} handle={me.profile.handle} onAgain={() => go(0)} />
              : <>
                {s.kind === 'num' ? <div className="font-display text-[96px] leading-none" style={{ color: s.tone === '#FFC400' ? s.tone : undefined }}><CountUp value={s.n} duration={1.4} /></div> : <div className="font-display text-[110px] leading-none">{s.big}</div>}
                <div className="mt-4 text-[22px] font-semibold">{s.label}</div>
                {s.kind === 'num' && s.foot && <div className="mt-3 text-[15px] text-white/65">{s.foot}</div>}
                {empty && <Link to={`/app/u/${me.profile.handle}/passport`} className="pointer-events-auto mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-marigold-500 px-6 font-bold text-ink-900"><BookOpen className="size-4" />{t('rc_open_passport')}</Link>}
              </>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="safe-b pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center p-5">
        {paused ? <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/70"><Pause className="size-3.5" />{t('rc_pause')}</span>
          : s.kind !== 'summary' && <span className="text-[12px] font-semibold text-white/50">{t('rc_next')}</span>}
      </div>
    </div>
  )
}

function Bar({ state, prog }: { state: 0 | 1 | null; prog: MotionValue<number> }) {
  const w = useTransform(prog, (v) => `${v * 100}%`)
  return <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">{state === null ? <motion.div className="h-full bg-white" style={{ width: w }} /> : <div className="h-full bg-white" style={{ width: state ? '100%' : '0%' }} />}</div>
}

type K = { km: number; trips: number; places: number; states: number; people: number; posts: number; top?: string; photo: string | null }
/** The last story: the whole year on one card, ready to share as a picture. */
function Summary({ year, k, name, handle, onAgain }: { year: number; k: K; name: string; handle: string; onAgain: () => void }) {
  const { t } = useT(); const reduce = useReducedMotion()
  const [busy, setBusy] = useState(false)
  const stats = [{ n: k.trips, l: t('rc_trips') }, { n: k.places, l: t('rc_places') }, { n: k.states, l: t('rc_states') }, { n: k.people, l: t('rc_people_short') }]
  const make = () => recapCard({ year, title: t('rc_title', { year }), km: k.km, kmLabel: t('rc_km'), stats, name, handle, foot: k.top ? `${t('rc_top')}: ${k.top}` : undefined })
  const share = async () => {
    setBusy(true)
    try {
      const f = new File([await make()], `sanchaari-${year}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: t('rc_title', { year }) }).catch(() => {})
      else openShare(`/app/u/${handle}/passport`, `${t('rc_title', { year })}: ${k.km} km, ${k.places} ${t('rc_places')}`)
    } finally { setBusy(false) }
  }
  const save = async () => {
    setBusy(true)
    try { const u = URL.createObjectURL(await make()); const a = document.createElement('a'); a.href = u; a.download = `sanchaari-${year}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000) } finally { setBusy(false) }
  }
  return (
    <div className="text-left">
      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-night-900 p-6 shadow-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-marigold-500/20 blur-3xl" />
        <div className="relative flex items-center justify-between"><span className="text-[11px] font-extrabold uppercase tracking-[.3em] text-marigold-400">Sanchaari</span><span className="font-display text-[22px] text-marigold-400">{year}</span></div>
        <div className="relative mt-1 text-[13px] text-white/60">{t('rc_summary')}</div>
        <div className="relative mt-4 font-display text-[64px] leading-none"><CountUp value={k.km} /></div>
        <div className="relative text-[14px] font-semibold text-marigold-400">{t('rc_km')}</div>
        <div className="relative mt-5 grid grid-cols-2 gap-2.5">
          {stats.map((x, j) => <motion.div key={x.l} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + j * 0.08 }} className="rounded-2xl border border-white/10 bg-white/[.04] p-3.5"><div className="font-display text-[32px] leading-none"><CountUp value={x.n} delay={0.2 + j * 0.08} /></div><div className="mt-1 text-[12px] text-white/60">{x.l}</div></motion.div>)}
        </div>
        <div className="relative mt-5 flex items-center gap-2 text-[13px]"><span className="h-6 w-1 rounded-full bg-marigold-500" /><span className="font-bold">{name}</span><span className="text-white/50">@{handle}</span></div>
      </div>
      <div className="mt-4 grid gap-2">
        <button onClick={share} disabled={busy} className="press inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-marigold-500 font-bold text-ink-900 disabled:opacity-60"><Share2 className="size-4" />{t('rc_share_img')}</button>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={save} disabled={busy} className="press inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 text-[13px] font-bold"><Download className="size-4" />{t('rc_save')}</button>
          <Link to={`/app/u/${handle}/passport`} className="press inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 text-[13px] font-bold"><BookOpen className="size-4" />{t('pp_cover_word')}</Link>
          <button onClick={onAgain} className="press inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white/10 text-[13px] font-bold"><RotateCcw className="size-4" />{t('rc_again')}</button>
        </div>
      </div>
    </div>
  )
}
