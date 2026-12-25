import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, Search, X, MapPin, Clock, TrendingUp, Loader2, CalendarDays, CornerDownLeft } from 'lucide-react'
import { sb, type Place, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { fmtRange, img } from '../lib/format'
import { Avatar } from './ui'
import { PlaceLink } from './explore/PlaceLink'

type Tile = { key: string; to: string; slug?: string; src: string; label: string; tall: boolean }
type Person = { id: string; handle: string; name: string; avatar_url: string | null; home_city: string }
type Hit = { key: string; to: string; remember: string }
const RECENT = 'sn-recent-search'
// the photo grid is the same for everyone, so keep it for the session and open instantly the next time
let tileCache: Tile[] | null = null

/** Marks the part of a label that matches what was typed. */
function Mark({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark className="rounded-[3px] bg-marigold-500/25 text-inherit">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
}

/**
 * Full-screen dark search. Before you type: recent searches, trending places and a photo grid
 * from places and posts. While you type: places, trips and people that match, reachable with
 * the arrow keys and Enter.
 */
export function SearchSheet({ open, onClose, places, trips, initial = '' }: { open: boolean; onClose: (q?: string) => void; places: Place[]; trips: Trip[] | null; initial?: string }) {
  const { t, lang } = useT(); const reduce = useReducedMotion(); const nav = useNavigate()
  const [q, setQ] = useState(initial)
  const [tiles, setTiles] = useState<Tile[]>(tileCache ?? [])
  const [people, setPeople] = useState<Person[]>([])
  const [loadingPeople, setLoadingPeople] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const [recent, setRecent] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]') } catch { return [] } })
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setQ(initial); setCursor(-1)
    const h = setTimeout(() => { input.current?.focus(); input.current?.select() }, reduce ? 0 : 120)
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { clearTimeout(h); document.body.style.overflow = prev }
  }, [open]) // eslint-disable-line
  // load the photo grid ahead of time, as soon as places are known, so the sheet opens full
  useEffect(() => {
    if (tiles.length || !places.length) return
    sb.from('sn_posts').select('id,media,place_slug').is('removed_at', null).order('created_at', { ascending: false }).limit(24).then(({ data }) => {
      const fromPosts: Tile[] = ((data ?? []) as { id: string; media: { url: string; type: string }[]; place_slug: string | null }[])
        .filter((p) => p.media?.[0]?.type === 'image').map((p, k) => ({ key: 'p' + p.id, to: `/app/p/${p.id}`, src: p.media[0].url, label: places.find((x) => x.slug === p.place_slug)?.name ?? '', tall: k % 5 === 0 }))
      const fromPlaces: Tile[] = places.filter((p) => p.photo_url).slice(0, 12).map((p, k) => ({ key: 'l' + p.slug, to: `/app/place/${p.slug}`, slug: p.slug, src: p.photo_url!, label: p.name, tall: k % 4 === 1 }))
      const mix: Tile[] = []; for (let k = 0; k < Math.max(fromPosts.length, fromPlaces.length); k++) { if (fromPlaces[k]) mix.push(fromPlaces[k]); if (fromPosts[k]) mix.push(fromPosts[k]) }
      tileCache = mix.slice(0, 24); setTiles(tileCache)
    })
  }, [places.length]) // eslint-disable-line
  useEffect(() => {
    if (!open || q.trim().length < 2) { setPeople([]); setLoadingPeople(false); return }
    setLoadingPeople(true)
    let live = true
    const h = setTimeout(() => sb.rpc('sn_discover_people', { p_q: q.trim(), p_city: '', p_limit: 6 }).then(({ data }) => { if (!live) return; setPeople((data ?? []) as Person[]); setLoadingPeople(false) }), 220)
    return () => { live = false; clearTimeout(h) }
  }, [q, open])
  useEffect(() => setCursor(-1), [q])

  const ql = q.trim().toLowerCase()
  const pname = (p: Place) => (lang === 'hi' ? p.name_hi || p.name : p.name)
  const mPlaces = useMemo(() => !ql ? [] : places.filter((p) => [p.name, p.name_hi, p.state, p.near_city].some((v) => (v ?? '').toLowerCase().includes(ql)))
    .sort((a, b) => Number(!a.name.toLowerCase().startsWith(ql)) - Number(!b.name.toLowerCase().startsWith(ql))).slice(0, 6), [ql, places])
  const mTrips = useMemo(() => !ql || !trips ? [] : trips.filter((x) => [x.title, x.place?.name, x.place?.name_hi, x.place?.state, x.start_city].some((v) => (v ?? '').toLowerCase().includes(ql))).slice(0, 5), [ql, trips])
  const tripsAt = (slug: string) => trips?.filter((x) => x.place_slug === slug).length ?? 0
  const trending = useMemo(() => [...places].sort((a, b) => tripsAt(b.slug) - tripsAt(a.slug) || a.sort - b.sort).slice(0, 6), [places, trips]) // eslint-disable-line

  const hits: Hit[] = [
    ...mPlaces.map((p) => ({ key: 'pl' + p.slug, to: `/app/place/${p.slug}`, remember: p.name })),
    ...mTrips.map((x) => ({ key: 'tr' + x.id, to: `/app/trip/${x.id}`, remember: q.trim() })),
    ...people.map((p) => ({ key: 'pe' + p.id, to: `/app/u/${p.handle}`, remember: q.trim() })),
  ]
  const idx = (key: string) => hits.findIndex((h) => h.key === key)
  const on = (key: string) => cursor >= 0 && hits[cursor]?.key === key

  const save = (next: string[]) => { setRecent(next); try { localStorage.setItem(RECENT, JSON.stringify(next)) } catch { /* private mode */ } }
  const remember = (v: string) => { const s = v.trim(); if (!s) return; save([s, ...recent.filter((r) => r.toLowerCase() !== s.toLowerCase())].slice(0, 8)) }
  const forget = (v: string) => save(recent.filter((r) => r !== v))
  const submit = () => { remember(q); onClose(q.trim()) }
  const openHit = (h: Hit) => { remember(h.remember); nav(h.to, { viewTransition: true }) }

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
    if (!ql || !hits.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => (c + 1) % hits.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => (c <= 0 ? hits.length - 1 : c - 1)) }
  }
  useEffect(() => { if (cursor < 0) return; list.current?.querySelector(`[data-hit="${hits[cursor]?.key}"]`)?.scrollIntoView({ block: 'nearest' }) }, [cursor]) // eslint-disable-line

  const row = (key: string) => `-mx-2 flex items-center gap-3 rounded-2xl px-2 py-2 transition-colors ${on(key) ? 'bg-white/[.09]' : 'hover:bg-white/[.04]'}`

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-night-950 text-white" role="dialog" aria-modal aria-label={t('explore_search')} onKeyDown={keys}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.18 }}>
          <motion.div className="safe-t sticky top-0 z-10 flex items-center gap-2 bg-night-950/90 px-4 pb-3 pt-3 backdrop-blur-xl" initial={{ y: reduce ? 0 : -16 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
            <button onClick={() => onClose()} className="grid size-11 shrink-0 place-items-center rounded-full bg-white/[.06] active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
            <form className="relative flex-1" role="search" onSubmit={(e) => { e.preventDefault(); if (cursor >= 0 && hits[cursor]) openHit(hits[cursor]); else submit() }}>
              <Search className="absolute left-3.5 top-3 size-5 text-white/45" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('explore_search')} aria-label={t('explore_search')} enterKeyHint="search" autoComplete="off" spellCheck={false}
                role="combobox" aria-expanded={!!ql} aria-controls="ss-results" aria-activedescendant={cursor >= 0 && hits[cursor] ? 'ss-' + hits[cursor].key : undefined}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[.06] pl-11 pr-10 text-[15px] text-white placeholder:text-white/40 focus:border-marigold-500 focus:outline-none" />
              {q && <button type="button" onClick={() => { setQ(''); input.current?.focus() }} className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white/10" aria-label={t('clear')}><X className="size-4" /></button>}
            </form>
          </motion.div>

          {!ql ? (
            <div className="pb-16">
              {recent.length > 0 && <div className="px-5 pt-2">
                <div className="mb-2 flex items-center justify-between"><span className="eyebrow text-white/45">{t('ss_recent')}</span><button onClick={() => save([])} className="text-[12px] font-bold text-white/55 hover:text-white">{t('ss_clear_recent')}</button></div>
                <div className="flex flex-wrap gap-2"><AnimatePresence initial={false}>{recent.map((r) => (
                  <motion.span key={r} layout={!reduce} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} className="inline-flex items-center rounded-full border border-white/10">
                    <button onClick={() => { setQ(r); input.current?.focus() }} className="inline-flex items-center gap-1.5 py-1.5 pl-3 pr-1.5 text-[13px] font-semibold"><Clock className="size-3.5 text-white/50" />{r}</button>
                    <button onClick={() => forget(r)} className="mr-1 grid size-6 place-items-center rounded-full text-white/45 hover:bg-white/10 hover:text-white" aria-label={t('ss_remove', { q: r })}><X className="size-3.5" /></button>
                  </motion.span>))}</AnimatePresence></div>
              </div>}
              {trending.length > 0 && <div className="px-5 pt-5"><div className="eyebrow mb-2 flex items-center gap-1.5 text-white/45"><TrendingUp className="size-3.5 text-marigold-400" />{t('ss_trending')}</div>
                <div className="flex flex-wrap gap-2">{trending.map((p, k) => <motion.span key={p.slug} initial={{ opacity: 0, y: reduce ? 0 : 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : 0.05 + k * 0.03 }}>
                  <PlaceLink slug={p.slug} onClick={() => remember(p.name)} className="inline-flex items-center gap-1.5 rounded-full bg-marigold-500 px-3 py-1.5 text-[13px] font-bold text-ink-900">{pname(p)}{tripsAt(p.slug) > 0 && <span className="rounded-full bg-ink-900/15 px-1.5 text-[11px] tabular-nums">{tripsAt(p.slug)}</span>}</PlaceLink>
                </motion.span>)}</div></div>}
              {/* the dark photo grid */}
              <div className="mt-6 grid grid-cols-3 gap-[3px] [grid-auto-flow:dense] sm:grid-cols-4">
                {tiles.length === 0 && Array.from({ length: 9 }).map((_, k) => <div key={k} className={`min-h-[120px] animate-pulse bg-white/[.05] ${k % 4 === 1 ? 'row-span-2' : ''}`} />)}
                {tiles.map((x, k) => {
                  const inner = <>
                    <img data-morph src={img(x.src, 400)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-105 group-active:scale-105" />
                    {x.label && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-2 pt-6 text-[11px] font-bold">{x.label}</div>}
                  </>
                  const cls = 'group relative block h-full min-h-[120px] overflow-hidden bg-night-800'
                  return (
                    <motion.div key={x.key} className={x.tall ? 'row-span-2' : ''} initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : Math.min(k, 14) * 0.025, type: 'spring', stiffness: 320, damping: 30 }}>
                      {x.slug ? <PlaceLink slug={x.slug} onClick={() => remember(x.label)} className={cls}>{inner}</PlaceLink> : <Link to={x.to} onClick={() => onClose()} className={cls}>{inner}</Link>}
                    </motion.div>)
                })}
              </div>
            </div>
          ) : (
            <div id="ss-results" ref={list} role="listbox" className="space-y-7 px-5 pb-16 pt-2">
              {mPlaces.length > 0 && <Group title={t('places')}>{mPlaces.map((p) => (
                <PlaceLink key={p.slug} slug={p.slug} id={'ss-pl' + p.slug} data-hit={'pl' + p.slug} role="option" aria-selected={on('pl' + p.slug)} onMouseEnter={() => setCursor(idx('pl' + p.slug))} onClick={() => remember(p.name)} className={row('pl' + p.slug)}>
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-night-800">{p.photo_url && <img data-morph src={img(p.photo_url, 160)} alt="" className="size-full object-cover" />}</span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold"><Mark text={pname(p)} q={ql} /></span><span className="flex items-center gap-1 text-[13px] text-white/50"><MapPin className="size-3" /><Mark text={p.state} q={ql} />{tripsAt(p.slug) > 0 && <> · {tripsAt(p.slug)} {t(tripsAt(p.slug) === 1 ? 'ex_trip' : 'ex_trips')}</>}</span></span>
                  {on('pl' + p.slug) && <CornerDownLeft className="size-4 text-white/40" />}
                </PlaceLink>))}</Group>}
              {mTrips.length > 0 && <Group title={t('trips')}>{mTrips.map((x) => (
                <Link key={x.id} to={`/app/trip/${x.id}`} id={'ss-tr' + x.id} data-hit={'tr' + x.id} role="option" aria-selected={on('tr' + x.id)} onMouseEnter={() => setCursor(idx('tr' + x.id))} onClick={() => remember(q)} className={row('tr' + x.id)}>
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-night-800">{(x.cover_url || x.place?.photo_url) && <img src={img(x.cover_url || x.place?.photo_url, 160)} alt="" loading="lazy" className="size-full object-cover" />}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold leading-snug"><Mark text={x.title} q={ql} /></span><span className="flex items-center gap-1 text-[13px] text-white/50"><CalendarDays className="size-3" />{fmtRange(x.start_date, x.end_date, lang)} · <Mark text={x.start_city} q={ql} /></span></span>
                  {on('tr' + x.id) && <CornerDownLeft className="size-4 text-white/40" />}
                </Link>))}</Group>}
              {people.length > 0 && <Group title={t('people')}>{people.map((p) => (
                <Link key={p.id} to={`/app/u/${p.handle}`} id={'ss-pe' + p.id} data-hit={'pe' + p.id} role="option" aria-selected={on('pe' + p.id)} onMouseEnter={() => setCursor(idx('pe' + p.id))} onClick={() => remember(q)} className={row('pe' + p.id)}>
                  <Avatar url={p.avatar_url} name={p.name} size={44} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold"><Mark text={p.name} q={ql} /></span><span className="text-[13px] text-white/50">@{p.handle}{p.home_city ? ` · ${p.home_city}` : ''}</span></span>
                  {on('pe' + p.id) && <CornerDownLeft className="size-4 text-white/40" />}
                </Link>))}</Group>}
              {loadingPeople && <div className="flex items-center gap-2 text-[13px] text-white/50"><Loader2 className="size-4 animate-spin" />{t('ss_searching')}</div>}
              {!mPlaces.length && !mTrips.length && !people.length && !loadingPeople && <div className="pt-8 text-center">
                <p className="text-white/60">{t('no_results')}</p>
                {trending.length > 0 && <><div className="eyebrow mt-6 text-white/40">{t('ss_jump')}</div><div className="mt-3 flex flex-wrap justify-center gap-2">{trending.slice(0, 4).map((p) => <PlaceLink key={p.slug} slug={p.slug} className="rounded-full border border-white/15 px-3 py-1.5 text-[13px] font-semibold">{pname(p)}</PlaceLink>)}</div></>}
              </div>}
              <button onClick={submit} className="w-full rounded-2xl bg-marigold-500 py-3 text-sm font-extrabold text-ink-900">{t('ss_all', { q: q.trim() })}</button>
              {hits.length > 1 && <p className="hidden text-center text-[12px] text-white/35 lg:block">{t('ss_keys')}</p>}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>, document.body)
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <div><div className="eyebrow mb-1 text-white/45">{title}</div><div className="space-y-0.5">{children}</div></div>
}
