import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, MessageCircle, Clock, Compass, ArrowRight } from 'lucide-react'
import { Reveal, useCountdown } from '../../components/fx'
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
    <div className="relative mx-4 mt-3 flex items-center gap-3 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-teal-800 to-teal-950 p-4 text-white">
      <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-marigold-500/25 blur-2xl" />
      <div className="relative flex-1"><p className="font-bold tracking-tight">{t('guest_banner')}</p><p className="text-[13px] text-white/70">{t('guest_join')}</p></div>
      <Link to="/app/login?signup=1" className="plunk relative shrink-0 rounded-xl bg-marigold-500 px-4 py-2.5 text-sm font-extrabold text-ink-900">{t('land_cta')}</Link>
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
  const cd = useCountdown(drop?.drop_at)
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()))
  const greet = lang === 'hi'
    ? (hour < 12 ? 'सुप्रभात' : hour < 17 ? 'नमस्ते' : 'शुभ संध्या')
    : (hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')
  const first = (me?.profile.name || '').split(' ')[0]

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
      <header className="safe-t sticky top-0 z-30 flex h-14 items-center justify-between bg-sand-50/80 px-4 backdrop-blur-xl dark:bg-night-950/75 lg:hidden">
        <Logo />
        <div className="flex items-center gap-1.5">
          {!me && <LangSwitch />}
          {me && <>
            <Link to="/app/alerts" className="relative grid size-10 place-items-center rounded-full border hairline bg-white/60 transition active:scale-90 dark:bg-white/[.04]" aria-label={t('nav_alerts')}><Bell className="size-[19px]" />{me.unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-marigold-500 ring-2 ring-sand-50 dark:ring-night-950" />}</Link>
            <Link to="/app/messages" className="relative grid size-10 place-items-center rounded-full border hairline bg-white/60 transition active:scale-90 dark:bg-white/[.04]" aria-label={t('nav_messages')}><MessageCircle className="size-[19px]" />{me.dm_unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-marigold-500 ring-2 ring-sand-50 dark:ring-night-950" />}</Link>
          </>}
        </div>
      </header>
      {me && (
        <Reveal className="px-4 pb-1 pt-3" y={12}>
          <div className="eyebrow muted">{new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' }).format(new Date())}</div>
          <h1 className="mt-1 font-display text-[40px] leading-[1.02]">{greet}{first ? <>, <span className="italic text-teal-700 dark:text-marigold-400">{first}</span></> : ''}</h1>
        </Reveal>
      )}
      <GuestBanner />
      <StoryBar />

      {drop && (
        <Reveal className="relative mx-4 mb-6 overflow-hidden rounded-[28px] border border-white/10 bg-[radial-gradient(120%_120%_at_0%_0%,#0d7680_0%,#073d42_45%,#04272a_100%)] p-5 text-white shadow-[0_30px_60px_-30px_rgba(4,39,42,.9)]">
          <div className="glow pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-marigold-500/30 blur-3xl" />
          <div className="relative">
            <div className="eyebrow flex items-center gap-2 text-marigold-400"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>{t('drop_title')}</div>
            <p className="mt-2 font-display text-[28px] leading-[1.05]">{t('drop_sub', { n: drop.trips, trips: drop.trips === 1 ? 'trip' : 'trips', when: fmtDateTime(drop.drop_at, lang) })}</p>
            {cd && !cd.done && <div className="mt-4 grid grid-cols-4 gap-2">
              {([['d', cd.d], ['h', cd.h], ['m', cd.m], ['s', cd.s]] as const).map(([k, v]) => (
                <div key={k} className="rounded-2xl border border-white/10 bg-black/20 py-2 text-center backdrop-blur">
                  <div className="font-mono text-[26px] font-semibold leading-none tabular-nums">{String(v).padStart(2, '0')}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/50">{k}</div>
                </div>))}
            </div>}
            <p className="mt-3 text-[13px] text-white/70"><Clock className="mr-1 inline size-3.5" />{t('drop_places', { places: drop.places.join(', ') })} · {t('early_access')}</p>
          </div>
        </Reveal>
      )}

      <section className="mb-2">
        <div className="flex items-end justify-between px-4"><h2 className="font-display text-[30px] leading-none">{t('this_weekend')}</h2><Link to="/app/explore" className="inline-flex items-center gap-1 text-[13px] font-bold text-teal-800 dark:text-marigold-400">{t('see_all')}<ArrowRight className="size-3.5" /></Link></div>
        {!trips ? <Spinner /> : trips.length === 0 ? <Empty icon={<Compass className="size-8" />} text={t('no_results')} /> : (
          <div className="no-scrollbar snap-x-mand mt-4 flex gap-3.5 overflow-x-auto scroll-px-4 px-4 pb-6">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} wide />)}</div>
        )}
      </section>

      <section className="sm:px-4">
        {!posts ? <Spinner /> : posts.length === 0 ? <Empty text={t('feed_empty')} action={<Link to="/app/create"><Button>{t('new_post')}</Button></Link>} />
          : posts.map((p) => <PostCard key={p.id} post={p} stats={stats[p.id]} onRemoved={(id) => setPosts((x) => x?.filter((y) => y.id !== id) ?? null)} />)}
      </section>
    </div>
  )
}
