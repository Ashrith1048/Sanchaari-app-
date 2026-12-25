import { useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LayoutDashboard, Ticket, Inbox, Wallet, Bell, UserRound, Plus, LogOut, ExternalLink, MessageSquare, AlertTriangle, Users, IndianRupee, Armchair, Tag, Link2, Pencil, Star, ClipboardCheck, ShieldCheck, BadgeCheck } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtRange, inr, todayIST } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { LangSwitch } from '../../components/LangSwitch'
import { Avatar, Button, Empty, Field, Sheet, Shimmer, Spinner, useToast } from '../../components/ui'
import { TripForm } from '../../components/TripForm'
import { seatsLeft } from '../../components/cards'
import { CityInput } from '../../components/CityInput'
import { HostStat } from '../../components/host/CountUp'
import { RequestCards } from '../../components/host/RequestCards'
import { ActionList, UpcomingTripCard, UpcomingTrips } from '../../components/host/Dashboard'
import { PayList, PayoutOverview, TestModeNote } from '../../components/host/Payouts'
import { statusText, type HReq, type Pay, type Summary } from '../../components/host/types'

export function HostLayout() {
  const { me, loading, signOut } = useAuth(); const nav = useNavigate(); const { t } = useT(); const loc = useLocation()
  const [waiting, setWaiting] = useState(0)
  const hostReady = !!me?.host && me.profile.account_type === 'host'
  // keeps the Requests badge fresh as the host moves between screens
  useEffect(() => { if (hostReady) sb.rpc('sn_host_summary').then(({ data }) => setWaiting((data as Summary | null)?.requests ?? 0)) }, [loc.pathname, hostReady])
  if (loading) return <Spinner className="py-24" />
  if (!me || me.profile.account_type !== 'host') return <Navigate to="/host/login" replace />
  if (!me.host) return <Navigate to="/host/apply" replace />
  const items = [
    { to: '/host', icon: LayoutDashboard, l: t('h_nav_dash'), end: true }, { to: '/host/trips', icon: Ticket, l: t('h_nav_trips') },
    { to: '/host/requests', icon: Inbox, l: t('h_nav_requests'), badge: waiting }, { to: '/host/payouts', icon: Wallet, l: t('h_nav_payouts') },
    { to: '/host/alerts', icon: Bell, l: t('nav_alerts'), badge: me.unread }, { to: '/host/profile', icon: UserRound, l: t('nav_profile') },
  ]
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r hairline p-5 lg:flex">
        <Logo to="/host" /><span className="mt-1 text-xs font-bold uppercase tracking-widest text-marigold-600 dark:text-marigold-400">{t('h_portal')}</span>
        <nav className="mt-8 flex flex-col gap-1">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium ${isActive ? 'bg-teal-50 text-teal-900 dark:bg-white/[.07] dark:text-marigold-400' : 'hover:bg-sand-100 dark:hover:bg-white/[.04]'}`}><i.icon className="size-5" />{i.l}{!!i.badge && <span className="ml-auto rounded-full bg-marigold-500 px-2 text-xs font-bold text-ink-900">{i.badge}</span>}</NavLink>)}</nav>
        <Link to="/host/trips/new" className="plunk mt-5 flex items-center justify-center gap-2 rounded-xl bg-marigold-500 py-3 font-bold text-ink-900"><Plus className="size-5" />{t('h_new_trip')}</Link>
        <div className="mt-auto space-y-3"><div className="flex items-center gap-2"><Avatar url={me.profile.avatar_url} name={me.profile.name} size={32} /><span className="truncate text-sm font-semibold">{me.host.brand_name || me.profile.name}</span></div><div className="flex gap-2"><LangSwitch /><button onClick={async () => { await signOut(); nav('/host/login') }} className="flex items-center gap-1 rounded-full border hairline px-3 py-1.5 text-sm"><LogOut className="size-4" />{t('logout')}</button></div></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="safe-t sticky top-0 z-30 border-b hairline bg-sand-50/95 backdrop-blur dark:bg-night-950/95 lg:hidden">
          <div className="flex h-14 items-center justify-between px-4"><span className="flex items-center gap-2"><Logo to="/host" /><span className="text-[10px] font-bold uppercase tracking-widest text-marigold-600 dark:text-marigold-400">{t('h_host')}</span></span><Link to="/host/trips/new" className="grid size-10 place-items-center rounded-xl bg-marigold-500 text-ink-900" aria-label={t('h_new_trip')}><Plus className="size-5" /></Link></div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-2 pb-2">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-teal-800 text-white dark:bg-sand-50 dark:text-night-950' : ''}`}><i.icon className="size-4" />{i.l}{!!i.badge && <span className="rounded-full bg-marigold-500 px-1.5 text-[10px] font-bold text-ink-900">{i.badge}</span>}</NavLink>)}</nav>
        </header>
        <main className="mx-auto max-w-5xl p-4 pb-16 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

function StatusBanner() {
  const { me } = useAuth(); const { t } = useT()
  const s = me?.host?.status
  if (!s || s === 'approved') return null
  const map: Record<string, [string, string]> = {
    pending: [t('h_ban_pending'), t('h_ban_pending_p')],
    rejected: [t('h_ban_rejected'), me?.host?.admin_note || t('h_ban_rejected_p')],
    suspended: [t('h_ban_suspended'), me?.host?.admin_note || t('h_ban_suspended_p')],
  }
  const [h, p] = map[s] ?? map.pending
  return <div className="mb-6 flex gap-3 rounded-2xl border border-marigold-500/40 bg-marigold-100 p-4 text-ink-900"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-marigold-600" /><div className="flex-1"><p className="font-semibold">{h}</p><p className="text-sm">{p}</p>{s !== 'suspended' && <Link to="/host/apply" className="mt-1 inline-block text-sm font-semibold underline">{t('h_ban_update')}</Link>}</div></div>
}

export function HostApply() {
  const { me, loading, refresh } = useAuth(); const nav = useNavigate(); const toast = useToast(); const { t } = useT()
  const [f, setF] = useState({ brand: '', instagram: '', phone: '', city: '', experience: '' }); const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<Record<string, string>>({})
  useEffect(() => { if (me?.host) setF({ brand: me.host.brand_name, instagram: me.host.instagram, phone: me.host.phone, city: me.host.city, experience: me.host.experience }); else if (me) setF((x) => ({ ...x, brand: me.profile.name, city: me.profile.home_city })) }, [me?.profile.id]) // eslint-disable-line
  if (loading) return <Spinner />
  if (!me || me.profile.account_type !== 'host') return <Navigate to="/host/login" replace />
  const submit = async () => {
    const e: Record<string, string> = {}
    if (f.brand.trim().length < 2) e.brand = t('h_ap_err_brand')
    const digits = f.phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) e.phone = t('h_ap_err_phone')
    setErr(e)
    if (Object.keys(e).length) { toast(Object.values(e)[0]); return }
    setBusy(true); const { error } = await sb.rpc('sn_apply_host', { p_brand: f.brand.trim(), p_instagram: f.instagram.trim(), p_phone: f.phone.trim(), p_city: f.city, p_experience: f.experience.trim() }); setBusy(false)
    if (error) { toast(t('h_wrong')); return }
    await refresh(); toast(me.host ? t('h_ap_updated') : t('h_ap_sent')); nav('/host', { replace: true })
  }
  const steps = [t('h_ap_s1'), t('h_ap_s2'), t('h_ap_s3')]
  const status = me.host?.status
  return (
    <div className="mx-auto max-w-lg p-5 pb-16">
      <Logo to="/" /><h1 className="mt-8 font-display text-3xl font-semibold">{t('h_ap_title')}</h1>
      <p className="muted mt-1">{t('h_ap_sub')}</p>
      {status && <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-sand-100 px-3 py-1.5 text-sm font-semibold dark:bg-white/[.06]"><ShieldCheck className="size-4 text-marigold-500" />{t('h_ap_status')} {t(`h_hs_${status}`)}</p>}
      <ol className="mt-5 grid gap-2 sm:grid-cols-3">{steps.map((s, i) => <li key={i} className="card flex items-start gap-2 p-3 text-sm"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-marigold-500 text-xs font-bold text-ink-900">{i + 1}</span>{s}</li>)}</ol>
      <div className="mt-6 space-y-4">
        <Field label={t('h_ap_brand')}><input className="field" aria-invalid={!!err.brand} value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} />{err.brand && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{err.brand}</p>}</Field>
        <Field label={t('h_ap_insta')} hint={t('h_ap_insta_hint')}><input className="field" placeholder="@yourhandle" value={f.instagram} onChange={(e) => setF({ ...f, instagram: e.target.value })} /></Field>
        <Field label={t('h_ap_phone')} hint={t('h_ap_phone_hint')}><input className="field" inputMode="tel" autoComplete="tel" aria-invalid={!!err.phone} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />{err.phone && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{err.phone}</p>}</Field>
        <Field label={t('h_ap_city')}><CityInput id="host-city" value={f.city} onChange={(v) => setF({ ...f, city: v })} placeholder={t('h_ap_city_ph')} /></Field>
        <Field label={t('h_ap_exp')} hint={t('h_ap_exp_hint')}><textarea className="field min-h-28" maxLength={1200} value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} /><p className="muted mt-1 text-right text-xs">{f.experience.length}/1200</p></Field>
        <Button className="w-full" size="lg" busy={busy} onClick={submit}>{me.host ? t('h_ap_update') : t('h_ap_send')}</Button>
        {me.host && <Link to="/host" className="muted block text-center text-sm underline">{t('h_ap_back')}</Link>}
      </div>
    </div>
  )
}

function useMyTrips() {
  const { me } = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const load = async () => { if (!me) return; await sb.rpc('sn_expire_holds'); const { data } = await sb.from('sn_trips').select(TRIP_SELECT).eq('host_id', me.profile.id).order('start_date', { ascending: false }); const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) }
  useEffect(() => { load() }, [me?.profile.id]) // eslint-disable-line
  return { trips, counts, load }
}

function greet(t: (k: string) => string) {
  const h = Number(new Intl.DateTimeFormat('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date()))
  return h < 12 ? t('h_morning') : h < 17 ? t('h_afternoon') : t('h_evening')
}

export function HostDashboard() {
  const { me } = useAuth(); const { t } = useT(); const { trips, counts, load: loadTrips } = useMyTrips()
  const [s, setS] = useState<Summary | null>(null); const [reqs, setReqs] = useState<HReq[]>([])
  const load = () => { sb.rpc('sn_host_summary').then(({ data }) => setS(data as Summary)); sb.rpc('sn_host_requests').then(({ data }) => setReqs((data ?? []) as HReq[])) }
  useEffect(load, [])
  const waiting = reqs.filter((r) => r.status === 'requested')
  const today = todayIST()
  const upcoming = (trips ?? []).filter((x) => x.end_date >= today && x.status !== 'cancelled').sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 6)
  return (
    <div>
      <StatusBanner />
      <p className="muted text-sm font-semibold">{greet(t)}</p>
      <h1 className="font-display text-3xl font-semibold">{t('h_hi', { name: me?.profile.name.split(' ')[0] ?? '' })}</h1>
      <p className="muted">{t('h_dash_sub')}</p>
      {!s ? <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Shimmer key={i} className="h-28 rounded-2xl" />)}</div> : <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <HostStat label={t('h_s_live')} value={s.trips_live} icon={<Ticket className="size-4" />} to="/host/trips" />
        <HostStat label={t('h_s_waiting')} value={s.requests} icon={<Inbox className="size-4" />} accent={s.requests > 0} hint={s.requests > 0 ? t('h_s_waiting_hint') : undefined} to="/host/requests" />
        <HostStat label={t('h_s_travellers')} value={s.travellers} icon={<Users className="size-4" />} hint={s.reviews > 0 && s.rating != null ? <span className="inline-flex items-center gap-1"><Star className="size-3 fill-marigold-500 text-marigold-500" />{t('h_s_rating', { r: Number(s.rating).toFixed(1), n: s.reviews })}</span> : undefined} to="/host/requests?tab=confirmed" />
        <HostStat label={t('h_s_payout')} value={s.payout} money icon={<IndianRupee className="size-4" />} hint={t('h_s_payout_hint', { pct: s.margin_pct })} to="/host/payouts" />
      </div>}
      <section className="mt-8"><h2 className="flex items-center gap-2 text-lg font-semibold"><ClipboardCheck className="size-5 text-marigold-500" />{t('h_needs')}</h2>
        {!trips ? <Spinner /> : <ActionList trips={trips} counts={counts} reqs={reqs} hostStatus={me?.host?.status} />}</section>
      {waiting.length > 0 && <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{t('h_req_waiting_h')}</h2><Link to="/host/requests" className="text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('h_all_requests')}</Link></div>
        <div className="mt-3"><RequestCards rows={waiting} limit={4} onChange={() => { load(); loadTrips() }} /></div></section>}
      <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{t('h_upcoming')}</h2><Link to="/host/trips" className="text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('h_all_trips')}</Link></div>
        {!trips ? <Spinner /> : <UpcomingTrips trips={upcoming} counts={counts} />}</section>
    </div>
  )
}

type TripTab = 'upcoming' | 'draft' | 'past' | 'cancelled'
export function HostTrips() {
  const { t } = useT(); const { trips, counts } = useMyTrips(); const [tab, setTab] = useState<TripTab>('upcoming')
  const today = todayIST()
  const pick = (x: Trip): TripTab => x.status === 'cancelled' ? 'cancelled' : x.status === 'draft' && x.end_date >= today ? 'draft' : x.end_date < today ? 'past' : 'upcoming'
  const groups: Record<TripTab, Trip[]> = { upcoming: [], draft: [], past: [], cancelled: [] }
  for (const x of trips ?? []) groups[pick(x)].push(x)
  groups.upcoming.sort((a, b) => a.start_date.localeCompare(b.start_date)); groups.draft.sort((a, b) => a.start_date.localeCompare(b.start_date))
  const tabs: TripTab[] = ['upcoming', 'draft', 'past', 'cancelled']
  return <div><StatusBanner />
    <div className="flex items-center justify-between gap-3"><h1 className="font-display text-3xl font-semibold">{t('h_trips_title')}</h1><Link to="/host/trips/new"><Button variant="accent"><Plus className="size-4" />{t('h_new_trip')}</Button></Link></div>
    <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto" role="tablist">{tabs.map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`chip shrink-0 ${tab === k ? 'chip-on' : ''}`}>{t('h_tab_' + k)} <span className="ml-1 opacity-70">{groups[k].length}</span></button>)}</div>
    {!trips ? <Spinner /> : !groups[tab].length
      ? (tab === 'upcoming' && !trips.length ? <UpcomingTrips trips={[]} counts={counts} /> : <Empty icon={<Ticket className="size-8" />} text={t('h_tab_empty_' + tab)} />)
      : <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{groups[tab].map((x, i) => <UpcomingTripCard key={x.id} trip={x} counts={counts[x.id]} i={i} />)}</div>}
  </div>
}

type ReqTab = 'requested' | 'approved' | 'confirmed' | 'all'
export function HostRequests() {
  const { t } = useT()
  const [sp, setSp] = useSearchParams()
  const [rows, setRows] = useState<HReq[] | null>(null)
  const q = sp.get('tab') as ReqTab | null
  const tab: ReqTab = q && ['requested', 'approved', 'confirmed', 'all'].includes(q) ? q : 'requested'
  const setTab = (k: ReqTab) => setSp(k === 'requested' ? {} : { tab: k }, { replace: true })
  const load = () => sb.rpc('sn_host_requests').then(({ data }) => setRows((data ?? []) as HReq[]))
  useEffect(() => { load() }, [])
  const tabs: ReqTab[] = ['requested', 'approved', 'confirmed', 'all']
  const of = (k: ReqTab) => (rows ?? []).filter((r) => k === 'all' || r.status === k)
  return <div><h1 className="font-display text-3xl font-semibold">{t('h_req_title')}</h1><p className="muted">{t('h_req_sub')}</p>
    <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto" role="tablist">{tabs.map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`chip shrink-0 ${tab === k ? 'chip-on' : ''}`}>{t('h_rtab_' + k)} <span className="ml-1 opacity-70">{of(k).length}</span></button>)}</div>
    {!rows ? <Spinner /> : <div className="mt-4"><RequestCards rows={of(tab)} onChange={load} /></div>}</div>
}

export function HostTripEditor() {
  const { id } = useParams(); const { me } = useAuth(); const nav = useNavigate(); const { t } = useT()
  const [init, setInit] = useState<(Trip & { days: { title: string; details: string }[] }) | null | undefined>(id ? undefined : null)
  const [missing, setMissing] = useState(false)
  useEffect(() => { if (!id) return; (async () => { const { data, error } = await sb.from('sn_trips').select('*').eq('id', id).single(); if (error || !data) { setMissing(true); return } const { data: d } = await sb.from('sn_trip_days').select('title,details').eq('trip_id', id).order('day_no'); setInit({ ...(data as Trip), days: d ?? [] }) })() }, [id])
  if (missing) return <Empty text={t('h_trip_missing')} action={<Link to="/host/trips"><Button variant="outline">{t('h_back_trips')}</Button></Link>} />
  if (init === undefined) return <Spinner />
  return <div className="max-w-2xl"><StatusBanner />
    {id && <Link to={`/host/trips/${id}`} className="muted text-sm">← {t('h_back_trip')}</Link>}
    <h1 className="mb-6 font-display text-3xl font-semibold">{id ? t('h_edit_trip') : t('h_new_trip')}</h1>
    <TripForm initial={init ?? undefined} canPaid={true} onSaved={(tid) => nav(`/host/trips/${tid}`)} />
    {me?.host?.status !== 'approved' && <p className="muted mt-3 text-sm">{t('h_paid_draft_note')}</p>}</div>
}

export function HostTripManage() {
  const { id } = useParams(); const { t, lang } = useT(); const toast = useToast(); const { me } = useAuth()
  const [trip, setTrip] = useState<Trip | null>(null); const [missing, setMissing] = useState(false)
  const [c, setC] = useState<Counts | undefined>(); const [reqs, setReqs] = useState<HReq[]>([]); const [pays, setPays] = useState<Pay[]>([])
  const [cancel, setCancel] = useState(false); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [pubBusy, setPubBusy] = useState(false)
  const load = async () => {
    const { data, error } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', id!).single()
    if (error || !data) { setMissing(true); return }
    setTrip(data as Trip)
    setC((await seatCounts([id!]))[id!])
    const { data: r } = await sb.rpc('sn_host_requests'); setReqs(((r ?? []) as HReq[]).filter((x) => x.trip_id === id))
    const { data: p } = await sb.from('sn_payments').select('*').eq('trip_id', id!).order('created_at', { ascending: false }); setPays((p ?? []) as Pay[])
  }
  useEffect(() => { setTrip(null); setMissing(false); load() }, [id]) // eslint-disable-line
  if (missing) return <Empty text={t('h_trip_missing')} action={<Link to="/host/trips"><Button variant="outline">{t('h_back_trips')}</Button></Link>} />
  if (!trip) return <Spinner />
  const l = seatsLeft(trip, c)
  const doCancel = async () => {
    if (reason.trim().length < 10) { toast(t('h_cancel_reason_short')); return }
    setBusy(true); const { data, error } = await sb.rpc('sn_cancel_trip', { p_trip: trip.id, p_reason: reason.trim() }); setBusy(false); setCancel(false)
    if (error) toast(t('h_wrong')); else { toast(t('h_cancel_done', { n: Number(data ?? 0) })); load() }
  }
  const publish = async () => {
    setPubBusy(true); const { error } = await sb.from('sn_trips').update({ status: 'published' }).eq('id', trip.id); setPubBusy(false)
    if (error) toast(error.message.includes('paid_needs_approved_host') ? t('h_paid_wait') : t('h_wrong')); else { toast(t('h_published')); load() }
  }
  const share = async () => {
    const url = `${location.origin}/app/trip/${trip.id}`
    try { if (navigator.share) { await navigator.share({ title: trip.title, url }); return } await navigator.clipboard.writeText(url); toast(t('h_link_copied')) } catch { /* the host closed the share sheet */ }
  }
  const collected = pays.reduce((a, p) => a + (p.status === 'captured' ? p.host_payout : 0), 0)
  const pendingPaid = trip.status === 'draft' && trip.kind === 'paid' && me?.host?.status !== 'approved'
  return (
    <div>
      <Link to="/host/trips" className="muted text-sm">← {t('h_back_trips')}</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h1 className="font-display text-3xl font-semibold">{trip.title}</h1><p className="muted">{fmtRange(trip.start_date, trip.end_date, lang)}{trip.place?.name ? ` · ${trip.place.name}` : ''} · <span className="font-semibold">{statusText(t, trip.status)}</span></p></div>
        <div className="flex flex-wrap gap-2">
          {trip.status === 'draft' && <Button variant="accent" busy={pubBusy} disabled={pendingPaid} onClick={publish}>{t('h_publish')}</Button>}
          {trip.status === 'published' && <Button variant="outline" onClick={share}><Link2 className="size-4" />{t('h_share')}</Button>}
          <Link to={`/app/trip/${trip.id}`} target="_blank"><Button variant="outline"><ExternalLink className="size-4" />{t('h_public_page')}</Button></Link>
          {trip.status !== 'cancelled' && <Link to={`/host/trips/${trip.id}/edit`}><Button variant="outline"><Pencil className="size-4" />{t('h_edit')}</Button></Link>}
          <Link to={`/host/room/${trip.id}`}><Button variant="outline"><MessageSquare className="size-4" />{t('h_room')}</Button></Link>
        </div>
      </div>
      {pendingPaid && <p className="mt-3 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900">{t('h_paid_wait')}</p>}
      {trip.status === 'cancelled' && trip.cancelled_reason && <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">{t('h_cancelled_reason', { r: trip.cancelled_reason })}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <HostStat label={t('h_s_confirmed')} value={c?.confirmed ?? 0} icon={<BadgeCheck className="size-4" />} onClick={() => document.getElementById('travellers')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} hint={(c?.requested ?? 0) > 0 ? t('h_new_n', { n: c!.requested }) : undefined} accent={(c?.requested ?? 0) > 0} />
        <HostStat label={t('h_s_seats_left')} value={l.total} icon={<Armchair className="size-4" />} hint={trip.seats_women ? t('h_s_women_left', { n: l.women, total: trip.seats_women }) : t('h_s_of_total', { total: trip.seats_total })} />
        <HostStat label={t('h_s_collected')} value={collected} money icon={<IndianRupee className="size-4" />} hint={t('h_test_mode')} to="/host/payouts" />
        <HostStat label={t('h_s_price')} text={trip.kind === 'paid' ? inr(trip.price_per_head) : t('h_free')} icon={<Tag className="size-4" />} hint={trip.early_bird_price ? t('h_s_eb', { p: inr(trip.early_bird_price), n: trip.early_bird_seats }) : undefined} />
      </div>
      <h2 id="travellers" className="mt-8 scroll-mt-28 text-lg font-semibold">{t('h_travellers')}</h2>
      <div className="mt-3"><RequestCards rows={reqs} onChange={load} compact /></div>
      {pays.length > 0 && <><h2 className="mt-8 text-lg font-semibold">{t('h_payments')}</h2><TestModeNote /><PayList rows={pays} /></>}
      {trip.status !== 'cancelled' && trip.end_date >= todayIST() && <div className="mt-10 rounded-2xl border border-red-200 p-4 dark:border-red-900">
        <h3 className="font-semibold text-red-700 dark:text-red-400">{t('h_cancel_h')}</h3><p className="muted text-sm">{t('h_cancel_p')}</p>
        <Button variant="danger" className="mt-3" onClick={() => setCancel(true)}>{t('h_cancel_btn')}</Button></div>}
      <Sheet open={cancel} onClose={() => setCancel(false)} title={t('h_cancel_sheet')}>
        <p className="muted mb-3 text-sm">{t('h_cancel_sheet_p', { n: c?.confirmed ?? 0 })}</p>
        <Field label={t('h_cancel_reason')}><textarea className="field min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('h_cancel_reason_ph')} /></Field>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setCancel(false)}>{t('h_keep_trip')}</Button><Button variant="danger" className="flex-1" busy={busy} disabled={reason.trim().length < 10} onClick={doCancel}>{t('h_cancel_refund')}</Button></div>
      </Sheet>
    </div>
  )
}

export function HostPayouts() {
  const { me } = useAuth(); const { t } = useT(); const { trips } = useMyTrips()
  const [rows, setRows] = useState<Pay[] | null>(null); const [s, setS] = useState<Summary | null>(null)
  useEffect(() => { if (me) { sb.from('sn_payments').select('*').eq('host_id', me.profile.id).order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as Pay[])); sb.rpc('sn_host_summary').then(({ data }) => setS(data as Summary)) } }, [me?.profile.id]) // eslint-disable-line
  return <div><h1 className="font-display text-3xl font-semibold">{t('h_pay_title')}</h1>
    <p className="muted">{t('h_pay_sub')}</p>
    <TestModeNote />
    {s && <div className="mt-5 grid grid-cols-3 gap-3"><HostStat label={t('h_pay_sales')} value={s.gross} money /><HostStat label={t('h_pay_margin')} text={`${s.margin_pct}%`} hint={t('h_pay_margin_hint')} /><HostStat label={t('h_s_payout')} value={s.payout} money accent /></div>}
    {!rows || !trips ? <Spinner /> : rows.length === 0 ? <Empty icon={<Wallet className="size-8" />} text={t('h_pay_empty')} /> : <><PayoutOverview rows={rows} trips={trips} /><h2 className="mt-8 text-lg font-semibold">{t('h_pay_all')}</h2><PayList rows={rows} /></>}
  </div>
}
