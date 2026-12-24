import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, Search, X, MapPin, Clock, TrendingUp } from 'lucide-react'
import { sb, type Place, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { img } from '../lib/format'
import { Avatar } from './ui'

type Tile = { key: string; to: string; src: string; label: string; tall: boolean }
type Person = { id: string; handle: string; name: string; avatar_url: string | null; home_city: string }
const RECENT = 'sn-recent-search'

/**
 * Full-screen dark search. Before you type: recent searches, trending places and a photo grid
 * from places and posts. While you type: places, trips and people that match.
 */
export function SearchSheet({ open, onClose, places, trips, initial = '' }: { open: boolean; onClose: (q?: string) => void; places: Place[]; trips: Trip[] | null; initial?: string }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const [q, setQ] = useState(initial)
  const [tiles, setTiles] = useState<Tile[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [recent, setRecent] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]') } catch { return [] } })
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { if (open) { setQ(initial); setTimeout(() => input.current?.focus(), 250) } }, [open]) // eslint-disable-line
  useEffect(() => {
    if (!open || tiles.length) return
    sb.from('sn_posts').select('id,media,place_slug').is('removed_at', null).order('created_at', { ascending: false }).limit(24).then(({ data }) => {
      const fromPosts: Tile[] = ((data ?? []) as { id: string; media: { url: string; type: string }[]; place_slug: string | null }[])
        .filter((p) => p.media?.[0]?.type === 'image').map((p, k) => ({ key: 'p' + p.id, to: `/app/p/${p.id}`, src: p.media[0].url, label: places.find((x) => x.slug === p.place_slug)?.name ?? '', tall: k % 5 === 0 }))
      const fromPlaces: Tile[] = places.filter((p) => p.photo_url).slice(0, 12).map((p, k) => ({ key: 'l' + p.slug, to: `/app/place/${p.slug}`, src: p.photo_url!, label: p.name, tall: k % 4 === 1 }))
      const mix: Tile[] = []; for (let k = 0; k < Math.max(fromPosts.length, fromPlaces.length); k++) { if (fromPlaces[k]) mix.push(fromPlaces[k]); if (fromPosts[k]) mix.push(fromPosts[k]) }
      setTiles(mix.slice(0, 24))
    })
  }, [open, places.length]) // eslint-disable-line
  useEffect(() => {
    if (!open || q.trim().length < 2) { setPeople([]); return }
    const h = setTimeout(() => sb.rpc('sn_discover_people', { p_q: q.trim(), p_city: '', p_limit: 6 }).then(({ data }) => setPeople((data ?? []) as Person[])), 220)
    return () => clearTimeout(h)
  }, [q, open])

  const ql = q.trim().toLowerCase()
  const mPlaces = useMemo(() => !ql ? [] : places.filter((p) => [p.name, p.name_hi, p.state].some((v) => (v ?? '').toLowerCase().includes(ql))).slice(0, 6), [ql, places])
  const mTrips = useMemo(() => !ql || !trips ? [] : trips.filter((x) => [x.title, x.place?.name, x.start_city].some((v) => (v ?? '').toLowerCase().includes(ql))).slice(0, 5), [ql, trips])
  const trending = places.slice(0, 6)

  const remember = (v: string) => { const s = v.trim(); if (!s) return; const next = [s, ...recent.filter((r) => r.toLowerCase() !== s.toLowerCase())].slice(0, 6); setRecent(next); localStorage.setItem(RECENT, JSON.stringify(next)) }
  const submit = () => { remember(q); onClose(q.trim()) }

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] overflow-y-auto bg-night-950 text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}>
          <motion.div className="safe-t sticky top-0 z-10 flex items-center gap-2 bg-night-950/90 px-4 pb-3 pt-3 backdrop-blur-xl" initial={{ y: reduce ? 0 : -16 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
            <button onClick={() => onClose()} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[.06] active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
            <form className="relative flex-1" onSubmit={(e) => { e.preventDefault(); submit() }}>
              <Search className="absolute left-3.5 top-3 size-5 text-white/45" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('explore_search')} aria-label={t('explore_search')} enterKeyHint="search"
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[.06] pl-11 pr-10 text-[15px] text-white placeholder:text-white/40 focus:border-marigold-500 focus:outline-none" />
              {q && <button type="button" onClick={() => setQ('')} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white/10" aria-label={t('clear')}><X className="size-4" /></button>}
            </form>
          </motion.div>

          {!ql ? (
            <div className="pb-16">
              {recent.length > 0 && <div className="px-5 pt-2"><div className="eyebrow mb-2 text-white/45">{t('ss_recent')}</div>
                <div className="flex flex-wrap gap-2">{recent.map((r) => <button key={r} onClick={() => setQ(r)} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[13px] font-semibold"><Clock className="size-3.5 text-white/50" />{r}</button>)}</div></div>}
              <div className="px-5 pt-5"><div className="eyebrow mb-2 flex items-center gap-1.5 text-white/45"><TrendingUp className="size-3.5 text-marigold-400" />{t('ss_trending')}</div>
                <div className="flex flex-wrap gap-2">{trending.map((p) => <Link key={p.slug} to={`/app/place/${p.slug}`} onClick={() => remember(p.name)} className="rounded-full bg-marigold-500 px-3 py-1.5 text-[13px] font-bold text-ink-900">{lang === 'hi' ? p.name_hi || p.name : p.name}</Link>)}</div></div>
              {/* the dark photo grid */}
              <div className="mt-6 grid grid-cols-3 gap-[3px] [grid-auto-flow:dense]">
                {tiles.map((x, k) => (
                  <motion.div key={x.key} className={x.tall ? 'row-span-2' : ''} initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : Math.min(k, 14) * 0.025, type: 'spring', stiffness: 320, damping: 30 }}>
                    <Link to={x.to} onClick={() => onClose()} className="group relative block h-full min-h-[120px] overflow-hidden bg-night-800">
                      <img src={img(x.src, 400)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-active:scale-105" />
                      {x.label && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6 text-[11px] font-bold">{x.label}</div>}
                    </Link>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-7 px-5 pb-16 pt-2">
              {mPlaces.length > 0 && <Group title={t('places')}>{mPlaces.map((p) => (
                <Link key={p.slug} to={`/app/place/${p.slug}`} onClick={() => remember(p.name)} className="flex items-center gap-3 py-2">
                  <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-night-800">{p.photo_url && <img src={img(p.photo_url, 160)} alt="" className="size-full object-cover" />}</span>
                  <span className="min-w-0"><span className="block font-semibold">{lang === 'hi' ? p.name_hi || p.name : p.name}</span><span className="flex items-center gap-1 text-[13px] text-white/50"><MapPin className="size-3" />{p.state}</span></span>
                </Link>))}</Group>}
              {mTrips.length > 0 && <Group title={t('trips')}>{mTrips.map((x) => (
                <Link key={x.id} to={`/app/trip/${x.id}`} onClick={() => remember(q)} className="block rounded-2xl border border-white/10 bg-white/[.04] p-3.5"><div className="font-semibold leading-snug">{x.title}</div><div className="text-[13px] text-white/50">{x.place?.name} · {x.start_city}</div></Link>))}</Group>}
              {people.length > 0 && <Group title={t('people')}>{people.map((p) => (
                <Link key={p.id} to={`/app/u/${p.handle}`} onClick={() => remember(q)} className="flex items-center gap-3 py-2"><Avatar url={p.avatar_url} name={p.name} size={44} /><span className="min-w-0"><span className="block truncate font-semibold">{p.name}</span><span className="text-[13px] text-white/50">@{p.handle}{p.home_city ? ` · ${p.home_city}` : ''}</span></span></Link>))}</Group>}
              {!mPlaces.length && !mTrips.length && !people.length && <p className="pt-10 text-center text-white/55">{t('no_results')}</p>}
              <button onClick={submit} className="w-full rounded-2xl bg-marigold-500 py-3 text-sm font-extrabold text-ink-900">{t('ss_all', { q: q.trim() })}</button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>, document.body)
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="eyebrow mb-1 text-white/45">{title}</div><div className="divide-y divide-white/5">{children}</div></div>
}
