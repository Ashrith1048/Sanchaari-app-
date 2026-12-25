import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, MessageCircle, Compass, ArrowRight, ArrowUp, Loader2, Map as MapIcon } from 'lucide-react'
import { PullToRefresh, useRefreshSignal } from '../../components/PullToRefresh'
import { Reveal, Rise, motion } from '../../components/fx'
import { AnimatePresence } from 'motion/react'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, todayIST, weekends } from '../../lib/format'
import { buzz } from '../../lib/sfx'
import { Logo } from '../../components/Logo'
import { StoryBar } from '../../components/Stories'
import { TripCard } from '../../components/cards'
import { PostCard, loadPostStats, type PostStats } from '../../components/PostCard'
import { Empty, SectionHead, CardSkeletonRow, PostSkeleton } from '../../components/ui'
import { LangSwitch } from '../../components/LangSwitch'
import { VibeDeck } from '../../components/VibeDeck'
import { TripTracker } from '../../components/TripTracker'
import { DropCard, type NextDrop } from '../../components/home/DropCard'
import { FeedEmpty } from '../../components/home/FeedEmpty'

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

const PAGE = 12
type Tab = 'all' | 'following'

export default function Home() {
  const { t } = useT(); const { me } = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [stats, setStats] = useState<Record<string, PostStats>>({})
  const [drop, setDrop] = useState<NextDrop>(null)
  const [tick, setTick] = useState(0)
  const [next, setNext] = useState<Trip | null>(null)
  const [tab, setTab] = useState<Tab>('all')
  const [more, setMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const follows = useRef<Set<string>>(new Set())
  const city = me?.profile.home_city || ''
  const uid = me?.profile.id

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

  /** One page of posts. "Following" asks the server for only the people you follow. */
  const fetchPage = useCallback(async (before?: string) => {
    let q = sb.from('sn_posts').select(POST_SELECT).is('removed_at', null).order('created_at', { ascending: false })
    if (tab === 'following') {
      const ids = [...follows.current, ...(uid ? [uid] : [])]
      if (!ids.length) return [] as Post[]
      q = q.in('user_id', ids)
    }
    if (before) q = q.lt('created_at', before)
    const { data } = await q.limit(before ? PAGE : 30)
    return (data ?? []) as Post[]
  }, [tab, uid])

  const loadPosts = useCallback(async () => {
    if (uid) {
      const { data: f } = await sb.from('sn_follows').select('followee').eq('follower', uid)
      follows.current = new Set((f ?? []).map((x) => x.followee as string))
    } else follows.current = new Set()
    let list = await fetchPage()
    if (uid && tab === 'all') {
      // people you follow first within the last 3 days, then everyone else by time
      const mine = (p: Post) => (follows.current.has(p.user_id) || p.user_id === uid) && Date.now() - new Date(p.created_at).getTime() < 3 * 86400000
      list = [...list.filter(mine), ...list.filter((p) => !mine(p))]
    }
    setStats(await loadPostStats(list.map((p) => p.id), uid)); setPosts(list); setMore(list.length >= 30)
  }, [uid, tab, fetchPage])

  const loadMore = useCallback(async () => {
    if (!posts?.length || !more || loadingMore) return
    setLoadingMore(true)
    const oldest = posts.reduce((a, p) => (p.created_at < a ? p.created_at : a), posts[0].created_at)
    const page = await fetchPage(oldest)
    const have = new Set(posts.map((p) => p.id))
    const fresh = page.filter((p) => !have.has(p.id))
    const st = await loadPostStats(fresh.map((p) => p.id), uid)
    setStats((x) => ({ ...x, ...st })); setPosts((x) => [...(x ?? []), ...fresh]); setMore(page.length >= PAGE); setLoadingMore(false)
  }, [posts, more, loadingMore, fetchPage, uid])

  // load the next page a little before the end of the feed comes into view
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current; if (!el) return
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) loadMore() }, { rootMargin: '800px 0px' })
    io.observe(el); return () => io.disconnect()
  }, [loadMore])

  useEffect(() => { loadTrips() }, [loadTrips])
  // your next confirmed trip, shown as a live tracking card
  useEffect(() => {
    if (!uid) { setNext(null); return }
    sb.from('sn_bookings').select(`trip:sn_trips(${TRIP_SELECT})`).eq('user_id', uid).eq('status', 'confirmed').then(({ data }) => {
      const list = ((data ?? []) as unknown as { trip: Trip }[]).map((x) => x.trip).filter((x) => x && x.end_date >= todayIST()).sort((a, b) => a.start_date.localeCompare(b.start_date))
      setNext(list[0] ?? null)
    })
  }, [uid, tick])
  useEffect(() => { loadPosts() }, [loadPosts])
  const refreshAll = useCallback(() => { setTick((n) => n + 1); return Promise.all([loadTrips(), loadPosts()]) }, [loadTrips, loadPosts])
  useRefreshSignal(() => { refreshAll() })
  // every minute, quietly check for newer posts and offer a pill to bring them in
  const [fresh, setFresh] = useState(0)
  useEffect(() => {
    if (!posts?.length) { setFresh(0); return }
    const newest = posts.reduce((a, p) => (p.created_at > a ? p.created_at : a), posts[0].created_at)
    setFresh(0)
    const check = async () => {
      if (document.hidden) return
      const { count } = await sb.from('sn_posts').select('id', { count: 'exact', head: true }).is('removed_at', null).gt('created_at', newest)
      setFresh(count ?? 0)
    }
    const i = setInterval(check, 60000)
    return () => clearInterval(i)
  }, [posts])
  const bringNew = () => { buzz(6); setFresh(0); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); refreshAll() }
  const pickTab = (v: Tab) => { if (v === tab) return; buzz(5); setPosts(null); setTab(v) }

  return (
    <PullToRefresh onRefresh={refreshAll}>
    <div className="mx-auto max-w-2xl pb-6">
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
      <AnimatePresence>{fresh > 0 && (
        <motion.button key="fresh" onClick={bringNew} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }}
          className="safe-t fixed inset-x-0 top-20 z-40 mx-auto flex w-max items-center gap-1.5 rounded-full bg-marigold-500 px-4 py-2 text-[13px] font-extrabold text-ink-900 shadow-[0_10px_30px_-10px_rgba(0,0,0,.6)]">
          <ArrowUp className="size-4" />{t('hm_new_posts')}
        </motion.button>)}
      </AnimatePresence>
      <GuestBanner />
      <StoryBar key={`s${tick}`} />
      {next && <Reveal className="mx-5 mt-4"><TripTracker trip={next} /></Reveal>}
      {drop && <DropCard drop={drop} />}

      <section className="mt-10">
        <SectionHead title={t('this_weekend')} sub={city ? t('hm_weekend_sub') : undefined} action={<Link to="/app/explore" className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{t('see_all')}<ArrowRight className="size-3.5" /></Link>} />
        {!trips ? <CardSkeletonRow /> : trips.length === 0
          ? <Empty icon={<Compass className="size-8" />} text={t('hm_weekend_empty')} action={<Link to="/app/explore" className="press inline-flex h-10 items-center gap-1.5 rounded-full border hairline px-4 text-sm font-bold">{t('hm_weekend_cta')}<ArrowRight className="size-3.5" /></Link>} />
          : <div className="no-scrollbar snap-x-mand mt-5 flex gap-4 overflow-x-auto scroll-px-5 px-5 pb-4">{trips.map((x, i) => <Rise key={x.id} i={i} className="shrink-0 snap-center"><TripCard trip={x} counts={counts[x.id]} wide /></Rise>)}</div>}
      </section>

      <VibeDeck key={`v${tick}`} />

      <section className="mt-10">
        <SectionHead title={t('feed_title')} sub={t('hm_feed_sub')} />
        {me && <FeedTabs tab={tab} onPick={pickTab} />}
        <div className="mt-5 space-y-6 px-5">
          {!posts ? <PostSkeleton /> : posts.length === 0 ? <FeedEmpty following={tab === 'following'} />
            : posts.map((p) => <Reveal key={p.id} y={28}><PostCard post={p} stats={stats[p.id]} onRemoved={(id) => setPosts((x) => x?.filter((y) => y.id !== id) ?? null)} /></Reveal>)}
          {posts && posts.length > 0 && (more
            ? <div ref={sentinel} className="flex items-center justify-center gap-2 py-6 text-sm" aria-live="polite">{loadingMore && <><Loader2 className="size-4 animate-spin text-marigold-500" /><span className="muted">{t('hm_loading_more')}</span></>}</div>
            : <FeedEnd />)}
        </div>
      </section>
    </div>
    </PullToRefresh>
  )
}

/** Everyone or only the people you follow. The yellow pill slides between the two. */
function FeedTabs({ tab, onPick }: { tab: Tab; onPick: (v: Tab) => void }) {
  const { t } = useT()
  return (
    <div className="mt-4 px-5" role="tablist">
      <div className="inline-flex rounded-full border hairline bg-white/60 p-1 dark:bg-white/[.04]">
        {(['all', 'following'] as const).map((v) => (
          <button key={v} role="tab" aria-selected={tab === v} onClick={() => onPick(v)} className={`relative h-9 rounded-full px-4 text-[13px] font-bold transition-colors ${tab === v ? 'text-ink-900' : 'muted'}`}>
            {tab === v && <motion.span layoutId="feed-tab" className="absolute inset-0 rounded-full bg-marigold-500" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative">{t(v === 'all' ? 'hm_feed_all' : 'hm_feed_following')}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function FeedEnd() {
  const { t } = useT()
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <div className="flex items-center gap-1.5" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="h-[3px] w-5 rounded-full bg-marigold-500/70" />)}</div>
      <p className="muted max-w-xs text-[14px]">{t('hm_end')}</p>
      <Link to="/app/explore" className="press inline-flex h-10 items-center gap-1.5 rounded-full border hairline px-4 text-sm font-bold">{t('hm_end_cta')}<ArrowRight className="size-3.5" /></Link>
    </div>
  )
}
