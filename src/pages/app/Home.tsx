import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, MessageCircle, Clock, Compass } from 'lucide-react'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, fmtDateTime, todayIST, weekends } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { StoryBar } from '../../components/Stories'
import { TripCard } from '../../components/cards'
import { PostCard, loadPostStats, type PostStats } from '../../components/PostCard'
import { Button, Empty, Spinner } from '../../components/ui'
import { LangSwitch } from '../../components/LangSwitch'

type Drop = { drop_at: string; trips: number; places: string[] }

export function GuestBanner() {
  const { t } = useT(); const { me } = useAuth()
  if (me) return null
  return (
    <div className="mx-4 mt-3 flex items-center gap-3 rounded-2xl bg-teal-800 p-4 text-white dark:bg-teal-900">
      <div className="flex-1"><p className="font-semibold">{t('guest_banner')}</p><p className="text-sm text-white/80">{t('guest_join')}</p></div>
      <Link to="/app/login" className="rounded-xl bg-marigold-500 px-4 py-2.5 text-sm font-bold text-ink-900">{t('land_cta')}</Link>
    </div>
  )
}

export default function Home() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null)
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [stats, setStats] = useState<Record<string, PostStats>>({})
  const [drop, setDrop] = useState<Drop | null>(null)
  const city = me?.profile.home_city || ''

  useEffect(() => {
    const sat = weekends(1)[0]
    const today = todayIST()
    // trips starting between today and the end of next weekend, own city first
    sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', today).lte('start_date', addDays(sat, 8)).order('start_date').limit(20)
      .then(async ({ data }) => {
        const list = ((data ?? []) as Trip[]).sort((a, b) => Number(b.start_city === city) - Number(a.start_city === city))
        setTrips(list); setCounts(await seatCounts(list.map((x) => x.id)))
      })
    sb.rpc('sn_upcoming_drops').then(({ data }) => setDrop(((data ?? []) as Drop[])[0] ?? null))
  }, [city])

  useEffect(() => {
    (async () => {
      const { data } = await sb.from('sn_posts').select(POST_SELECT).is('removed_at', null).order('created_at', { ascending: false }).limit(30)
      let list = (data ?? []) as Post[]
      if (me) {
        const { data: f } = await sb.from('sn_follows').select('followee').eq('follower', me.profile.id)
        const fset = new Set((f ?? []).map((x) => x.followee))
        // people you follow first within the last 3 days, then everyone else by time
        const recent = (p: Post) => Date.now() - new Date(p.created_at).getTime() < 3 * 86400000
        list = [...list.filter((p) => (fset.has(p.user_id) || p.user_id === me.profile.id) && recent(p)), ...list.filter((p) => !((fset.has(p.user_id) || p.user_id === me.profile.id) && recent(p)))]
      }
      setPosts(list); setStats(await loadPostStats(list.map((p) => p.id), me?.profile.id))
    })()
  }, [me?.profile.id])

  return (
    <div className="mx-auto max-w-2xl">
      <header className="safe-t sticky top-0 z-30 flex h-14 items-center justify-between border-b hairline bg-sand-50/90 px-4 backdrop-blur dark:bg-night-950/90 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          {!me && <LangSwitch />}
          {me && <>
            <Link to="/app/alerts" className="relative grid size-10 place-items-center" aria-label={t('nav_alerts')}><Bell className="size-6" />{me.unread > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-marigold-500" />}</Link>
            <Link to="/app/messages" className="relative grid size-10 place-items-center" aria-label={t('nav_messages')}><MessageCircle className="size-6" />{me.dm_unread > 0 && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-marigold-500" />}</Link>
          </>}
        </div>
      </header>
      <GuestBanner />
      <StoryBar />

      {drop && (
        <div className="mx-4 mb-4 overflow-hidden rounded-2xl bg-gradient-to-br from-teal-900 to-teal-700 p-4 text-white">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-marigold-400"><Clock className="size-4" />{t('drop_title')}</div>
          <p className="mt-1 font-display text-xl">{t('drop_sub', { n: drop.trips, trips: drop.trips === 1 ? 'trip' : 'trips', when: fmtDateTime(drop.drop_at, lang) })}</p>
          <p className="mt-0.5 text-sm text-white/80">{t('drop_places', { places: drop.places.join(', ') })} · {t('early_access')}</p>
        </div>
      )}

      <section className="mb-2">
        <div className="flex items-baseline justify-between px-4"><h2 className="font-display text-xl font-semibold">{t('this_weekend')}</h2><Link to="/app/explore" className="text-sm font-semibold text-teal-800 dark:text-teal-500">{t('see_all')}</Link></div>
        {!trips ? <Spinner /> : trips.length === 0 ? <Empty icon={<Compass className="size-8" />} text={t('no_results')} /> : (
          <div className="no-scrollbar snap-x-mand mt-3 flex gap-3 overflow-x-auto px-4 pb-3">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} wide />)}</div>
        )}
      </section>

      <section className="sm:px-4">
        {!posts ? <Spinner /> : posts.length === 0 ? <Empty text={t('feed_empty')} action={<Link to="/app/create"><Button>{t('new_post')}</Button></Link>} />
          : posts.map((p) => <PostCard key={p.id} post={p} stats={stats[p.id]} onRemoved={(id) => setPosts((x) => x?.filter((y) => y.id !== id) ?? null)} />)}
      </section>
    </div>
  )
}
