import { TripTracker } from '../../components/TripTracker'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Stamp, Check, X, Clock, Compass, Send, Luggage, PlusCircle, Bookmark, ChevronRight, Wallet } from 'lucide-react'
import { sb, TRIP_SELECT, PROFILE_COLS, type Booking, type Trip, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtRange, img, inr, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Spinner, TopBar, useToast } from '../../components/ui'
import { TripTabs } from '../../components/trips/TripTabs'
import { useHoldText } from '../../components/trips/HoldTimer'

type BT = Booking & { trip: Trip }
type Req = Booking & { user: Profile }
type Tab = 'upcoming' | 'requested' | 'past' | 'listed'
const TABS: Tab[] = ['upcoming', 'requested', 'past', 'listed']

/** A booking the host said yes to: pay before the hold ends. */
function PayDue({ b }: { b: BT }) {
  const { t } = useT(); const c = useHoldText(b.pay_by)
  if (!c || c.done) return null
  return (
    <Link to={`/app/checkout/${b.id}`} className={`relative flex items-center gap-3 overflow-hidden rounded-[22px] border-2 p-4 transition active:scale-[.98] ${c.low ? 'border-red-500/60 bg-red-50 dark:bg-red-950/30' : 'border-marigold-500 bg-marigold-100/70 dark:bg-marigold-500/10'}`}>
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><Wallet className="size-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="font-semibold leading-snug">{t('mt_pay_title')}</div>
        <div className="truncate text-[13px]">{b.trip.title}</div>
        <div className={`mt-0.5 font-mono text-[12.5px] font-bold tabular-nums ${c.low ? 'text-red-600 dark:text-red-400' : 'text-marigold-700 dark:text-marigold-400'}`}><Clock className="mb-0.5 mr-1 inline size-3.5" />{c.text} · {inr(b.total)}</div>
      </div>
      <ChevronRight className="size-5 shrink-0" />
    </Link>
  )
}

export default function Trips() {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast(); const reduce = useReducedMotion()
  const [sp, setSp] = useSearchParams()
  const initial = sp.get('tab') as Tab
  const [tab, setTabState] = useState<Tab>(TABS.includes(initial) ? initial : 'upcoming')
  const dir = useRef(1)
  const setTab = (v: Tab) => { dir.current = TABS.indexOf(v) >= TABS.indexOf(tab) ? 1 : -1; setTabState(v) }
  const [rows, setRows] = useState<BT[] | null>(null)
  const [mine, setMine] = useState<Trip[]>([]); const [reqs, setReqs] = useState<Record<string, Req[]>>({})
  const [deciding, setDeciding] = useState<string | null>(null)
  const load = async () => {
    if (!me) return
    await sb.rpc('sn_expire_holds')
    const { data } = await sb.from('sn_bookings').select(`*, trip:sn_trips(${TRIP_SELECT})`).eq('user_id', me.profile.id).order('created_at', { ascending: false })
    setRows(((data ?? []) as BT[]).filter((b) => b.trip))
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
  if (!me) return <><TopBar title={t('my_trips')} back={false} /><Empty icon={<Luggage className="size-10" />} text={t('guest_join')} action={<Link to="/app/login"><Button>{t('land_cta')}</Button></Link>} /></>
  const today = todayIST()
  const all = rows ?? []
  const inTab = (b: BT, k: Tab) => {
    if (k === 'upcoming') return (b.status === 'confirmed' || b.status === 'approved') && b.trip.end_date >= today
    if (k === 'requested') return ['requested', 'declined', 'expired', 'cancelled', 'refunded'].includes(b.status) && b.trip.end_date >= today
    if (k === 'past') return b.trip.end_date < today && b.status === 'confirmed'
    return false
  }
  const list = all.filter((b) => inTab(b, tab))
  const pending = Object.values(reqs).flat().filter((r) => r.status === 'requested').length
  const decide = async (id: string, ok: boolean) => {
    setDeciding(id)
    const { error } = await sb.rpc('sn_decide_request', { p_booking: id, p_approve: ok })
    setDeciding(null)
    if (error) toast(error.message.includes('full') ? t('full') : t('something_wrong')); else load()
  }
  const stamps = all.filter((b) => inTab(b, 'past'))
  const due = list.filter((b) => b.status === 'approved' && b.pay_by)
  const empty = (k: Tab) => {
    const icon = { upcoming: <Compass className="size-10" />, requested: <Send className="size-10" />, past: <Stamp className="size-10" />, listed: <PlusCircle className="size-10" /> }[k]
    const action = k === 'listed' ? <Link to="/app/create?mode=trip"><Button>{t('new_trip')}</Button></Link> : <Link to="/app/explore"><Button variant={k === 'upcoming' ? 'accent' : 'primary'}>{t('mt_find')}</Button></Link>
    return <Empty icon={<motion.div initial={{ scale: reduce ? 1 : 0.6, rotate: reduce ? 0 : -12 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>{icon}</motion.div>} text={t(`mt_empty_${k}`)} action={action} />
  }
  const statusTone = (s: string) => s === 'confirmed' ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-400' : s === 'approved' ? 'bg-marigold-100 text-marigold-700 dark:bg-marigold-500/15 dark:text-marigold-400' : s === 'requested' ? 'bg-sand-100 text-ink-700 dark:bg-white/[.08] dark:text-sand-100' : 'bg-black/5 text-ink-500 dark:bg-white/[.05] dark:text-sand-100/60'

  const body = !rows ? <Spinner /> : tab === 'listed' ? (
    mine.length === 0 ? empty('listed') :
    <div className="space-y-4 p-5">{mine.map((tr, i) => {
      const rq = reqs[tr.id] ?? []; const waiting = rq.filter((r) => r.status === 'requested').length
      return (
        <motion.div key={tr.id} initial={{ opacity: 0, y: reduce ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.05 }} className="card overflow-hidden">
          <Link to={`/app/trip/${tr.id}`} className="flex gap-3 p-4">
            {(tr.cover_url || tr.place?.photo_url) && <img src={img(tr.cover_url || tr.place?.photo_url, 240)} alt="" className="size-16 shrink-0 rounded-xl object-cover" />}
            <div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{tr.title}</div><div className="muted text-sm">{fmtRange(tr.start_date, tr.end_date, lang)}</div>
              <div className="mt-1 flex flex-wrap gap-1.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${tr.status === 'published' ? statusTone('confirmed') : statusTone(tr.status)}`}>{t(`mt_status_${tr.status}`)}</span>
                {waiting > 0 && <span className="rounded-full bg-marigold-500 px-2 py-0.5 text-[11px] font-extrabold text-ink-900">{waiting === 1 ? t('mt_new_req_1') : t('mt_new_reqs', { n: waiting })}</span>}</div></div>
          </Link>
          {rq.length > 0 && <ul className="divide-y hairline border-t hairline px-4">{rq.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2.5">
              <Avatar url={r.user?.avatar_url} name={r.user?.name ?? '?'} size={36} />
              <div className="min-w-0 flex-1"><Link to={`/app/u/${r.user?.handle}`} className="font-medium">{r.user?.name}</Link>{r.note && <p className="muted truncate text-sm">“{r.note}”</p>}</div>
              {r.status === 'requested' ? <div className="flex gap-1.5"><Button size="sm" busy={deciding === r.id} onClick={() => decide(r.id, true)} aria-label={t('accept')}><Check className="size-4" /></Button><Button size="sm" variant="outline" disabled={deciding === r.id} onClick={() => decide(r.id, false)} aria-label={t('decline')}><X className="size-4" /></Button></div> : <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusTone(r.status)}`}>{t('status_' + r.status)}</span>}
            </li>
          ))}</ul>}
          <Link to={`/app/room/${tr.id}`} className="flex items-center justify-between border-t hairline px-4 py-3 text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('open_room')}<ChevronRight className="size-4" /></Link>
        </motion.div>
      )
    })}</div>
  ) : (<>
    {tab === 'upcoming' && due.length > 0 && <div className="mb-4 space-y-3 px-5">{due.map((b) => <PayDue key={b.id} b={b} />)}</div>}
    {tab === 'upcoming' && (() => { const nx = list.filter((b) => b.status === 'confirmed').sort((a, b) => a.trip.start_date.localeCompare(b.trip.start_date))[0]; return nx ? <TripTracker trip={nx.trip} className="mx-5 mb-4" /> : null })()}
    {tab === 'past' && stamps.length > 0 && <div className="mx-5 mb-4 rounded-[24px] border-2 border-dashed border-marigold-500 p-5">
      <div className="flex items-center justify-between"><div className="flex items-center gap-2 font-semibold"><Stamp className="size-5 text-marigold-600" />{t('passport')}</div><span className="muted text-sm">{stamps.length === 1 ? t('mt_stamp_1') : t('mt_stamps', { n: stamps.length })}</span></div>
      <p className="muted text-sm">{t('passport_sub')}</p>
      <div className="mt-3 flex flex-wrap gap-2">{stamps.map((b, i) => <motion.span key={b.id} initial={{ scale: reduce ? 1 : 1.8, opacity: 0, rotate: 0 }} animate={{ scale: 1, opacity: 1, rotate: [-8, 5, -4, 6][i % 4] }} transition={{ delay: reduce ? 0 : 0.15 + i * 0.12, type: 'spring', stiffness: 420, damping: 18 }}
        className="grid size-16 place-items-center rounded-full border-2 border-marigold-600 p-1 text-center text-[10px] font-bold uppercase leading-tight text-marigold-600">{b.trip.place?.name ?? b.trip.title}</motion.span>)}</div></div>}
    {list.length === 0 ? (due.length === 0 && empty(tab)) : <ul className="space-y-3 px-5">{list.filter((b) => !(tab === 'upcoming' && b.status === 'approved' && b.pay_by)).map((b, i) => (
      <motion.li key={b.id} initial={{ opacity: 0, y: reduce ? 0 : 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : i * 0.05 }}>
        <Link to={b.status === 'confirmed' && b.trip.end_date >= today ? `/app/room/${b.trip.id}` : `/app/trip/${b.trip.id}`} className="card flex items-center gap-3 overflow-hidden p-3 transition active:scale-[.98]">
          <img src={img(b.trip.cover_url || b.trip.place?.photo_url, 300)} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
          <div className="min-w-0 flex-1"><div className="font-semibold leading-snug">{b.trip.title}</div><div className="muted text-sm">{fmtRange(b.trip.start_date, b.trip.end_date, lang)}</div>
            <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${statusTone(b.status)}`}>{b.status === 'requested' && <Clock className="size-3" />}{b.status === 'confirmed' && <Check className="size-3" />}{t('status_' + b.status)}</span></div>
          <ChevronRight className="muted size-5 shrink-0" />
        </Link>
      </motion.li>
    ))}</ul>}
  </>)

  return (
    <div className="mx-auto max-w-2xl pb-8">
      <TopBar title={t('my_trips')} back={false} />
      <div className="px-3 pb-3 pt-1">
        <TripTabs value={tab} onChange={setTab} options={[
          { v: 'upcoming', l: t('upcoming'), n: all.filter((b) => inTab(b, 'upcoming')).length, dot: all.some((b) => inTab(b, 'upcoming') && b.status === 'approved') },
          { v: 'requested', l: t('requested'), n: all.filter((b) => inTab(b, 'requested') && b.status === 'requested').length },
          { v: 'past', l: t('past') },
          { v: 'listed', l: t('listed'), n: pending, dot: pending > 0 },
        ]} />
      </div>
      <div className="relative overflow-x-clip">
        <AnimatePresence mode="wait" initial={false} custom={dir.current}>
          <motion.div key={tab} custom={dir.current}
            variants={{ in: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 40 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -40 }) }}
            initial="in" animate="on" exit="out" transition={{ duration: reduce ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1] }}>
            {body}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

export function Saved() {
  const { t } = useT(); const { me } = useAuth(); const reduce = useReducedMotion()
  const [list, setList] = useState<{ post_id: string; post: { id: string; media: { url: string; type: string }[] } }[] | null>(null)
  useEffect(() => { if (me) sb.from('sn_saves').select('post_id, post:sn_posts(id,media)').eq('user_id', me.profile.id).order('created_at', { ascending: false }).then(({ data }) => setList((data ?? []) as unknown as typeof list)); else setList([]) }, [me?.profile.id]) // eslint-disable-line
  const items = (list ?? []).filter((x) => x.post && x.post.media?.length)
  return <div className="mx-auto max-w-2xl"><TopBar title={t('nav_saved')} />{!list ? <Spinner /> : items.length === 0 ? <Empty icon={<Bookmark className="size-10" />} text={t('sv_empty')} action={<Link to="/app"><Button>{t('sv_browse')}</Button></Link>} /> :
    <div className="grid grid-cols-3 gap-0.5">{items.map((x, i) => <motion.div key={x.post_id} initial={{ opacity: 0, scale: reduce ? 1 : 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: reduce ? 0 : Math.min(i, 12) * 0.03 }}>
      <Link to={`/app/p/${x.post_id}`} className="block aspect-square overflow-hidden bg-sand-100 dark:bg-night-800">
        {x.post.media[0]?.type === 'video' ? <video src={x.post.media[0].url} muted playsInline preload="metadata" className="size-full object-cover" /> : <img src={img(x.post.media[0]?.url, 400)} alt="" loading="lazy" className="size-full object-cover transition duration-500 hover:scale-105" />}
      </Link></motion.div>)}</div>}</div>
}
