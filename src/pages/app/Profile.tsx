import { useEffect, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapPin, MoreHorizontal, Settings, Lock, MessageCircle, Flag, Ban, Star, Grid3x3, Ticket, ArrowRight, BarChart3, Share2 } from 'lucide-react'
import { LogoMark } from '../../components/Logo'
import { completion, tasteLabel, vibeMatch, type Taste } from '../../lib/vibe'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { img, todayIST } from '../../lib/format'
import { Button, Sheet, Shimmer, TopBar, useToast, Verified } from '../../components/ui'
import { AvatarRing } from '../../components/profile/AvatarRing'
import { CountUp } from '../../components/profile/CountUp'
import { VibeMatchCard } from '../../components/profile/VibeMatchCard'
import { PhotoTile, GridSkeleton } from '../../components/profile/PhotoTile'
import { TravelledTrips } from '../../components/profile/TravelledTrips'
import type { PassportData } from './PassportBook'
import { TripCard } from '../../components/cards'
import { FallingChips } from '../../components/FallingChips'
import { PeggedPostcards, type Card as Postcard } from '../../components/Postcards'
import { ReportSheet } from '../../components/ReportSheet'
import { openShare } from '../../components/ShareSheet'
import { useGuestGate } from '../../components/AppShell'

type P = {
  id: string; handle: string; name: string; avatar_url: string | null; home_city: string; account_type: string; verified: boolean; is_sample: boolean
  visibility: string; can_see: boolean; bio: string; travel_styles: string[]; prompts: { q: string; a: string }[]; followers: number; following: number; posts: number
  is_following: boolean; follows_me: boolean; blocked: boolean; blocked_me: boolean; host: { brand_name: string; instagram: string; city: string } | null
  stamps: { slug: string; name: string; name_hi: string }[]; trips_done: number; trips_hosted: number; rating: number | null; rating_count: number
}

export default function Profile() {
  const { handle } = useParams(); const { t, lang } = useT(); const { me, refresh } = useAuth(); const nav = useNavigate(); const toast = useToast(); const gate = useGuestGate()
  const [p, setP] = useState<P | null | undefined>(undefined)
  const [posts, setPosts] = useState<Post[]>([]); const [trips, setTrips] = useState<Trip[]>([]); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [taste, setTaste] = useState<Taste | null>(null)
  const [cards, setCards] = useState<Postcard[]>([])
  const [pass, setPass] = useState<PassportData | null>(null)
  const [postsReady, setPostsReady] = useState(false)
  const reduce = useReducedMotion()
  const [tab, setTab] = useState<'posts' | 'trips'>('posts'); const [menu, setMenu] = useState(false); const [rep, setRep] = useState(false)
  const load = async () => {
    const { data } = await sb.rpc('sn_get_profile', { p_handle: handle })
    setP((data as P) ?? null)
    if (!data) return
    const pr = data as P
    // completed trips come from the passport, which keeps its own privacy check
    if (pr.account_type === 'traveller' && pr.can_see) sb.rpc('sn_passport', { p_user: pr.id }).then(({ data: pd }) => setPass((pd as PassportData) ?? null))
    else setPass(null)
    const [ps, ts] = await Promise.all([
      sb.from('sn_posts').select(POST_SELECT).eq('user_id', pr.id).is('removed_at', null).order('created_at', { ascending: false }).limit(60),
      sb.from('sn_trips').select(TRIP_SELECT).eq('host_id', pr.id).in('status', ['published']).gte('end_date', todayIST()).order('start_date'),
    ])
    if (pr.account_type === 'host') sb.from('sn_reviews').select('rating,body,created_at,author:sn_profiles!sn_reviews_user_id_fkey(name,handle),trip:sn_trips!inner(host_id,place:sn_places(name))').eq('trip.host_id', pr.id).order('created_at', { ascending: false }).limit(12)
      .then(({ data: rv }) => setCards(((rv ?? []) as unknown as { rating: number; body: string; created_at: string; author: { name: string; handle: string } | null; trip: { place: { name: string } | null } | null }[]).filter((r) => r.body).map((r, k) => ({ key: String(k), body: r.body, rating: r.rating, name: r.author?.name ?? '', handle: r.author?.handle, where: r.trip?.place?.name ?? '', when: new Date(r.created_at).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { month: 'short', year: 'numeric' }) }))))
    else setCards([])
    sb.from('sn_profiles').select('likes,dislikes,vibe').eq('id', pr.id).maybeSingle().then(({ data: x }) => setTaste(x ? ({ ...(x as object), travel_styles: (pr as { travel_styles?: string[] }).travel_styles ?? [] } as Taste) : null))
    setPosts((ps.data ?? []) as Post[]); setPostsReady(true); const tl = (ts.data ?? []) as Trip[]; setCounts(await seatCounts(tl.map((x) => x.id))); setTrips(tl)
  }
  useEffect(() => { setPostsReady(false); setPass(null); setTab('posts'); load() }, [handle, me?.profile.id]) // eslint-disable-line

  if (p === undefined) return <ProfileSkeleton />
  if (p === null) return <><TopBar /><p className="muted p-8 text-center">This profile is not available.</p></>
  const mine = me?.profile.id === p.id
  const isHost = p.account_type === 'host'
  const tripN = isHost ? p.trips_hosted : p.trips_done
  const done = pass?.trips ?? []
  const openTab = (x: 'posts' | 'trips') => { setTab(x); document.getElementById('pf-tabs')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }) }

  const follow = async () => {
    if (!gate()) return
    const was = p.is_following
    setP({ ...p, is_following: !was, followers: p.followers + (was ? -1 : 1) })
    const r = was ? await sb.from('sn_follows').delete().match({ follower: me!.profile.id, followee: p.id }) : await sb.from('sn_follows').insert({ follower: me!.profile.id, followee: p.id })
    if (r.error) setP(p); else if (!was && p.visibility !== 'everyone') load()
  }
  const message = async (prompt?: string) => {
    if (!gate()) return
    const { data, error } = await sb.rpc('sn_start_thread', { p_other: p.id })
    if (error) { toast(error.message.includes('request_limit') ? t('request_limit') : t('something_wrong')); return }
    nav(`/app/m/${data}${prompt ? `?q=${encodeURIComponent(prompt)}` : ''}`)
  }
  const block = async () => {
    if (!me) return
    if (p.blocked) { await sb.from('sn_blocks').delete().match({ blocker: me.profile.id, blocked: p.id }); toast(t('unblocked_ok')) }
    else {
      if (!confirm(t('block_confirm', { name: p.name }))) return
      await sb.from('sn_blocks').insert({ blocker: me.profile.id, blocked: p.id })
      await sb.from('sn_follows').delete().match({ follower: me.profile.id, followee: p.id })
      await sb.from('sn_follows').delete().match({ follower: p.id, followee: me.profile.id })
      toast(t('blocked_ok'))
    }
    setMenu(false); load(); refresh()
  }

  return (
    <div className="mx-auto max-w-3xl pb-10">
      <TopBar back={!mine} title={<span>@{p.handle}</span>} right={mine
        ? <Link to="/app/settings" className="grid size-10 place-items-center" aria-label={t('settings')}><Settings className="size-5" /></Link>
        : <button onClick={() => (gate() ? setMenu(true) : null)} className="grid size-10 place-items-center" aria-label={t('more')}><MoreHorizontal className="size-5" /></button>} />
      <div className="px-5 pt-5">
        <div className="flex items-center gap-4">
          <AvatarRing url={p.avatar_url} name={p.name || p.handle} size={84} stamps={p.account_type === 'traveller' ? p.stamps?.length ?? 0 : 0} to={`/app/u/${p.handle}/passport`} label={t('pf_stamps_open', { n: p.stamps?.length ?? 0 })} />
          {/* Every count opens what it counts, like Instagram. */}
          <div className="grid flex-1 grid-cols-4 text-center">
            <Stat n={p.posts} l={p.posts === 1 ? t('pf_post_one') : t('posts')} i={0} onClick={() => openTab('posts')} />
            <Stat n={p.followers} l={p.followers === 1 ? t('pf_follower_one') : t('followers')} i={1} to={`/app/u/${p.handle}/follows?tab=followers`} />
            <Stat n={p.following} l={t('following_tab')} i={2} to={`/app/u/${p.handle}/follows?tab=following`} />
            <Stat n={tripN} l={tripN === 1 ? t('pf_trip_one') : t('stat_trips')} i={3} onClick={() => openTab('trips')} />
          </div>
        </div>
        <div className="mt-4">
          <div className="flex flex-wrap items-center gap-1.5"><h1 className="font-display text-[22px] leading-tight">{p.name}</h1>{p.verified && <Verified />}{p.account_type === 'host' && <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold uppercase text-teal-800 dark:bg-night-800 dark:text-teal-500">Host</span>}{!mine && p.follows_me && <span className="rounded-md bg-sand-100 px-1.5 py-0.5 text-[10.5px] font-bold text-ink-700 dark:bg-night-800 dark:text-sand-200">{t('follows_you')}</span>}</div>
          {p.host?.brand_name && p.host.brand_name !== p.name && <div className="text-sm font-medium">{p.host.brand_name}</div>}
          {p.home_city && <Link to={`/app/map?city=${encodeURIComponent(p.home_city)}`} viewTransition className="muted flex w-fit items-center gap-1 text-sm hover:underline"><MapPin className="size-3.5" />{p.home_city}</Link>}
          {p.rating && <div className="mt-1 flex items-center gap-1 text-sm"><Star className="size-4 fill-marigold-500 text-marigold-500" />{t('host_rating', { r: p.rating, n: p.rating_count })}</div>}
          {p.can_see && p.bio && <p className="mt-2 whitespace-pre-line text-[15px]">{p.bio}</p>}
          {p.can_see && (p.travel_styles.length > 0 || (taste?.likes ?? []).length > 0) && <FallingChips className="mt-3" chips={[
            ...p.travel_styles.map((s) => ({ key: 's' + s, label: t('v_' + s), to: `/app/explore?vibe=${s}` })),
            ...(taste?.likes ?? []).slice(0, 6).map((l) => ({ key: 'l' + l, label: tasteLabel(lang, 'l_' + l), hot: !mine && (me?.profile.likes ?? []).includes(l) })),
          ]} />}
        </div>
        <div className="mt-4 flex gap-2">
          {mine ? <Link to="/app/settings/profile" className="flex-1"><Button variant="outline" className="w-full">{t('edit_profile')}</Button></Link> : p.blocked ? <Button variant="outline" className="flex-1" onClick={block}>{t('unblock')}</Button> : !p.blocked_me && <>
            <Button className="flex-1" variant={p.is_following ? 'outline' : 'primary'} onClick={follow}>{p.is_following ? t('following') : t('follow')}</Button>
            <Button variant="outline" className="flex-1" onClick={() => message()}><MessageCircle className="size-4" />{t('message')}</Button>
          </>}
          {!p.blocked && !p.blocked_me && <button type="button" aria-label={t('pf_share')} title={t('pf_share')} onClick={() => openShare(`/app/u/${p.handle}`, t('pf_share_title', { name: p.name || '@' + p.handle }))} className="press grid size-12 shrink-0 place-items-center rounded-xl border border-sand-200 bg-white hover:bg-sand-100 dark:border-white/12 dark:bg-white/[.03] dark:hover:bg-white/[.07]"><Share2 className="size-4" /></button>}
        </div>
        {p.blocked && <p className="muted mt-3 text-sm">{t('blocked_note')}</p>}
        {!p.can_see && <p className="mt-4 flex items-center gap-2 rounded-xl bg-sand-100 px-3.5 py-3 text-sm dark:bg-night-800"><Lock className="size-4" />{t('private_profile')}</p>}

        {p.can_see && p.prompts.length > 0 && <section className="mt-6 space-y-2"><h3 className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-500">{t('prompts')}</h3>
          {p.prompts.map((x, i) => <div key={i} className="card p-5"><div className="muted text-sm">{x.q}</div><div className="mt-1 font-display text-lg leading-snug">{x.a}</div>
            {!mine && !p.blocked && <button onClick={() => message(`${x.q}: ${x.a}`)} className="mt-2 text-sm font-semibold text-teal-800 dark:text-teal-500">{t('prompt_reply')} →</button>}</div>)}
        </section>}

        {p.account_type === 'traveller' && <>
          {mine && me && (() => { const c = completion({ ...me.profile }, !!me.private?.emergency_phone); return c.pct < 100 && (
            <Link to="/app/settings/profile" className="card mt-5 flex items-center gap-3 p-5">
              <div className="relative grid size-12 place-items-center"><svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90"><circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="3" /><circle cx="18" cy="18" r="15.5" fill="none" className="stroke-marigold-500" strokeWidth="3" strokeDasharray={`${c.pct * 0.974} 100`} strokeLinecap="round" /></svg><span className="text-[12px] font-extrabold">{c.pct}%</span></div>
              <div className="min-w-0 flex-1"><div className="font-bold">{t('complete', { n: c.pct })}</div><div className="muted text-[13px]">{t('edit_profile')}</div></div><ArrowRight className="size-4" />
            </Link>) })()}
          {!mine && me && taste && !p.blocked && !p.blocked_me && (() => { const v = vibeMatch(me.profile as Taste, taste); return v != null && (
            <VibeMatchCard pct={v} name={p.name || p.handle} shared={(taste.likes ?? []).filter((x) => (me.profile.likes ?? []).includes(x))}
              styles={(p.travel_styles ?? []).filter((x) => (me.profile.travel_styles ?? []).includes(x))} onMessage={p.can_see ? () => message() : undefined} />) })()}
          <Link to={`/app/u/${p.handle}/passport`} className="group relative mt-5 flex items-center gap-4 overflow-hidden rounded-3xl p-5 text-white" style={{ background: 'radial-gradient(120% 120% at 0% 0%, var(--brand-700), var(--night-950))' }}>
            <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-marigold-400/25" />
            <LogoMark size={44} tone="light" />
            <div className="relative min-w-0 flex-1"><div className="eyebrow text-marigold-400">{t('pp_title')}</div><div className="font-display text-[22px] leading-tight">{t('pp_open')}</div><div className="text-[12px] text-white/60">{p.stamps.length === 1 ? t('pf_stamp_one') : t('pf_stamps_n', { n: p.stamps.length })} · {t('pp_badges')}</div></div>
            <div className="relative flex -space-x-3">{p.stamps.slice(0, 3).map((s, i) => <span key={s.slug} className="grid size-11 place-items-center rounded-full border-2 border-dashed border-marigold-400 bg-night-950/60 text-[8px] font-bold uppercase text-marigold-400" style={{ transform: `rotate(${(i - 1) * 10}deg)` }}>{(lang === 'hi' ? s.name_hi || s.name : s.name).slice(0, 7)}</span>)}</div>
          </Link>
          {mine && <Link to="/app/recap" className="press group relative mt-3 flex items-center gap-4 overflow-hidden rounded-3xl bg-marigold-500 p-5 text-ink-900">
            <span className="pointer-events-none absolute -right-3 -top-6 font-display text-[92px] leading-none text-ink-900/10 transition-transform duration-700 group-hover:-translate-x-2">{new Date().getFullYear()}</span>
            <span className="grid size-11 place-items-center rounded-2xl bg-ink-900 text-marigold-400"><BarChart3 className="size-5" /></span>
            <span className="relative min-w-0 flex-1"><span className="block font-display text-[19px] leading-tight">{t('pp_recap', { year: new Date().getFullYear() })}</span><span className="block text-[12.5px] font-semibold text-ink-900/70">{t('pf_recap_sub')}</span></span>
            <ArrowRight className="relative size-5" />
          </Link>}
        </>}
      </div>

      {cards.length > 0 && <section className="mt-8 px-5"><h2 className="font-semibold">{t('pc_title')}</h2><p className="muted text-sm">{t('pc_sub', { n: cards.length })}</p><PeggedPostcards cards={cards} /></section>}
      {p.can_see && <>
        <LayoutGroup id={'pf-' + p.id}>
          <div id="pf-tabs" role="tablist" className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-10 mt-6 flex scroll-mt-20 border-b hairline bg-sand-50/90 backdrop-blur-xl dark:bg-night-950/85">
            <TabBtn on={tab === 'posts'} onClick={() => setTab('posts')} icon={<Grid3x3 className="size-4" />} label={t('posts')} n={p.posts} />
            <TabBtn on={tab === 'trips'} onClick={() => setTab('trips')} icon={<Ticket className="size-4" />} label={isHost ? t('pf_hosting') : t('pf_travelled')} n={isHost ? trips.length : done.length} />
          </div>
        </LayoutGroup>
        <div className="overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={tab} initial={reduce ? false : { opacity: 0, x: tab === 'trips' ? 40 : -40 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0, x: tab === 'trips' ? -40 : 40 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}>
              {tab === 'posts'
                ? (!postsReady ? <GridSkeleton /> : posts.length === 0 ? <div className="p-8 text-center"><p className="muted">{t('no_posts')}</p>{mine && <Link to="/app/create" className="press mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-marigold-500 px-5 text-sm font-bold text-ink-900">{t('pf_first_post')}<ArrowRight className="size-4" /></Link>}</div> : <div className="grid grid-cols-3 gap-0.5">{posts.map((x, k) => <PhotoTile key={x.id} post={x} i={k} />)}</div>)
                : isHost
                  ? (trips.length === 0 ? <p className="muted p-8 text-center">{t('no_trips_here')}</p> : <div className="grid gap-4 p-5 sm:grid-cols-2">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} />)}</div>)
                  : <TravelledTrips trips={done} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </>}

      <Sheet open={menu} onClose={() => setMenu(false)}>
        <button onClick={() => { setMenu(false); setRep(true) }} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-sand-100 dark:hover:bg-night-800"><Flag className="size-5" />{t('report')}</button>
        <button onClick={block} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-red-600 hover:bg-sand-100 dark:hover:bg-night-800"><Ban className="size-5" />{p.blocked ? t('unblock') : t('block')}</button>
      </Sheet>
      <ReportSheet open={rep} onClose={() => setRep(false)} type="profile" id={p.id} />
    </div>
  )
}

function Stat({ n, l, to, onClick, i = 0 }: { n: number; l: string; to?: string; onClick?: () => void; i?: number }) {
  const inner = <><div className="font-display text-[20px] leading-none"><CountUp value={n} delay={0.1 + i * 0.08} /></div><div className="muted mt-1 text-[11.5px]">{l}</div></>
  const cls = 'press rounded-2xl py-2 hover:bg-sand-100 dark:hover:bg-white/[.05]'
  return to ? <Link to={to} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>
}

/** A tab with a yellow underline that slides between tabs. */
function TabBtn({ on, onClick, icon, label, n }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string; n: number }) {
  const reduce = useReducedMotion()
  return (
    <button role="tab" aria-selected={on} onClick={onClick} className={`relative flex flex-1 items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors ${on ? '' : 'muted'}`}>
      {icon}{label}<span className="rounded-full bg-sand-100 px-1.5 text-[11px] tabular-nums dark:bg-night-800">{n}</span>
      {on && <motion.span layoutId="pf-tab-line" className="absolute inset-x-6 -bottom-px h-[3px] rounded-full bg-marigold-500" transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 38 }} />}
    </button>
  )
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-20">
      <div className="flex items-center gap-4"><Shimmer className="size-[100px] rounded-full" /><div className="grid flex-1 grid-cols-4 gap-3">{[0, 1, 2, 3].map((k) => <div key={k} className="space-y-2"><Shimmer className="mx-auto h-5 w-8" /><Shimmer className="mx-auto h-2.5 w-12" /></div>)}</div></div>
      <Shimmer className="mt-5 h-4 w-40" /><Shimmer className="mt-2 h-3 w-24" /><Shimmer className="mt-4 h-3 w-full" /><Shimmer className="mt-2 h-3 w-2/3" />
      <div className="mt-5 flex gap-2"><Shimmer className="h-11 flex-1 rounded-xl" /><Shimmer className="h-11 flex-1 rounded-xl" /></div>
      <div className="mt-8"><GridSkeleton n={6} /></div>
    </div>
  )
}
