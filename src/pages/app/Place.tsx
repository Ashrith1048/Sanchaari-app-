import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Share2, Map as MapIcon, Lightbulb, ShieldAlert, ShieldCheck, CheckCircle2, XCircle, Star, Phone, ThumbsUp, MapPin, Images, ChevronRight, Compass, Camera, Wallet, CalendarDays, Sun, Navigation, Users } from 'lucide-react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Rise } from '../../components/fx'
import { HeroStrip, Dots, Lightbox, type Shot } from '../../components/explore/Gallery'
import { PlaceLink } from '../../components/explore/PlaceLink'

const EASE = [0.16, 1, 0.3, 1] as const
import { AlertBody, ReportAlert } from '../../components/AlertKit'
import type { MapAlert } from '../../lib/mapdata'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Place as P, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago, fmtDate, img, inr, todayIST } from '../../lib/format'
import { TripCard, priceNow } from '../../components/cards'
import { PostCard, loadPostStats, share, type PostStats } from '../../components/PostCard'
import { Avatar, Button, Empty, Field, Sheet, Spinner, useToast } from '../../components/ui'

type PlaceData = {
  photos: { post_id: string; url: string; type: string }[]
  tips: { id: string; kind: string; title: string; body: string; contact_name: string | null; has_contact: boolean; helpful: number; voted: boolean; created_at: string; author: { id: string; handle: string; name: string; avatar_url: string | null }; level: { level: number; points: number } }[]
  alerts: MapAlert[]
  travellers: number
}
const TIP_KINDS = ['tip', 'do', 'dont', 'recommend', 'contact'] as const

export default function Place() {
  const { slug } = useParams(); const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const reduce = useReducedMotion()
  const [p, setP] = useState<P | null | undefined>(undefined); const [trips, setTrips] = useState<Trip[] | null>(null); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[] | null>(null); const [stats, setStats] = useState<Record<string, PostStats>>({})
  const [pd, setPd] = useState<PlaceData | null>(null)
  const [all, setAll] = useState<P[]>([])
  const [tipOpen, setTipOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const [shot, setShot] = useState(0); const [viewer, setViewer] = useState<number | null>(null)
  const [tipKind, setTipKind] = useState('')
  const [morePosts, setMorePosts] = useState(false)
  const [active, setActive] = useState<Sec>('trips')
  const [stuck, setStuck] = useState(false)
  const load = useCallback(() => sb.rpc('sn_place_page', { p_slug: slug! }).then(({ data }) => setPd(data as PlaceData)), [slug])
  useEffect(() => { setP(undefined); setTrips(null); setPosts(null); setPd(null); setShot(0); setTipKind(''); setMorePosts(false); setViewer(null) }, [slug])
  useEffect(() => {
    let live = true // a slow answer for the previous place must not land on this one
    sb.from('sn_places').select('*').eq('slug', slug!).maybeSingle().then(({ data }) => { if (live) setP((data as P) ?? null) })
    sb.from('sn_trips').select(TRIP_SELECT).eq('place_slug', slug!).eq('status', 'published').gte('start_date', todayIST()).order('start_date').then(async ({ data }) => { const l = (data ?? []) as Trip[]; const c = await seatCounts(l.map((x) => x.id)); if (live) { setCounts(c); setTrips(l) } })
    sb.from('sn_posts').select(POST_SELECT).eq('place_slug', slug!).is('removed_at', null).order('created_at', { ascending: false }).limit(30).then(async ({ data }) => { const l = (data ?? []) as Post[]; const st = await loadPostStats(l.map((x) => x.id), me?.profile.id); if (live) { setStats(st); setPosts(l) } })
    sb.rpc('sn_place_page', { p_slug: slug! }).then(({ data }) => { if (live) setPd(data as PlaceData) })
    return () => { live = false }
  }, [slug, me?.profile.id, load])
  useEffect(() => { if (!p) return; const prev = document.title; document.title = `${lang === 'hi' ? p.name_hi || p.name : p.name} · Sanchaari`; return () => { document.title = prev } }, [p, lang])
  useEffect(() => { sb.from('sn_places').select('*').order('sort').then(({ data }) => setAll((data ?? []) as P[])) }, [])

  // parallax: the photo drifts slower than the page and stretches a little on pull-down
  const { scrollY } = useScroll()
  const heroY = useTransform(scrollY, [0, 600], [0, 180])
  const heroScale = useTransform(scrollY, [-200, 0, 600], [1.25, 1, 1.06])
  const titleOpacity = useTransform(scrollY, [0, 260], [1, 0])
  const titleY = useTransform(scrollY, [0, 260], [0, -40])
  const tabsRef = useRef<HTMLDivElement>(null)
  useMotionValueEvent(scrollY, 'change', () => { const el = tabsRef.current; if (!el) return; setStuck(el.getBoundingClientRect().top <= parseFloat(getComputedStyle(el).top) + 1) })

  const secRefs = useRef<Partial<Record<Sec, HTMLElement | null>>>({})
  useEffect(() => {
    if (!p) return
    const io = new IntersectionObserver((es) => { const hit = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (hit) setActive(hit.target.getAttribute('data-sec') as Sec) }, { rootMargin: '-150px 0px -55% 0px' })
    Object.values(secRefs.current).forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [p])
  const jump = (s: Sec) => { setActive(s); secRefs.current[s]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }) }

  const shots = useMemo<Shot[]>(() => {
    const out: Shot[] = []; const seen = new Set<string>()
    if (p?.photo_url) { out.push({ url: p.photo_url, type: 'image' }); seen.add(p.photo_url) }
    for (const x of pd?.photos ?? []) if (!seen.has(x.url)) { seen.add(x.url); out.push({ url: x.url, type: x.type, post_id: x.post_id }) }
    return out
  }, [p?.photo_url, pd])
  const scams = pd?.alerts.filter((a) => a.kind === 'scam') ?? []
  const others = pd?.alerts.filter((a) => a.kind !== 'scam') ?? []
  const kinds = TIP_KINDS.filter((k) => pd?.tips.some((x) => x.kind === k))
  const tips = (pd?.tips ?? []).filter((x) => !tipKind || x.kind === tipKind)
  const similar = useMemo(() => !p ? [] : all.filter((x) => x.slug !== p.slug && x.photo_url && x.vibes.some((v) => p.vibes.includes(v)))
    .sort((a, b) => b.vibes.filter((v) => p.vibes.includes(v)).length - a.vibes.filter((v) => p.vibes.includes(v)).length).slice(0, 8), [all, p])

  if (p === undefined) return <div className="mx-auto max-w-3xl"><div className="h-[62vh] max-h-[560px] min-h-80 animate-pulse bg-night-800 sm:rounded-b-[2rem]" /><div className="space-y-3 p-5"><div className="h-6 w-1/2 animate-pulse rounded-full bg-sand-100 dark:bg-white/[.06]" /><div className="h-24 animate-pulse rounded-3xl bg-sand-100 dark:bg-white/[.06]" /></div></div>
  if (p === null) return <div className="mx-auto max-w-3xl pt-20"><Empty icon={<MapPin className="size-8" />} text={t('pl_not_found')} action={<Link to="/app/explore?tab=places" className="font-semibold text-teal-800 underline dark:text-marigold-400">{t('pl_back_explore')}</Link>} /></div>

  const name = lang === 'hi' ? p.name_hi || p.name : p.name
  const back = () => (history.length > 1 ? nav(-1) : nav('/app/explore'))
  const doShare = () => share(`/app/place/${p.slug}`, name, undefined, undefined, { type: 'place', id: p.slug })
  const secs: { v: Sec; l: string; n: number | null }[] = [
    { v: 'trips', l: t('pl_trips'), n: trips?.length ?? null }, { v: 'posts', l: t('pl_posts'), n: posts?.length ?? null },
    { v: 'tips', l: t('pl_tips'), n: pd?.tips.length ?? null }, { v: 'alerts', l: t('pl_alerts'), n: pd?.alerts.length ?? null },
  ]
  const shownPosts = (posts ?? []).slice(0, morePosts ? 30 : 3)

  return (
    <div className="mx-auto max-w-3xl pb-16">
      {/* hero */}
      <div className="relative h-[62vh] max-h-[560px] min-h-80 overflow-hidden bg-night-800 sm:rounded-b-[2rem]">
        {shots.length > 0 && <HeroStrip shots={shots} index={Math.min(shot, shots.length - 1)} onIndex={setShot} onOpen={() => setViewer(Math.min(shot, shots.length - 1))} y={heroY} scale={heroScale} />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-black/30" />
        <button onClick={back} style={{ top: 'calc(env(safe-area-inset-top) + 12px)' }} className="glass absolute left-3 z-10 grid size-10 place-items-center rounded-full text-white" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <button onClick={doShare} style={{ top: 'calc(env(safe-area-inset-top) + 12px)' }} className="glass absolute right-3 z-10 grid size-10 place-items-center rounded-full text-white" aria-label={t('share')}><Share2 className="size-5" /></button>
        <motion.div className="pointer-events-none absolute inset-x-5 bottom-5 text-white" style={reduce ? undefined : { opacity: titleOpacity, y: titleY }}>
          <motion.div initial={{ opacity: 0, y: reduce ? 0 : 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <div className="eyebrow text-marigold-400">{p.state}</div>
            <h1 className="mt-1 font-display text-[48px] leading-[.95] sm:text-[60px]">{name}</h1>
            <p className="pointer-events-auto mt-2 text-[13px] text-white/75">{p.vibes.map((v, i) => <span key={v}>{i > 0 && ' · '}<Link to={`/app/explore?tab=places&vibe=${v}`} className="underline-offset-2 hover:underline">{t('v_' + v)}</Link></span>)}{pd && pd.travellers > 1 ? ' · ' + t('place_travellers', { n: pd.travellers }) : ''}</p>
          </motion.div>
          <div className="pointer-events-auto mt-4 flex flex-wrap items-center gap-2">
            <Link to={`/app/map?place=${p.slug}`} viewTransition className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-bold"><MapIcon className="size-4" />{t('place_on_map')}</Link>
            {shots.length > 1 && <button onClick={() => setViewer(0)} className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-bold"><Images className="size-4" />{t('pl_photos_n', { n: shots.length })}</button>}
            <span className="ml-auto"><Dots n={shots.length} i={shot} onPick={setShot} /></span>
          </div>
        </motion.div>
      </div>

      {/* scam alerts are too important to sit at the bottom */}
      {scams.length > 0 && <motion.button initial={{ opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} onClick={() => jump('alerts')}
        className="mx-5 mt-4 flex w-[calc(100%-2.5rem)] items-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-left">
        <ShieldAlert className="size-5 shrink-0 text-red-500" /><span className="min-w-0 flex-1"><span className="block text-[14px] font-bold">{t('pl_scams')} · {scams.length}</span><span className="muted block truncate text-[13px]">{scams[0].title}</span></span><ChevronRight className="muted size-4" />
      </motion.button>}

      <QuickFacts p={p} trips={trips} counts={counts} pd={pd} />

      {/* sticky section tabs; a compact title bar fades in above them once they reach the top */}
      <div ref={tabsRef} className="sticky z-20 mt-4 border-b hairline bg-sand-50/90 backdrop-blur-xl dark:bg-night-950/90" style={{ top: 'calc(env(safe-area-inset-top) + 48px)' }}>
        <motion.div aria-hidden={!stuck} initial={false} animate={{ opacity: stuck ? 1 : 0 }} transition={{ duration: reduce ? 0 : 0.2 }}
          className={`absolute inset-x-0 bottom-full flex items-center gap-2 bg-sand-50/95 px-2 backdrop-blur-xl dark:bg-night-950/95 ${stuck ? '' : 'pointer-events-none'}`} style={{ height: 'calc(env(safe-area-inset-top) + 48px)', paddingTop: 'env(safe-area-inset-top)' }}>
          <button onClick={back} tabIndex={stuck ? 0 : -1} className="grid size-10 place-items-center" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
          <span className="min-w-0 flex-1 truncate font-display text-[19px]">{name}</span>
          <button onClick={doShare} tabIndex={stuck ? 0 : -1} className="grid size-10 place-items-center" aria-label={t('share')}><Share2 className="size-5" /></button>
        </motion.div>
        <div role="tablist" className="no-scrollbar flex gap-1 overflow-x-auto px-3">
          {secs.map((s) => <button key={s.v} role="tab" aria-selected={active === s.v} onClick={() => jump(s.v)} className={`relative shrink-0 px-3 py-3 text-[14px] font-bold transition-colors ${active === s.v ? '' : 'muted'}`}>
            {s.l}{s.n != null && s.n > 0 && <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${s.v === 'alerts' ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-sand-100 dark:bg-white/10'}`}>{s.n}</span>}
            {active === s.v && <motion.span layoutId="pl-tab" className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-marigold-500" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          </button>)}
        </div>
      </div>

      {/* trips */}
      <section ref={(el) => { secRefs.current.trips = el }} data-sec="trips" className="scroll-mt-32 pt-6">
        <SecHead title={t('place_trips')} />
        {!trips ? <Spinner /> : trips.length === 0 ? <Empty icon={<Compass className="size-8" />} text={t('no_trips_here')} action={me?.profile.account_type === 'traveller' ? <Link to="/app/create?mode=trip"><Button>{t('new_trip')}</Button></Link> : undefined} />
          : <div className="grid gap-4 px-5 sm:grid-cols-2">{trips.map((x, k) => <Rise key={x.id} i={k}><TripCard trip={x} counts={counts[x.id]} /></Rise>)}</div>}
      </section>

      {/* posts */}
      <section ref={(el) => { secRefs.current.posts = el }} data-sec="posts" className="scroll-mt-32 pt-10">
        <SecHead title={t('pl_posts')} />
        {shots.length > 1 && <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 pb-4">
          {shots.map((x, k) => <button key={x.url + k} onClick={() => setViewer(k)} aria-label={t('pl_photo_of', { i: k + 1, n: shots.length })} className="press relative size-24 shrink-0 overflow-hidden rounded-2xl bg-night-800">
            {x.type === 'video' ? <video src={x.url} muted playsInline className="size-full object-cover" /> : <img src={img(x.url, 240)} alt="" loading="lazy" className="size-full object-cover" />}
          </button>)}
        </div>}
        {!posts ? <Spinner /> : posts.length === 0 ? <Empty icon={<Camera className="size-8" />} text={t('pl_no_posts')} action={me ? <Link to="/app/create"><Button variant="outline"><Camera className="size-4" />{t('pl_add_post')}</Button></Link> : undefined} />
          : <div className="sm:px-5">{shownPosts.map((x) => <PostCard key={x.id} post={x} stats={stats[x.id]} onRemoved={(id) => setPosts((l) => (l ?? []).filter((y) => y.id !== id))} />)}
            {posts.length > 3 && !morePosts && <div className="px-5 pt-2"><Button variant="outline" className="w-full" onClick={() => setMorePosts(true)}>{t('pl_show_more', { n: posts.length - 3 })}</Button></div>}</div>}
      </section>

      {/* tips */}
      <section ref={(el) => { secRefs.current.tips = el }} data-sec="tips" className="scroll-mt-32 px-5 pt-10">
        <SecHead title={t('pl_tips')} flush />
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => (me ? setTipOpen(true) : nav('/app/login'))}><Lightbulb className="size-4" />{t('tip_new')}</Button>
        </div>
        {kinds.length > 1 && <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
          <button className={`chip shrink-0 ${!tipKind ? 'chip-on' : ''}`} aria-pressed={!tipKind} onClick={() => setTipKind('')}>{t('pl_tips_all')}</button>
          {kinds.map((k) => <button key={k} className={`chip shrink-0 ${tipKind === k ? 'chip-on' : ''}`} aria-pressed={tipKind === k} onClick={() => setTipKind(tipKind === k ? '' : k)}>{t('tip_' + k)} · {pd!.tips.filter((x) => x.kind === k).length}</button>)}
        </div>}
        {!pd ? <Spinner /> : pd.tips.length === 0 ? <Empty icon={<Lightbulb className="size-8" />} text={t('pl_no_tips')} />
          : <motion.ul layout={!reduce} className="mt-4 space-y-4"><AnimatePresence initial={false} mode="popLayout">{tips.map((x) => <motion.li key={x.id} layout={!reduce} initial={{ opacity: 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: reduce ? 1 : 0.97 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}><TipCard tip={x} onChange={load} /></motion.li>)}</AnimatePresence></motion.ul>}
      </section>

      {/* alerts */}
      <section ref={(el) => { secRefs.current.alerts = el }} data-sec="alerts" className="scroll-mt-32 px-5 pt-10">
        <SecHead title={t('pl_alerts')} flush />
        <Button variant="outline" className="w-full" onClick={() => (me ? setAlertOpen(true) : nav('/app/login'))}><ShieldAlert className="size-4" />{t('alert_new')}</Button>
        {!pd ? <Spinner /> : pd.alerts.length === 0 ? <Empty icon={<ShieldCheck className="size-8" />} text={t('pl_no_alerts')} /> : <div className="mt-4 space-y-5">
          {scams.length > 0 && <div className="space-y-2"><h3 className="eyebrow text-red-500">{t('pl_scams')}</h3>{scams.map((a) => <div key={a.id} className="rounded-3xl bg-night-900 p-5 text-white ring-1 ring-red-500/30"><AlertBody a={a} onVoted={() => load()} /></div>)}</div>}
          {others.length > 0 && <div className="space-y-2"><h3 className="eyebrow muted">{t('pl_other_alerts')}</h3>{others.map((a) => <div key={a.id} className="rounded-3xl bg-night-900 p-5 text-white"><AlertBody a={a} onVoted={() => load()} /></div>)}</div>}
        </div>}
      </section>

      {similar.length > 0 && <section className="pt-12">
        <SecHead title={t('pl_more_places')} />
        <div className="no-scrollbar flex gap-3 overflow-x-auto px-5 pb-2">
          {similar.map((x) => <PlaceLink key={x.slug} slug={x.slug} className="press group relative block h-[200px] w-[150px] shrink-0 overflow-hidden rounded-[22px] bg-night-800">
            <img data-morph src={img(x.photo_url!, 400)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute inset-x-3 bottom-3 text-white"><div className="font-display text-[18px] leading-none">{lang === 'hi' ? x.name_hi || x.name : x.name}</div><div className="mt-1 text-[11px] text-white/70">{x.state}</div></div>
          </PlaceLink>)}
        </div>
      </section>}

      <AnimatePresence>{viewer != null && shots.length > 0 && <Lightbox key="lb" shots={shots} start={viewer} onClose={() => setViewer(null)} />}</AnimatePresence>
      {tipOpen && <TipForm slug={p.slug} onClose={() => setTipOpen(false)} />}
      {alertOpen && <ReportAlert onClose={() => setAlertOpen(false)} places={p.lat != null ? [{ slug: p.slug, name: p.name, lat: p.lat as number, lng: p.lng as number }] : []} defaultPlace={p.slug} />}
    </div>
  )
}

type Sec = 'trips' | 'posts' | 'tips' | 'alerts'
function SecHead({ title, flush }: { title: string; flush?: boolean }) {
  return <h2 className={`mb-4 font-display text-[24px] font-semibold leading-tight ${flush ? '' : 'px-5'}`}>{title}</h2>
}

/** Quick facts, worked out only from real data: trips, prices, dates, tips and alerts. */
function QuickFacts({ p, trips, counts, pd }: { p: P; trips: Trip[] | null; counts: Record<string, Counts>; pd: PlaceData | null }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const facts: { icon: typeof Wallet; k: string; v: string }[] = []
  if (trips && trips.length) {
    const paid = trips.filter((x) => x.kind !== 'free').map((x) => priceNow(x, counts[x.id]))
    if (paid.length) facts.push({ icon: Wallet, k: t('pl_f_from'), v: inr(Math.min(...paid)) })
    else facts.push({ icon: Wallet, k: t('pl_f_free'), v: String(trips.length) })
    facts.push({ icon: CalendarDays, k: t('pl_f_next'), v: fmtDate(trips[0].start_date, lang, { weekday: 'short', day: 'numeric', month: 'short' }) })
    const months = [...new Set(trips.map((x) => x.start_date.slice(0, 7)))].slice(0, 4).map((m) => fmtDate(m + '-01', lang, { month: 'short' }))
    if (months.length > 1) facts.push({ icon: Sun, k: t('pl_f_months'), v: months.join(', ') })
  }
  if (p.near_city) facts.push({ icon: Navigation, k: t('pl_f_near'), v: p.near_city })
  if (pd && pd.travellers > 1) facts.push({ icon: Users, k: t('pl_f_travellers'), v: String(pd.travellers) })
  if (pd && pd.tips.length) facts.push({ icon: Lightbulb, k: t('pl_f_tips'), v: String(pd.tips.length) })
  if (!facts.length) return null
  return (
    <div className="no-scrollbar mt-4 flex gap-2.5 overflow-x-auto px-5 pb-1">
      {facts.map((f, k) => { const I = f.icon; return (
        <motion.div key={f.k} initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + k * 0.05, type: 'spring', stiffness: 380, damping: 30 }}
          className="flex shrink-0 items-center gap-3 rounded-2xl border hairline bg-white/60 py-2.5 pl-3 pr-4 dark:bg-white/[.04]">
          <span className="grid size-9 place-items-center rounded-xl bg-marigold-500 text-ink-900"><I className="size-[18px]" /></span>
          <span><span className="muted block text-[11px] font-semibold">{f.k}</span><span className="block text-[15px] font-bold leading-tight">{f.v}</span></span>
        </motion.div>) })}
    </div>
  )
}

const LEVEL_TONE = ['bg-white/10 text-ink-700 dark:text-white/70', 'bg-teal-100 text-teal-900 dark:bg-white/10 dark:text-white', 'bg-marigold-100 text-ink-900', 'bg-marigold-500 text-ink-900', 'bg-ink-900 text-marigold-400 dark:bg-white dark:text-ink-900']
function TipCard({ tip, onChange }: { tip: PlaceData['tips'][number]; onChange: () => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [phone, setPhone] = useState<string | null>(null)
  const KIcon = { tip: Lightbulb, do: CheckCircle2, dont: XCircle, recommend: Star, contact: Phone }[tip.kind as 'tip'] ?? Lightbulb
  const vote = async () => { if (!me) { toast(t('guest_join')); return } const { error } = await sb.rpc('sn_vote_tip', { p_tip: tip.id }); if (error) toast(error.message.includes('own_tip') ? t('tip_own') : t('something_wrong')); else onChange() }
  const reveal = async () => { if (!me) { toast(t('tip_signin')); return } const { data } = await sb.rpc('sn_tip_contact', { p_tip: tip.id }); setPhone((data as string) || '—') }
  return (
    <div className="card p-5">
      <div className="flex items-center gap-2"><span className={`grid size-8 place-items-center rounded-full ${tip.kind === 'dont' ? 'bg-red-500/15 text-red-600' : 'bg-marigold-500/20 text-marigold-700 dark:text-marigold-400'}`}><KIcon className="size-4" /></span><span className="eyebrow muted">{t('tip_' + tip.kind)}</span><span className="muted ml-auto text-xs">{ago(tip.created_at, lang)}</span></div>
      <div className="mt-2 text-[16px] font-bold leading-snug">{tip.title}</div>
      <p className="mt-1 text-[14.5px] leading-relaxed text-ink-700 dark:text-white/75">{tip.body}</p>
      {tip.kind === 'contact' && tip.has_contact && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-sand-100 px-3 py-2.5 text-sm dark:bg-white/[.05]"><Phone className="size-4" /><span className="font-semibold">{tip.contact_name}</span>{phone ? <a href={`tel:${phone}`} className="ml-auto font-bold underline">{phone}</a> : <button onClick={reveal} className="ml-auto font-bold text-teal-800 dark:text-marigold-400">{t('tip_call')}</button>}</div>}
      {tip.kind === 'contact' && !tip.has_contact && tip.contact_name && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-sand-100 px-3 py-2.5 text-sm dark:bg-white/[.05]"><MapPin className="size-4" /><span className="font-semibold">{tip.contact_name}</span></div>}
      <div className="mt-3 flex items-center gap-2">
        <Link to={`/app/u/${tip.author.handle}`} className="flex min-w-0 items-center gap-2"><Avatar url={tip.author.avatar_url} name={tip.author.name} size={26} /><span className="truncate text-sm font-semibold">{tip.author.name}</span></Link>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${LEVEL_TONE[tip.level.level] ?? LEVEL_TONE[0]}`}>{t('level_' + tip.level.level)}</span>
        <button onClick={vote} aria-pressed={tip.voted} className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold transition active:scale-95 ${tip.voted ? 'bg-marigold-500 text-ink-900' : 'border hairline'}`}><ThumbsUp className="size-3.5" />{t('tip_helpful')} · {tip.helpful}</button>
      </div>
    </div>
  )
}

function TipForm({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [f, setF] = useState({ kind: 'tip' as (typeof TIP_KINDS)[number], title: '', body: '', contact_name: '', contact_phone: '', consent: false })
  const [busy, setBusy] = useState(false)
  const ok = f.title.trim().length >= 6 && f.body.trim().length >= 10 && (f.kind !== 'contact' || (f.contact_name.trim() && (!f.contact_phone || f.consent)))
  async function send() {
    if (!me) return
    setBusy(true)
    const row: Record<string, unknown> = { user_id: me.profile.id, place_slug: slug, kind: f.kind, title: f.title.trim(), body: f.body.trim() }
    if (f.kind === 'contact') { row.contact_name = f.contact_name.trim(); if (f.contact_phone) { row.contact_phone = f.contact_phone.trim(); row.contact_consent = f.consent } else row.contact_consent = true }
    const { error } = await sb.from('sn_tips').insert(row)
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    toast(t('tip_review')); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('tip_new')}>
      <div className="space-y-4">
        <Field label={t('tip_kind')}><div className="flex flex-wrap gap-2">{TIP_KINDS.map((k) => <button key={k} type="button" onClick={() => setF({ ...f, kind: k })} aria-pressed={f.kind === k} className={`chip ${f.kind === k ? 'chip-on' : ''}`}>{t('tip_' + k)}</button>)}</div></Field>
        <Field label={t('tip_title')}><input className="field" maxLength={90} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('tip_body')}><textarea className="field min-h-24" maxLength={800} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        {f.kind === 'contact' && <>
          <Field label={t('tip_contact_name')}><input className="field" maxLength={60} value={f.contact_name} onChange={(e) => setF({ ...f, contact_name: e.target.value })} /></Field>
          <Field label={t('tip_contact_phone')}><input className="field" inputMode="tel" maxLength={15} value={f.contact_phone} onChange={(e) => setF({ ...f, contact_phone: e.target.value.replace(/[^0-9+ ]/g, '') })} /></Field>
          {f.contact_phone && <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />{t('tip_consent')}</label>}
        </>}
        <p className="muted text-xs">{t('tip_review')}</p>
        <Button className="w-full" size="lg" busy={busy} disabled={!ok} onClick={send}>{t('send')}</Button>
      </div>
    </Sheet>
  )
}

export function PostView() {
  const { id } = useParams(); const { t } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState<Post | null | undefined>(undefined); const [s, setS] = useState<Record<string, PostStats>>({})
  useEffect(() => { sb.from('sn_posts').select(POST_SELECT).eq('id', id!).maybeSingle().then(async ({ data }) => { setP(data as Post); if (data) setS(await loadPostStats([data.id], me?.profile.id)) }) }, [id, me?.profile.id])
  return <div className="mx-auto max-w-xl"><div className="safe-t sticky top-0 z-30 flex h-14 items-center border-b hairline bg-sand-50/90 px-2 backdrop-blur dark:bg-night-950/90"><button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center" aria-label={t('back')}><ArrowLeft className="size-5" /></button><span className="font-semibold">{t('posts')}</span></div>
    {p === undefined ? <Spinner /> : p === null ? <p className="muted p-8 text-center">{t('post_gone')}</p> : <div className="sm:p-4"><PostCard post={p} stats={s[p.id]} onRemoved={() => nav('/app')} /></div>}</div>
}
