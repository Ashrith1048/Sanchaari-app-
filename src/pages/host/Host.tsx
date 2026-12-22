import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate, useParams } from 'react-router-dom'
import { LayoutDashboard, Ticket, Inbox, Wallet, Bell, UserRound, Plus, LogOut, Check, X, ExternalLink, MessageSquare, AlertTriangle } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtRange, inr, left, todayIST } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { LangSwitch } from '../../components/LangSwitch'
import { Avatar, Button, Empty, Field, Sheet, Spinner, useToast } from '../../components/ui'
import { TripForm } from '../../components/TripForm'
import { seatsLeft } from '../../components/cards'
import { CityInput } from '../../components/CityInput'

const STATUS_LABEL: Record<string, string> = { published: 'Live', draft: 'Draft', cancelled: 'Cancelled', completed: 'Completed', requested: 'Waiting', approved: 'Approved', confirmed: 'Confirmed', declined: 'Declined', captured: 'Paid', refunded: 'Refunded', failed: 'Failed', created: 'Started', expired: 'Expired' }
const label = (s: string) => STATUS_LABEL[s] ?? s.charAt(0).toUpperCase() + s.slice(1)

export function HostLayout() {
  const { me, loading, signOut } = useAuth(); const nav = useNavigate(); const { t } = useT()
  if (loading) return <Spinner className="py-24" />
  if (!me || me.profile.account_type !== 'host') return <Navigate to="/host/login" replace />
  if (!me.host) return <Navigate to="/host/apply" replace />
  const items = [
    { to: '/host', icon: LayoutDashboard, l: 'Dashboard', end: true }, { to: '/host/trips', icon: Ticket, l: 'Trips' },
    { to: '/host/requests', icon: Inbox, l: 'Requests' }, { to: '/host/payouts', icon: Wallet, l: 'Payouts' },
    { to: '/host/alerts', icon: Bell, l: t('nav_alerts'), badge: me.unread }, { to: '/host/profile', icon: UserRound, l: t('nav_profile') },
  ]
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r hairline p-5 lg:flex">
        <Logo to="/host" /><span className="mt-1 text-xs font-bold uppercase tracking-widest text-marigold-600">Host portal</span>
        <nav className="mt-8 flex flex-col gap-1">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium ${isActive ? 'bg-teal-50 text-teal-900 dark:bg-night-800 dark:text-teal-500' : 'hover:bg-sand-100 dark:hover:bg-night-800'}`}><i.icon className="size-5" />{i.l}{!!i.badge && <span className="ml-auto rounded-full bg-marigold-500 px-2 text-xs font-bold text-ink-900">{i.badge}</span>}</NavLink>)}</nav>
        <Link to="/host/trips/new" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-teal-800 py-3 font-semibold text-white dark:bg-teal-500 dark:text-night-950"><Plus className="size-5" />New trip</Link>
        <div className="mt-auto space-y-3"><div className="flex items-center gap-2"><Avatar url={me.profile.avatar_url} name={me.profile.name} size={32} /><span className="truncate text-sm font-semibold">{me.host.brand_name || me.profile.name}</span></div><div className="flex gap-2"><LangSwitch /><button onClick={async () => { await signOut(); nav('/host/login') }} className="flex items-center gap-1 rounded-full border hairline px-3 py-1.5 text-sm"><LogOut className="size-4" />{t('logout')}</button></div></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="safe-t sticky top-0 z-30 border-b hairline bg-sand-50/95 backdrop-blur dark:bg-night-950/95 lg:hidden">
          <div className="flex h-14 items-center justify-between px-4"><span className="flex items-center gap-2"><Logo to="/host" /><span className="text-[10px] font-bold uppercase tracking-widest text-marigold-600">Host</span></span><Link to="/host/trips/new" className="grid size-10 place-items-center rounded-xl bg-teal-800 text-white" aria-label="New trip"><Plus className="size-5" /></Link></div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto px-2 pb-2">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-teal-800 text-white dark:bg-teal-500 dark:text-night-950' : ''}`}><i.icon className="size-4" />{i.l}</NavLink>)}</nav>
        </header>
        <main className="mx-auto max-w-5xl p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

function StatusBanner() {
  const { me } = useAuth()
  const s = me?.host?.status
  if (s === 'approved') return null
  const map: Record<string, [string, string]> = {
    pending: ['Your host application is with the Sanchaari team.', 'You can build trips as drafts now. Paid trips go live once you are approved. Free trips can go live today.'],
    rejected: ['Your application was not approved this time.', me?.host?.admin_note || 'Update your details on the profile page and we will look again.'],
    suspended: ['Your host account is paused.', me?.host?.admin_note || 'Please contact Sanchaari.'],
  }
  const [h, p] = map[s ?? 'pending'] ?? map.pending
  return <div className="mb-6 flex gap-3 rounded-2xl border border-marigold-500/40 bg-marigold-100 p-4 text-ink-900"><AlertTriangle className="mt-0.5 size-5 shrink-0 text-marigold-600" /><div><p className="font-semibold">{h}</p><p className="text-sm">{p}</p></div></div>
}

export function HostApply() {
  const { me, loading, refresh } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [f, setF] = useState({ brand: '', instagram: '', phone: '', city: '', experience: '' }); const [busy, setBusy] = useState(false)
  useEffect(() => { if (me?.host) setF({ brand: me.host.brand_name, instagram: me.host.instagram, phone: me.host.phone, city: me.host.city, experience: me.host.experience }); else if (me) setF((x) => ({ ...x, brand: me.profile.name, city: me.profile.home_city })) }, [me?.profile.id]) // eslint-disable-line
  if (loading) return <Spinner />
  if (!me || me.profile.account_type !== 'host') return <Navigate to="/host/login" replace />
  const submit = async () => {
    if (!f.brand.trim() || !f.phone.trim()) { toast('Please add your name or brand and a phone number.'); return }
    setBusy(true); const { error } = await sb.rpc('sn_apply_host', { p_brand: f.brand, p_instagram: f.instagram, p_phone: f.phone, p_city: f.city, p_experience: f.experience }); setBusy(false)
    if (error) { toast('Something went wrong. Please try again.'); return }
    await refresh(); nav('/host', { replace: true })
  }
  return (
    <div className="mx-auto max-w-lg p-5 pb-16">
      <Logo to="/" /><h1 className="mt-8 font-display text-3xl font-semibold">Tell us about your trips</h1>
      <p className="muted mt-1">We approve every host by hand before they can take payments. It usually takes a day.</p>
      <div className="mt-6 space-y-4">
        <Field label="Name or brand travellers will see"><input className="field" value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} /></Field>
        <Field label="Instagram or YouTube handle" hint="So we can see the trips you have run."><input className="field" placeholder="@yourhandle" value={f.instagram} onChange={(e) => setF({ ...f, instagram: e.target.value })} /></Field>
        <Field label="Phone number" hint="Only the Sanchaari team sees this."><input className="field" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="City you run trips from"><CityInput id="host-city" value={f.city} onChange={(v) => setF({ ...f, city: v })} placeholder="Type two letters to search" /></Field>
        <Field label="Your hosting experience" hint="How many trips, which places, group sizes."><textarea className="field min-h-28" maxLength={1200} value={f.experience} onChange={(e) => setF({ ...f, experience: e.target.value })} /></Field>
        <Button className="w-full" size="lg" busy={busy} onClick={submit}>{me.host ? 'Update details' : 'Send application'}</Button>
      </div>
    </div>
  )
}

type Summary = { trips_live: number; requests: number; travellers: number; gross: number; payout: number; margin_pct: number; rating: number | null; reviews: number }
type HReq = { booking_id: string; trip_id: string; trip_title: string; start_date: string; status: string; note: string; created_at: string; seat_type: string | null; user_id: string; handle: string; name: string; avatar_url: string | null; home_city: string; is_woman: boolean; trips_done: number; is_sample: boolean; total: number; pay_by: string | null }

function Stat({ label, value, hint, to }: { label: string; value: ReactNode; hint?: string; to?: string }) {
  const inner = <><div className="muted text-xs font-semibold uppercase tracking-wide">{label}</div><div className="mt-1 text-2xl font-bold">{value}</div>{hint && <div className="muted text-xs">{hint}</div>}</>
  // Each number opens the screen behind it.
  return to ? <Link to={to} className="card press block p-5">{inner}</Link> : <div className="card p-5">{inner}</div>
}

function useMyTrips() {
  const { me } = useAuth()
  const [trips, setTrips] = useState<Trip[] | null>(null); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const load = async () => { if (!me) return; await sb.rpc('sn_expire_holds'); const { data } = await sb.from('sn_trips').select(TRIP_SELECT).eq('host_id', me.profile.id).order('start_date', { ascending: false }); const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) }
  useEffect(() => { load() }, [me?.profile.id]) // eslint-disable-line
  return { trips, counts, load }
}

function RequestList({ rows, onChange, compact }: { rows: HReq[]; onChange: () => void; compact?: boolean }) {
  const toast = useToast(); const { lang } = useT()
  const decide = async (id: string, ok: boolean) => {
    const { data, error } = await sb.rpc('sn_decide_request', { p_booking: id, p_approve: ok })
    if (error) { toast(error.message.includes('full') ? 'No seats left for this person.' : 'Something went wrong.'); return }
    toast(data === 'approved' ? 'Approved. They have 24 hours to pay.' : data === 'confirmed' ? 'Approved and confirmed.' : 'Declined.'); onChange()
  }
  if (!rows.length) return <Empty text="No requests waiting." />
  return <ul className="divide-y hairline">{rows.map((r) => (
    <li key={r.booking_id} className="flex flex-wrap items-center gap-3 py-3">
      <Avatar url={r.avatar_url} name={r.name} size={44} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5"><Link to={`/app/u/${r.handle}`} target="_blank" className="font-semibold">{r.name}</Link>{r.is_woman && <span className="rounded bg-marigold-100 px-1.5 text-[10px] font-bold text-marigold-600">Woman</span>}{r.is_sample && <span className="muted text-[10px] uppercase">sample</span>}</div>
        <div className="muted text-sm">{r.home_city || '—'} · {r.trips_done} {r.trips_done === 1 ? 'trip' : 'trips'} done{!compact && <> · {r.trip_title} ({fmtDate(r.start_date, lang)})</>}</div>
        {r.note && <p className="mt-1 text-sm">“{r.note}”</p>}
      </div>
      {r.status === 'requested' ? <div className="flex gap-2"><Button size="sm" onClick={() => decide(r.booking_id, true)}><Check className="size-4" />Approve</Button><Button size="sm" variant="outline" onClick={() => decide(r.booking_id, false)}><X className="size-4" />Decline</Button></div>
        : <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.status === 'confirmed' ? 'bg-teal-50 text-teal-800 dark:bg-night-800 dark:text-teal-400' : 'bg-sand-100 text-ink-500 dark:bg-night-800'}`}>{r.status === 'approved' && r.pay_by ? `Awaiting payment · ${left(r.pay_by, lang)}` : label(r.status)}</span>}
    </li>
  ))}</ul>
}

export function HostDashboard() {
  const { me } = useAuth(); const { trips, counts } = useMyTrips()
  const [s, setS] = useState<Summary | null>(null); const [reqs, setReqs] = useState<HReq[]>([])
  const load = () => { sb.rpc('sn_host_summary').then(({ data }) => setS(data as Summary)); sb.rpc('sn_host_requests').then(({ data }) => setReqs(((data ?? []) as HReq[]).filter((r) => r.status === 'requested'))) }
  useEffect(load, [])
  return (
    <div>
      <StatusBanner />
      <h1 className="font-display text-3xl font-semibold">Hi {me?.profile.name.split(' ')[0]}</h1>
      <p className="muted">Here is how your trips are doing.</p>
      {!s ? <Spinner /> : <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live trips" value={s.trips_live} to="/host/trips" /><Stat label="Requests waiting" value={s.requests} to="/host/requests" /><Stat label="Travellers confirmed" value={s.travellers} to="/host/trips" />
        <Stat label="Your payout" value={inr(s.payout)} hint={`After ${s.margin_pct}% Sanchaari margin, test mode`} to="/host/payouts" />
      </div>}
      <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Requests waiting</h2><Link to="/host/requests" className="text-sm font-semibold text-teal-800 dark:text-marigold-400">All requests</Link></div>
        <div className="card mt-3 px-4"><RequestList rows={reqs.slice(0, 6)} onChange={load} /></div></section>
      <section className="mt-8"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Upcoming trips</h2><Link to="/host/trips" className="text-sm font-semibold text-teal-800 dark:text-marigold-400">All trips</Link></div>
        {!trips ? <Spinner /> : <TripTable trips={trips.filter((x) => x.end_date >= todayIST()).slice(0, 6)} counts={counts} />}</section>
    </div>
  )
}

function TripTable({ trips, counts }: { trips: Trip[]; counts: Record<string, Counts> }) {
  const { lang } = useT()
  if (!trips.length) return <Empty text="No trips yet." action={<Link to="/host/trips/new"><Button>New trip</Button></Link>} />
  return <div className="card mt-3 divide-y hairline">{trips.map((x) => { const c = counts[x.id]; const l = seatsLeft(x, c); return (
    <Link key={x.id} to={`/host/trips/${x.id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-sand-100/60 dark:hover:bg-night-800/60">
      <div className="min-w-0 flex-1"><div className="font-semibold">{x.title}</div><div className="muted text-sm">{fmtRange(x.start_date, x.end_date, lang)} · {x.kind === 'paid' ? inr(x.price_per_head) : 'Free'}{x.drop_at && new Date(x.drop_at) > new Date() ? ` · drops ${fmtDate(x.drop_at, lang, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}</div></div>
      <div className="text-sm"><b>{c?.confirmed ?? 0}</b> going · <b>{l.total}</b> left{(c?.requested ?? 0) > 0 && <span className="ml-2 rounded-full bg-marigold-500 px-2 py-0.5 text-xs font-bold text-ink-900">{c!.requested} new</span>}</div>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${x.status === 'published' ? 'bg-teal-50 text-teal-800 dark:bg-night-800 dark:text-teal-400' : x.status === 'cancelled' ? 'bg-red-50 text-red-700' : 'bg-sand-100 text-ink-500 dark:bg-night-800'}`}>{label(x.status)}</span>
    </Link>) })}</div>
}

export function HostTrips() {
  const { trips, counts } = useMyTrips()
  return <div><StatusBanner /><div className="flex items-center justify-between"><h1 className="font-display text-3xl font-semibold">Your trips</h1><Link to="/host/trips/new"><Button><Plus className="size-4" />New trip</Button></Link></div>{!trips ? <Spinner /> : <TripTable trips={trips} counts={counts} />}</div>
}

export function HostRequests() {
  const [rows, setRows] = useState<HReq[] | null>(null)
  const load = () => sb.rpc('sn_host_requests').then(({ data }) => setRows((data ?? []) as HReq[]))
  useEffect(() => { load() }, [])
  return <div><h1 className="font-display text-3xl font-semibold">Requests</h1><p className="muted">Approve or decline each traveller. Approved travellers on paid trips have 24 hours to pay.</p>{!rows ? <Spinner /> : <div className="card mt-4 px-4"><RequestList rows={rows} onChange={load} /></div>}</div>
}

export function HostTripEditor() {
  const { id } = useParams(); const { me } = useAuth(); const nav = useNavigate()
  const [init, setInit] = useState<(Trip & { days: { title: string; details: string }[] }) | null | undefined>(id ? undefined : null)
  useEffect(() => { if (!id) return; (async () => { const { data } = await sb.from('sn_trips').select('*').eq('id', id).single(); const { data: d } = await sb.from('sn_trip_days').select('title,details').eq('trip_id', id).order('day_no'); setInit({ ...(data as Trip), days: d ?? [] }) })() }, [id])
  if (init === undefined) return <Spinner />
  return <div className="max-w-2xl"><StatusBanner /><h1 className="mb-6 font-display text-3xl font-semibold">{id ? 'Edit trip' : 'New trip'}</h1><TripForm initial={init ?? undefined} canPaid={true} onSaved={(tid) => nav(`/host/trips/${tid}`)} />{me?.host?.status !== 'approved' && <p className="muted mt-3 text-sm">Paid trips stay as drafts until you are approved.</p>}</div>
}

type Pay = { id: string; booking_id: string; amount: number; trip_amount: number; fee: number; margin_pct: number; host_payout: number; status: string; refund_amount: number; created_at: string; mode: string }
export function HostTripManage() {
  const { id } = useParams(); const { lang } = useT(); const toast = useToast()
  const [trip, setTrip] = useState<Trip | null>(null); const [c, setC] = useState<Counts | undefined>(); const [reqs, setReqs] = useState<HReq[]>([]); const [pays, setPays] = useState<Pay[]>([])
  const [cancel, setCancel] = useState(false); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false)
  const load = async () => {
    const { data } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', id!).single(); setTrip(data as Trip)
    setC((await seatCounts([id!]))[id!])
    const { data: r } = await sb.rpc('sn_host_requests'); setReqs(((r ?? []) as HReq[]).filter((x) => x.trip_id === id))
    const { data: p } = await sb.from('sn_payments').select('*').eq('trip_id', id!).order('created_at', { ascending: false }); setPays((p ?? []) as Pay[])
  }
  useEffect(() => { load() }, [id]) // eslint-disable-line
  if (!trip) return <Spinner />
  const l = seatsLeft(trip, c)
  const doCancel = async () => { setBusy(true); const { data, error } = await sb.rpc('sn_cancel_trip', { p_trip: trip.id, p_reason: reason }); setBusy(false); setCancel(false); if (error) toast('Something went wrong.'); else { toast(`Trip cancelled. ${data} paid travellers refunded in full.`); load() } }
  const publish = async () => { const { error } = await sb.from('sn_trips').update({ status: 'published' }).eq('id', trip.id); if (error) toast(error.message.includes('paid_needs_approved_host') ? 'Paid trips go live once you are approved.' : 'Something went wrong.'); else load() }
  return (
    <div>
      <Link to="/host/trips" className="muted text-sm">← Your trips</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="font-display text-3xl font-semibold">{trip.title}</h1><p className="muted">{fmtRange(trip.start_date, trip.end_date, lang)} · {trip.place?.name} · {label(trip.status)}</p></div>
        <div className="flex flex-wrap gap-2">
          {trip.status === 'draft' && <Button onClick={publish}>Publish</Button>}
          <Link to={`/app/trip/${trip.id}`} target="_blank"><Button variant="outline"><ExternalLink className="size-4" />Public page</Button></Link>
          {trip.status !== 'cancelled' && <Link to={`/host/trips/${trip.id}/edit`}><Button variant="outline">Edit</Button></Link>}
          <Link to={`/host/room/${trip.id}`}><Button variant="outline"><MessageSquare className="size-4" />Trip room</Button></Link>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Confirmed" value={c?.confirmed ?? 0} /><Stat label="Seats left" value={l.total} hint={trip.seats_women ? `${l.women} of ${trip.seats_women} women's seats left` : undefined} />
        <Stat label="Collected for you" value={inr(pays.reduce((a, p) => a + (p.status === 'captured' ? p.host_payout : 0), 0))} hint="Test mode" />
        <Stat label="Price" value={trip.kind === 'paid' ? inr(trip.price_per_head) : 'Free'} hint={trip.early_bird_price ? `Early bird ${inr(trip.early_bird_price)} for ${trip.early_bird_seats}` : undefined} />
      </div>
      <h2 className="mt-8 text-lg font-semibold">Travellers</h2>
      <div className="card mt-3 px-4"><RequestList rows={reqs} onChange={load} compact /></div>
      {pays.length > 0 && <><h2 className="mt-8 text-lg font-semibold">Payments</h2><PayTable rows={pays} /></>}
      {trip.status !== 'cancelled' && trip.end_date >= todayIST() && <div className="mt-10 rounded-2xl border border-red-200 p-4 dark:border-red-900">
        <h3 className="font-semibold text-red-700">Cancel this trip</h3><p className="muted text-sm">Everyone who paid gets a full refund, including the Sanchaari fee. Cancelling hurts your host rating, so use it only when you must.</p>
        <Button variant="danger" className="mt-3" onClick={() => setCancel(true)}>Cancel trip</Button></div>}
      <Sheet open={cancel} onClose={() => setCancel(false)} title="Cancel trip and refund everyone?">
        <Field label="Reason (travellers will see this)"><textarea className="field min-h-20" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="mt-4 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => setCancel(false)}>Keep trip</Button><Button variant="danger" className="flex-1" busy={busy} onClick={doCancel}>Cancel and refund</Button></div>
      </Sheet>
    </div>
  )
}

function PayTable({ rows }: { rows: Pay[] }) {
  const { lang } = useT()
  return <div className="card mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="muted text-left text-xs uppercase"><tr><th className="p-3">Date</th><th className="p-3">Paid</th><th className="p-3">Trip price</th><th className="p-3">Fee</th><th className="p-3">Margin</th><th className="p-3">Your payout</th><th className="p-3">Status</th></tr></thead>
    <tbody className="divide-y hairline">{rows.map((p) => <tr key={p.id}><td className="p-3">{fmtDate(p.created_at, lang)}</td><td className="p-3">{inr(p.amount)}</td><td className="p-3">{inr(p.trip_amount)}</td><td className="p-3">{inr(p.fee)}</td><td className="p-3">{p.margin_pct}%</td><td className="p-3 font-semibold">{p.status === 'captured' ? inr(p.host_payout) : '—'}</td><td className="p-3">{label(p.status)}{p.refund_amount > 0 && ` (${inr(p.refund_amount)} back)`}</td></tr>)}</tbody></table></div>
}

export function HostPayouts() {
  const { me } = useAuth(); const [rows, setRows] = useState<Pay[] | null>(null); const [s, setS] = useState<Summary | null>(null)
  useEffect(() => { if (me) { sb.from('sn_payments').select('*').eq('host_id', me.profile.id).order('created_at', { ascending: false }).then(({ data }) => setRows((data ?? []) as Pay[])); sb.rpc('sn_host_summary').then(({ data }) => setS(data as Summary)) } }, [me?.profile.id]) // eslint-disable-line
  return <div><h1 className="font-display text-3xl font-semibold">Payouts</h1>
    <p className="muted">Travellers pay Sanchaari. Your share is released after each trip starts. Your margin is agreed with the Sanchaari team.</p>
    <p className="mt-3 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900">Test mode. No real money has moved. Bank payouts start once Sanchaari's payment account is live.</p>
    {s && <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3"><Stat label="Trip sales" value={inr(s.gross)} /><Stat label="Sanchaari margin" value={`${s.margin_pct}%`} /><Stat label="Your payout" value={inr(s.payout)} /></div>}
    {!rows ? <Spinner /> : rows.length === 0 ? <Empty text="No payments yet." /> : <PayTable rows={rows} />}</div>
}
