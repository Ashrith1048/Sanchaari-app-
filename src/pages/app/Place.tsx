import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Place as P, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { img, photoCredit, todayIST } from '../../lib/format'
import { TripCard } from '../../components/cards'
import { PostCard, loadPostStats, type PostStats } from '../../components/PostCard'
import { Button, Empty, Spinner } from '../../components/ui'

export default function Place() {
  const { slug } = useParams(); const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState<P | null>(null); const [trips, setTrips] = useState<Trip[] | null>(null); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[]>([]); const [stats, setStats] = useState<Record<string, PostStats>>({})
  useEffect(() => {
    sb.from('sn_places').select('*').eq('slug', slug!).maybeSingle().then(({ data }) => setP(data as P))
    sb.from('sn_trips').select(TRIP_SELECT).eq('place_slug', slug!).eq('status', 'published').gte('start_date', todayIST()).order('start_date').then(async ({ data }) => { const l = (data ?? []) as Trip[]; setTrips(l); setCounts(await seatCounts(l.map((x) => x.id))) })
    sb.from('sn_posts').select(POST_SELECT).eq('place_slug', slug!).is('removed_at', null).order('created_at', { ascending: false }).limit(30).then(async ({ data }) => { const l = (data ?? []) as Post[]; setPosts(l); setStats(await loadPostStats(l.map((x) => x.id), me?.profile.id)) })
  }, [slug, me?.profile.id])
  if (!p) return <Spinner className="py-24" />
  return (
    <div className="mx-auto max-w-3xl pb-10">
      <div className="relative h-72 overflow-hidden bg-gradient-to-br from-teal-800 to-teal-600 sm:rounded-b-3xl">
        {p.photo_url && <img src={img(p.photo_url, 1400)} alt="" className="size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
        <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app/explore'))} className="safe-t absolute left-3 top-3 grid size-10 place-items-center rounded-full bg-black/35 text-white" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <div className="absolute inset-x-4 bottom-4 text-white"><h1 className="font-display text-4xl font-semibold">{lang === 'hi' ? p.name_hi || p.name : p.name}</h1><p className="text-white/85">{p.state}{p.vibes.length ? ' · ' + p.vibes.map((v) => t('v_' + v)).join(', ') : ''}</p></div>
        {p.photo_credit && <a href={p.photo_link ?? undefined} target="_blank" rel="noopener noreferrer" className="absolute right-3 top-4 text-[11px] text-white/80">{photoCredit(p.photo_credit, lang === 'hi')}</a>}
      </div>
      <section className="mt-5"><h2 className="px-4 font-display text-xl font-semibold">{t('upcoming_trips')}</h2>
        {!trips ? <Spinner /> : trips.length === 0 ? <Empty text={t('no_trips_here')} action={me?.profile.account_type === 'traveller' ? <Link to="/app/create?mode=trip"><Button>{t('new_trip')}</Button></Link> : undefined} /> : <div className="no-scrollbar snap-x-mand mt-3 flex gap-3 overflow-x-auto px-4 pb-2">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} wide />)}</div>}
      </section>
      <section className="mt-6"><h2 className="mb-3 px-4 font-display text-xl font-semibold">{t('posts_here')}</h2><div className="sm:px-4">{posts.length === 0 ? <p className="muted px-4">{t('no_posts')}</p> : posts.map((x) => <PostCard key={x.id} post={x} stats={stats[x.id]} onRemoved={(id) => setPosts((l) => l.filter((y) => y.id !== id))} />)}</div></section>
    </div>
  )
}

export function PostView() {
  const { id } = useParams(); const { t } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState<Post | null | undefined>(undefined); const [s, setS] = useState<Record<string, PostStats>>({})
  useEffect(() => { sb.from('sn_posts').select(POST_SELECT).eq('id', id!).maybeSingle().then(async ({ data }) => { setP(data as Post); if (data) setS(await loadPostStats([data.id], me?.profile.id)) }) }, [id, me?.profile.id])
  return <div className="mx-auto max-w-xl"><div className="safe-t sticky top-0 z-30 flex h-14 items-center border-b hairline bg-sand-50/90 px-2 backdrop-blur dark:bg-night-950/90"><button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center" aria-label={t('back')}><ArrowLeft className="size-5" /></button><span className="font-semibold">{t('posts')}</span></div>
    {p === undefined ? <Spinner /> : p === null ? <p className="muted p-8 text-center">This post is not available.</p> : <div className="sm:p-4"><PostCard post={p} stats={s[p.id]} onRemoved={() => nav('/app')} /></div>}</div>
}
