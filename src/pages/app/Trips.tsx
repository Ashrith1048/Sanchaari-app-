import { TripTracker } from '../../components/TripTracker'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Stamp, Check, X, Clock } from 'lucide-react'
import { sb, TRIP_SELECT, PROFILE_COLS, type Booking, type Trip, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtRange, img, inr, left, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Seg, Spinner, TopBar, useToast } from '../../components/ui'

type BT = Booking & { trip: Trip }
type Req = Booking & { user: Profile }

export default function Trips() {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState<'upcoming' | 'requested' | 'past' | 'listed'>((sp.get('tab') as 'upcoming') ?? 'upcoming')
  const [rows, setRows] = useState<BT[] | null>(null)
  const [mine, setMine] = useState<Trip[]>([]); const [reqs, setReqs] = useState<Record<string, Req[]>>({})
  const load = async () => {
    if (!me) return
    await sb.rpc('sn_expire_holds')
    const { data } = await sb.from('sn_bookings').select(`*, trip:sn_trips(${TRIP_SELECT})`).eq('user_id', me.profile.id).order('created_at', { ascending: false })
    setRows((data ?? []) as BT[])
    const { data: tl } = await sb.from('sn_trips').select(TRIP_SELECT).eq('host_id', me.profile.id).order('start_date', { ascending: false })
    setMine((tl ?? []) as Trip[])
    if (tl?.length) {
      const { data: rq } = await sb.from('sn_bookings').select(`*, user:sn_profiles!sn_bookings_user_id_fkey(${PROFILE_COLS})`).in('trip_id', tl.map((x) => x.id)).order('created_at')
      const g: Record<string, Req[]> = {}
      for (const r of (rq ?? []) as Req[]) (g[r.trip_id] ??= []).push(r)
      setReqs(g)
    }
  }
  useEffect(() => { load() }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => { setSp((p) => { p.set('tab', tab); return p }, { replace: true }) }, [tab]) // eslint-disable-line
  if (!me) return <><TopBar title={t('my_trips')} back={false} /><Empty text={t('guest_join')} action={<Link to="/app/login" className="font-semibold text-teal-800 dark:text-marigold-400">{t('land_cta')}</Link>} /></>
  const today = todayIST()
  const list = (rows ?? []).filter((b) => {
    if (tab === 'upcoming') return b.status === 'confirmed' && b.trip.end_date >= today || b.status === 'approved'
    if (tab === 'requested') return ['requested', 'declined', 'expired', 'cancelled', 'refunded'].includes(b.status) && b.trip.end_date >= today
    if (tab === 'past') return b.trip.end_date < today && b.status === 'confirmed'
    return false
  })
  const decide = async (id: string, ok: boolean) => {
    const { error } = await sb.rpc('sn_decide_request', { p_booking: id, p_approve: ok })
    if (error) toast(error.message.includes('full') ? t('full') : t('something_wrong')); else load()
  }
  const stamps = (rows ?? []).filter((b) => b.trip.end_date < today && b.status === 'confirmed')
  return (
    <div className="mx-auto max-w-2xl pb-8">
      <TopBar title={t('my_trips')} back={false} />
      <div className="no-scrollbar overflow-x-auto p-3"><Seg value={tab} onChange={setTab} options={[{ v: 'upcoming', l: t('upcoming') }, { v: 'requested', l: t('requested') }, { v: 'past', l: t('past') }, { v: 'listed', l: t('listed') }]} /></div>
      {!rows ? <Spinner /> : tab === 'listed' ? (
        mine.length === 0 ? <Empty text={t('no_my_trips')} action={<Link to="/app/create?mode=trip"><Button>{t('new_trip')}</Button></Link>} /> :
        <div className="space-y-4 p-5">{mine.map((tr) => (
          <div key={tr.id} className="card p-5">
            <Link to={`/app/trip/${tr.id}`} className="font-semibold">{tr.title}</Link>
            <div className="muted text-sm">{fmtRange(tr.start_date, tr.end_date, lang)} · {tr.status}</div>
            <ul className="mt-3 divide-y hairline">{(reqs[tr.id] ?? []).map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <Avatar url={r.user?.avatar_url} name={r.user?.name ?? '?'} size={36} />
                <div className="min-w-0 flex-1"><Link to={`/app/u/${r.user?.handle}`} className="font-medium">{r.user?.name}</Link>{r.note && <p className="muted truncate text-sm">“{r.note}”</p>}</div>
                {r.status === 'requested' ? <div className="flex gap-1.5"><Button size="sm" onClick={() => decide(r.id, true)} aria-label={t('accept')}><Check className="size-4" /></Button><Button size="sm" variant="outline" onClick={() => decide(r.id, false)} aria-label={t('decline')}><X className="size-4" /></Button></div> : <span className="muted text-xs">{t('status_' + r.status)}</span>}
              </li>
            ))}</ul>
            <Link to={`/app/room/${tr.id}`} className="mt-3 inline-block text-sm font-semibold text-teal-800 dark:text-teal-500">{t('open_room')} →</Link>
          </div>
        ))}</div>
      ) : (<>
        {tab === 'upcoming' && (() => { const nx = list.filter((b) => b.status === 'confirmed').sort((a, b) => a.trip.start_date.localeCompare(b.trip.start_date))[0]; return nx ? <TripTracker trip={nx.trip} className="mx-5 mb-4" /> : null })()}
        {tab === 'past' && <div className="mx-5 mb-3 rounded-2xl border-2 border-dashed border-marigold-500 p-5"><div className="flex items-center gap-2 font-semibold"><Stamp className="size-5 text-marigold-600" />{t('passport')}</div><p className="muted text-sm">{t('passport_sub')}</p>
          <div className="mt-3 flex flex-wrap gap-2">{stamps.length === 0 ? <span className="muted text-sm">{t('no_stamps')}</span> : stamps.map((b) => <span key={b.id} className="grid size-16 -rotate-6 place-items-center rounded-full border-2 border-marigold-600 text-center text-[10px] font-bold uppercase text-marigold-600">{b.trip.place?.name}</span>)}</div></div>}
        {list.length === 0 ? <Empty text={t('no_my_trips')} action={<Link to="/app/explore"><Button>{t('nav_explore')}</Button></Link>} /> : <ul className="space-y-4 px-5">{list.map((b) => (
          <li key={b.id}><Link to={b.status === 'confirmed' && b.trip.end_date >= today ? `/app/room/${b.trip.id}` : `/app/trip/${b.trip.id}`} className="card flex gap-3 overflow-hidden p-3">
            <img src={img(b.trip.cover_url || b.trip.place?.photo_url, 300)} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{b.trip.title}</div><div className="muted text-sm">{fmtRange(b.trip.start_date, b.trip.end_date, lang)}</div>
              <div className={`mt-1 inline-flex items-center gap-1 text-sm font-medium ${b.status === 'confirmed' ? 'text-teal-800 dark:text-teal-500' : b.status === 'approved' ? 'text-marigold-600' : 'muted'}`}>{b.status === 'approved' && <Clock className="size-3.5" />}{t('status_' + b.status)}{b.status === 'approved' && b.pay_by && ` · ${left(b.pay_by, lang)} · ${inr(b.total)}`}</div></div>
          </Link></li>
        ))}</ul>}
      </>)}
    </div>
  )
}

export function Saved() {
  const { t } = useT(); const { me } = useAuth()
  const [list, setList] = useState<{ post_id: string; post: { id: string; media: { url: string; type: string }[] } }[] | null>(null)
  useEffect(() => { if (me) sb.from('sn_saves').select('post_id, post:sn_posts(id,media)').eq('user_id', me.profile.id).order('created_at', { ascending: false }).then(({ data }) => setList((data ?? []) as unknown as typeof list)) }, [me?.profile.id]) // eslint-disable-line
  return <div className="mx-auto max-w-2xl"><TopBar title={t('nav_saved')} />{!list ? <Spinner /> : list.length === 0 ? <Empty text={t('no_posts')} /> : <div className="grid grid-cols-3 gap-0.5">{list.filter((x) => x.post).map((x) => <Link key={x.post_id} to={`/app/p/${x.post_id}`} className="aspect-square bg-sand-100"><img src={img(x.post.media[0]?.url, 400)} alt="" className="size-full object-cover" /></Link>)}</div>}</div>
}
