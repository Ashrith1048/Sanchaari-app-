import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, ChevronDown, Map as MapIcon, MapPin } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { img } from '../../lib/format'
import { ALERT_COLOR, type MapAlert, type MapData } from '../../lib/mapdata'
import { AlertBody, CredBadge } from '../AlertKit'
import { HEAT_CSS, kmBetween } from './geo'

type Kind = 'all' | 'scam' | 'road' | 'weather'

/**
 * The map as a list: used on devices that cannot draw WebGL, and as a choice for anyone who
 * prefers reading. Same places, same live alerts, same heat, just laid out as cards.
 */
export function MapList({ data, people, onBack, onMap, note, near }: {
  data: MapData | null; people: number; onBack: () => void; onMap?: () => void; note?: string
  near?: { name: string; lat: number; lng: number } | null
}) {
  const { t, lang } = useT(); const still = useReducedMotion()
  const [kind, setKind] = useState<Kind>('all')
  const [open, setOpen] = useState<string | null>(null)
  const [votes, setVotes] = useState<Record<string, { confirms: number; denies: number }>>({})
  const score = (p: MapData['places'][number]) => p.posts * 2 + p.travellers * 3 + p.trips * 2 + p.tips
  const places = useMemo(() => {
    const list = [...(data?.places ?? [])].map((p) => ({ p, s: score(p), d: near ? kmBetween(near, p) : null }))
    if (near) list.sort((a, b) => (a.d ?? 0) - (b.d ?? 0)); else list.sort((a, b) => b.s - a.s)
    return list
  }, [data, near])
  const top = Math.max(1, ...places.map((x) => x.s))
  const alerts = (data?.alerts ?? []).filter((a) => kind === 'all' || a.kind === kind).map((a) => ({ ...a, ...(votes[a.id] ?? {}) })) as MapAlert[]
  const nm = (p: { name: string; name_hi: string }) => (lang === 'hi' ? p.name_hi || p.name : p.name)

  return (
    <div className="min-h-dvh bg-night-950 pb-16 text-white">
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-40 blur-3xl" style={{ background: HEAT_CSS }} />
        <div className="safe-t relative flex h-14 items-center gap-2 px-3">
          <button type="button" onClick={onBack} className="grid size-10 place-items-center rounded-full bg-white/10 active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
          <span className="flex-1" />
          {onMap && <button type="button" onClick={onMap} className="flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-[13px] font-bold active:scale-95"><MapIcon className="size-4" />{t('map_view_map')}</button>}
        </div>
        <div className="relative px-5 pb-5 pt-2">
          <div className="eyebrow text-marigold-400">{near ? t('map_near_city', { city: near.name }) : t('map_live_now')}</div>
          <h1 className="mt-1 font-display text-[40px] leading-[0.95]">{t('map_title')}</h1>
          {people > 0 && <p className="mt-2 text-[14px] text-white/65">{t('map_people_moving', { n: people })}</p>}
          {note && <p className="mt-3 rounded-2xl border border-white/10 bg-white/[.05] px-3 py-2 text-[12.5px] leading-snug text-white/70">{note}</p>}
        </div>
      </div>

      <section className="px-4">
        <div className="flex items-center justify-between"><h2 className="font-display text-[22px]">{t('map_live_alerts')}</h2><span className="text-[12px] text-white/50">{t('map_alerts_expire')}</span></div>
        <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
          {(['all', 'scam', 'road', 'weather'] as Kind[]).map((k) => (
            <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold transition ${kind === k ? 'border-marigold-500 bg-marigold-500 text-ink-900' : 'border-white/12 bg-white/[.04] text-white/80'}`}>
              {k !== 'all' && <span className="size-2 rounded-full" style={{ background: ALERT_COLOR[k] }} />}{k === 'all' ? t('map_all') : t('map_k_' + k)}
            </button>))}
        </div>
        <div className="mt-3 space-y-2">
          {alerts.length === 0 && <p className="rounded-3xl border border-dashed border-white/12 p-5 text-center text-[13.5px] leading-relaxed text-white/55">{t('map_none_alerts')}</p>}
          {alerts.map((a) => (
            <div key={a.id} className="overflow-hidden rounded-3xl border border-white/[.08] bg-night-900" style={{ boxShadow: `inset 3px 0 0 ${ALERT_COLOR[a.kind]}` }}>
              <button type="button" onClick={() => setOpen((x) => (x === a.id ? null : a.id))} aria-expanded={open === a.id} className="flex w-full items-center gap-3 p-4 text-left">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="eyebrow" style={{ color: ALERT_COLOR[a.kind] }}>{t('alert_' + a.kind)}</span><CredBadge a={a} small /></div>
                  <div className="mt-1 truncate text-[15px] font-bold">{a.title}</div>
                </div>
                <ChevronDown className={`size-5 shrink-0 text-white/45 transition ${open === a.id ? 'rotate-180' : ''}`} />
              </button>
              <AnimatePresence initial={false}>{open === a.id && (
                <motion.div initial={{ height: still ? 'auto' : 0 }} animate={{ height: 'auto' }} exit={{ height: still ? 'auto' : 0, opacity: 0 }} className="overflow-hidden">
                  <div className="border-t border-white/[.06] p-4 pt-3"><AlertBody a={a} hideHead onVoted={(c) => setVotes((v) => ({ ...v, [a.id]: c }))} /></div>
                </motion.div>)}
              </AnimatePresence>
            </div>))}
        </div>
      </section>

      <section className="mt-8 px-4">
        <h2 className="font-display text-[22px]">{near ? t('map_nearby') : t('map_hot')}</h2>
        {data && places.length === 0 && <p className="mt-3 rounded-3xl border border-dashed border-white/12 p-5 text-center text-[13.5px] leading-relaxed text-white/55">{t('map_no_places')}</p>}
        {!data && <div className="mt-3 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-52 animate-pulse rounded-3xl bg-white/[.05] motion-reduce:animate-none" />)}</div>}
        <ul className="mt-3 space-y-3">
          {places.map(({ p, s, d }, i) => (
            <motion.li key={p.slug} initial={{ opacity: 0, y: still ? 0 : 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.4, delay: still ? 0 : Math.min(i, 4) * 0.04 }}>
              <Link to={`/app/place/${p.slug}`} viewTransition className="group relative block overflow-hidden rounded-3xl border border-white/[.08] bg-night-900">
                <div className="relative h-40 overflow-hidden bg-night-800">
                  {p.photo_url && <img src={img(p.photo_url, 700)} alt="" loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-night-950 via-night-950/30 to-transparent" />
                  {i < 3 && !near && <span className="absolute left-3 top-3 rounded-full bg-marigold-500 px-2.5 py-1 text-[11px] font-bold text-ink-900">#{i + 1}</span>}
                  {d != null && <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-night-950/70 px-2.5 py-1 text-[11px] font-semibold backdrop-blur"><MapPin className="size-3" />{t('map_km', { n: d })}</span>}
                  <div className="absolute inset-x-4 bottom-3">
                    <div className="eyebrow text-marigold-400">{p.state}</div>
                    <div className="font-display text-[26px] leading-none">{nm(p)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap gap-x-3 text-[12px] text-white/60"><span>{t('map_trips_n', { n: p.trips })}</span><span>{t('map_posts_n', { n: p.posts })}</span><span>{t('map_tips_n', { n: p.tips })}</span></div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.07]" aria-hidden><div className="h-full rounded-full" style={{ width: `${Math.max(6, (s / top) * 100)}%`, background: HEAT_CSS, backgroundSize: `${(top / Math.max(s, 1)) * 100}% 100%` }} /></div>
                  </div>
                  <ArrowRight className="size-5 shrink-0 text-white/40 transition group-hover:translate-x-1" />
                </div>
              </Link>
            </motion.li>))}
        </ul>
      </section>
    </div>
  )
}
