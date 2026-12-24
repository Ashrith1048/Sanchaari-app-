import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, MessageCircle, Clock, Compass, ArrowRight, Map as MapIcon } from 'lucide-react'
import { PullToRefresh, useRefreshSignal } from '../../components/PullToRefresh'
import { Reveal, Rise, useCountdown } from '../../components/fx'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, fmtDateTime, todayIST, weekends } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { StoryBar } from '../../components/Stories'
import { TripCard } from '../../components/cards'
import { PostCard, loadPostStats, type PostStats } from '../../components/PostCard'
import { Button, Empty, SectionHead, CardSkeletonRow, PostSkeleton } from '../../components/ui'
import { LangSwitch } from '../../components/LangSwitch'
import { VibeDeck } from '../../components/VibeDeck'
import { TripTracker } from '../../components/TripTracker'

export function GuestBanner() {
  const { t } = useT(); const { me, session, loading } = useAuth()
  if (me || session || loading) return null
  return (
    <div className="relative mx-5 mt-4 flex items-center gap-4 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-teal-800 to-teal-950 p-5 text-white">
      <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-marigold-500/25 blur-2xl" />
      <div className="relative flex-1"><p className="font-bold tracking-tight">{t('guest_banner')}</p><p className="text-[13px] text-white/70">{t('guest_join')}</p></div>
      <Link to="/app/login?signup=1" className="plunk relative shrink-0 rounded-xl bg-marigold-500 px-5 py-2.5 text-sm font-extrabold text-ink-900">{t('land_cta')}</Link>
    </div>
  )
}

type NextDrop = { drop_at: string; trip_id: string; title: string; place: string; place_slug: string | null; followers_early: boolean } | null

export default function Home() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [stats, setStats] = useState<Record<string, PostStats>>({})
  const [drop, setDrop] = useState<NextDrop>(null)
  const [tick, setTick] = useState(0)
  const [next, setNext] = useState<Trip | null>(null)
  const city = me?.profile.home_city || ''
  const cd = useCountdown(drop?.drop_at)

  const loadTrips = useCallback(async () => {
    const sat = weekends(1)[0]
    const today = todayIST()
    // trips starting between today and the end of next weekend, own city first
    const [{ data }, nd] = await Promise.all([
      sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', today).lte('start_date', addDays(sat, 8)).order('start_date').limit(20),
      sb.rpc('sn_next_drop'),
    ])
    const list = ((data ?? []) as Trip[]).sort((a, b) => Number(b.start_city === city) - Number(a.start_city === city))
    setCounts(await seatCounts(list.map((x) => x.id))); setTrips(list)
    setDrop((nd.data as NextDrop) ?? null)
  }, [city])

  const loadPosts = useCallback(async () => {
    const { data } = await sb.from('sn_posts').select(POST_SELECT).is('removed_at', null).order('created_at', { ascending: false }).limit(30)
    let list = (data ?? []) as Post[]
    if (me) {
      const { data: f } = await sb.from('sn_follows').select('followee').eq('follower', me.profile.id)
      const fset = new Set((f ?? []).map((x) => x.followee))
      // people you follow first within the last 3 days, then everyone else by time
      const mine = (p: Post) => (fset.has(p.user_id) || p.user_id === me.profile.id) && Date.now() - new Date(p.created_at).getTime() < 3 * 86400000
      list = [...list.filter(mine), ...list.filter((p) => !mine(p))]
    }
    setStats(await loadPostStats(list.map((p) => p.id), me?.profile.id)); setPosts(list)
  }, [me?.profile.id]) // eslint-disable-line

  useEffect(() => { loadTrips() }, [loadTrips])
  // your next confirmed trip, shown as a live tracking card
  useEffect(() => {
    if (!me) { setNext(null); return }
    sb.from('sn_bookings').select(`trip:sn_trips(${TRIP_SELECT})`).eq('user_id', me.profile.id).eq('status', 'confirmed').then(({ data }) => {
      const list = ((data ?? []) as unknown as { trip: Trip }[]).map((x) => x.trip).filter((x) => x && x.end_date >= todayIST()).sort((a, b) => a.start_date.localeCompare(b.start_date))
      setNext(list[0] ?? null)
    })
  }, [me?.profile.id, tick]) // eslint-disable-line
  useEffect(() => { loadPosts() }, [loadPosts])
  const refreshAll = useCallback(() => { setTick((n) => n + 1); return Promise.all([loadTrips(), loadPosts()]) }, [loadTrips, loadPosts])
  useRefreshSignal(() => { refreshAll() })

  return (
    <PullToRefresh onRefresh={refreshAll}>
    <div className="mx-auto max-w-2xl">
      <header className="safe-t sticky top-0 z-30 flex h-16 items-center justify-between bg-sand-50/80 px-5 backdrop-blur-xl dark:bg-night-950/75 lg:hidden">
        <Logo />
        <div className="flex items-center gap-2">
          {!me && <LangSwitch />}
          <Link to="/app/map" className="grid size-10 place-items-center rounded-full border hairline bg-white/60 transition active:scale-90 dark:bg-white/[.04]" aria-label={t('nav_map')}><MapIcon className="size-[19px]" /></Link>
          {me && <>
            <Link to="/app/alerts" className="relative grid size-10 place-items-center rounded-full border hairline bg-white/60 transition active:scale-90 dark:bg-white/[.04]" aria-label={t('nav_alerts')}><Bell className="size-[19px]" />{me.unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-marigold-500 ring-2 ring-sand-50 dark:ring-night-950" />}</Link>
            <Link to="/app/messages" className="relative grid size-10 place-items-center rounded-full border hairline bg-white/60 transition active:scale-90 dark:bg-white/[.04]" aria-label={t('nav_messages')}><MessageCircle className="size-[19px]" />{me.dm_unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-marigold-500 ring-2 ring-sand-50 dark:ring-night-950" />}</Link>
          </>}
        </div>
      </header>
      <GuestBanner />
      <StoryBar key={tick} />
      {next && <Reveal className="mx-5 mt-4"><TripTracker trip={next} /></Reveal>}

      {drop && (
        <Reveal className="relative mx-5 mt-4 overflow-hidden rounded-[28px] border border-white/10 bg-night-900 p-6 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
          <div className="glow pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-marigold-500/25 blur-3xl" />
          <Link to={`/app/trip/${drop.trip_id}`} className="relative block">
            <div className="eyebrow flex items-center gap-2 text-marigold-400"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>{t('drop_title')}</div>
            <p className="mt-3 font-display text-[26px] leading-[1.08]">{t('drop_next', { date: fmtDateTime(drop.drop_at, lang) })}</p>
            <p className="mt-2 text-[14px] leading-snug text-white/70">{drop.title} · {drop.place}</p>
            {cd && !cd.done && <div className="mt-5 grid grid-cols-4 gap-2.5">
              {([['d', cd.d], ['h', cd.h], ['m', cd.m], ['s', cd.s]] as const).map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-white/10 bg-black/20 py-3 text-center backdrop-blur">
                  <div className="font-mono text-[26px] font-semibold leading-none tabular-nums">{String(v).padStart(2, '0')}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/50">{k}</div>
                </div>))}
            </div>}
            {drop.followers_early && <p className="mt-4 text-[13px] text-white/70"><Clock className="mr-1 inline size-3.5" />{t('early_access')}</p>}
          </Link>
        </Reveal>
      )}

      <section className="mt-10">
        <SectionHead title={t('this_weekend')} action={<Link to="/app/explore" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{t('see_all')}<ArrowRight className="size-3.5" /></Link>} />
        {!trips ? <CardSkeletonRow /> : trips.length === 0 ? <Empty icon={<Compass className="size-8" />} text={t('no_results')} /> : (
          <div className="no-scrollbar snap-x-mand mt-5 flex gap-4 overflow-x-auto scroll-px-5 px-5 pb-4">{trips.map((x, i) => <Rise key={x.id} i={i} className="shrink-0 snap-center"><TripCard trip={x} counts={counts[x.id]} wide /></Rise>)}</div>
        )}
      </section>

      <VibeDeck />

      <section className="mt-10">
        <SectionHead title={t('feed_title')} />
        <div className="mt-5 space-y-6 px-5">
          {!posts ? <PostSkeleton /> : posts.length === 0 ? <Empty text={t('feed_empty')} action={<Link to="/app/create"><Button>{t('new_post')}</Button></Link>} />
            : posts.map((p) => <Reveal key={p.id} y={28}><PostCard post={p} stats={stats[p.id]} onRemoved={(id) => setPosts((x) => x?.filter((y) => y.id !== id) ?? null)} /></Reveal>)}
        </div>
      </section>
    </div>
    </PullToRefresh>
  )
}
