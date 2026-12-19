import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { Gauge, UsersRound, Ticket, Flag, Image, Wallet, Settings, LogOut, Search, ShieldAlert, Phone } from 'lucide-react'
import { sb, TRIP_SELECT, POST_SELECT, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtRange, img, inr } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { Button, Empty, Field, Seg, Sheet, Spinner, useToast } from '../../components/ui'

export function AdminLayout() {
  const { me, loading, signOut } = useAuth(); const nav = useNavigate()
  if (loading) return <Spinner className="py-24" />
  if (!me || !me.is_admin) return <Navigate to="/admin/login" replace />
  const items = [
    { to: '/admin', icon: Gauge, l: 'Overview', end: true }, { to: '/admin/hosts', icon: UsersRound, l: 'Hosts' }, { to: '/admin/trips', icon: Ticket, l: 'Trips' },
    { to: '/admin/reports', icon: Flag, l: 'Reports' }, { to: '/admin/content', icon: Image, l: 'Posts' }, { to: '/admin/review', icon: ShieldAlert, l: 'Tips and alerts' }, { to: '/admin/users', icon: Search, l: 'Users' },
    { to: '/admin/payments', icon: Wallet, l: 'Payments' }, { to: '/admin/settings', icon: Settings, l: 'Settings' },
  ]
  return (
    <div className="min-h-dvh bg-sand-100/50 dark:bg-night-950 lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r hairline bg-white p-5 dark:bg-night-900 lg:flex">
        <Logo to="/admin" /><span className="mt-1 text-xs font-bold uppercase tracking-widest text-red-600">Admin</span>
        <nav className="mt-8 flex flex-col gap-1">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-teal-800 text-white' : 'hover:bg-sand-100 dark:hover:bg-night-800'}`}><i.icon className="size-4" />{i.l}</NavLink>)}</nav>
        <button onClick={async () => { await signOut(); nav('/admin/login') }} className="mt-auto flex items-center gap-2 text-sm"><LogOut className="size-4" />Log out</button>
      </aside>
      <div className="min-w-0 flex-1">
        <nav className="no-scrollbar sticky top-0 z-30 flex gap-1 overflow-x-auto border-b hairline bg-white p-2 dark:bg-night-900 lg:hidden">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${isActive ? 'bg-teal-800 text-white' : ''}`}><i.icon className="size-4" />{i.l}</NavLink>)}</nav>
        <main className="mx-auto max-w-6xl p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

const H = ({ children, sub }: { children: ReactNode; sub?: string }) => <div className="mb-5"><h1 className="text-2xl font-bold">{children}</h1>{sub && <p className="muted text-sm">{sub}</p>}</div>
const Card = ({ label, value, to }: { label: string; value: ReactNode; to?: string }) => { const c = <div className="card p-4"><div className="muted text-xs font-semibold uppercase">{label}</div><div className="mt-1 text-2xl font-bold">{value}</div></div>; return to ? <Link to={to}>{c}</Link> : c }
const Pill = ({ s }: { s: string }) => <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${['approved', 'published', 'captured', 'actioned', 'confirmed'].includes(s) ? 'bg-teal-50 text-teal-800' : ['pending', 'open', 'draft'].includes(s) ? 'bg-marigold-100 text-marigold-600' : ['rejected', 'suspended', 'cancelled', 'refunded'].includes(s) ? 'bg-red-50 text-red-700' : 'bg-sand-100 text-ink-500'}`}>{s}</span>

type Ov = Record<string, number> & { settings: { platform_fee_per_seat: number; default_host_margin_pct: number; payments_mode: string; demo_logins: boolean } }
export function AdminOverview() {
  const [o, setO] = useState<Ov | null>(null)
  useEffect(() => { sb.rpc('sn_admin_overview').then(({ data }) => setO(data as Ov)) }, [])
  if (!o) return <Spinner />
  return <div><H sub={`Payments are in ${o.settings.payments_mode} mode. Platform fee ${inr(o.settings.platform_fee_per_seat)} per seat, default host margin ${o.settings.default_host_margin_pct}%.`}>Overview</H>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Card label="Travellers" value={o.travellers} to="/admin/users" /><Card label="Approved hosts" value={o.hosts} to="/admin/hosts" /><Card label="Hosts waiting" value={o.hosts_pending} to="/admin/hosts" /><Card label="Open reports" value={o.reports_open} to="/admin/reports" />
      <Card label="Live trips" value={o.trips_live} to="/admin/trips" /><Card label="Seats confirmed" value={o.bookings} /><Card label="Posts" value={o.posts} to="/admin/content" /><Card label="Sign-ups, 7 days" value={o.signups_7d} />
      <Card label="Collected (net)" value={inr(o.collected)} to="/admin/payments" /><Card label="Platform fees" value={inr(o.fees)} /><Card label="Host margin earned" value={inr(o.margin)} /><Card label="Refunded" value={inr(o.refunded)} />
    </div></div>
}

type AH = { id: string; handle: string; name: string; email: string; status: string; brand_name: string; instagram: string; phone: string; city: string; experience: string; margin_pct: number | null; admin_note: string; applied_at: string; trips: number; is_sample: boolean }
export function AdminHosts() {
  const toast = useToast(); const { lang } = useT()
  const [rows, setRows] = useState<AH[] | null>(null); const [edit, setEdit] = useState<AH | null>(null); const [m, setM] = useState(''); const [note, setNote] = useState('')
  const load = () => sb.rpc('sn_admin_hosts').then(({ data }) => setRows((data ?? []) as AH[]))
  useEffect(() => { load() }, [])
  const set = async (h: AH, status: string | null) => {
    const { error } = await sb.rpc('sn_admin_set_host', { p_host: h.id, p_status: status, p_margin: m === '' ? null : Number(m), p_note: note })
    if (error) toast(error.message); else { toast('Saved'); setEdit(null); load() }
  }
  return <div><H sub="Approve hosts before they can list paid trips. Set each host's margin after you agree it with them. Empty margin uses the default.">Hosts</H>
    {!rows ? <Spinner /> : rows.length === 0 ? <Empty text="No host applications yet." /> : <div className="card divide-y hairline">{rows.map((h) => (
      <div key={h.id} className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1"><div className="flex items-center gap-2 font-semibold">{h.brand_name || h.name} <Pill s={h.status} />{h.is_sample && <span className="muted text-xs">sample</span>}</div>
          <div className="muted text-sm">@{h.handle} · {h.email} · {h.phone || 'no phone'} · {h.city} · {h.instagram}</div>
          {h.experience && <p className="mt-1 line-clamp-2 text-sm">{h.experience}</p>}
          <div className="muted text-xs">Applied {fmtDate(h.applied_at, lang)} · {h.trips} trips · margin {h.margin_pct ?? 'default'}%</div></div>
        <Button size="sm" variant="outline" onClick={() => { setEdit(h); setM(h.margin_pct?.toString() ?? ''); setNote(h.admin_note) }}>Review</Button>
      </div>))}</div>}
    <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.brand_name}>
      {edit && <div className="space-y-4">
        <p className="text-sm">{edit.experience || 'No experience written.'}</p>
        <Field label="Sanchaari margin for this host (%)" hint="Taken from the trip price. The traveller's platform fee is separate."><input className="field" type="number" min={0} max={100} step={0.5} value={m} onChange={(e) => setM(e.target.value)} placeholder="Default" /></Field>
        <Field label="Note to host"><textarea className="field" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="flex flex-wrap gap-2"><Button onClick={() => set(edit, 'approved')}>Approve</Button><Button variant="outline" onClick={() => set(edit, null)}>Save margin only</Button><Button variant="outline" onClick={() => set(edit, 'rejected')}>Reject</Button><Button variant="danger" onClick={() => set(edit, 'suspended')}>Suspend</Button></div>
      </div>}
    </Sheet></div>
}

export function AdminTrips() {
  const { lang } = useT(); const toast = useToast()
  const [rows, setRows] = useState<Trip[] | null>(null); const [f, setF] = useState<'all' | 'published' | 'draft' | 'cancelled'>('published')
  const load = () => { let q = sb.from('sn_trips').select(TRIP_SELECT).order('start_date', { ascending: false }).limit(300); if (f !== 'all') q = q.eq('status', f); q.then(({ data }) => setRows((data ?? []) as Trip[])) }
  useEffect(load, [f]) // eslint-disable-line
  const cancel = async (t: Trip) => { const r = prompt(`Cancel "${t.title}" and refund everyone? Reason:`); if (r === null) return; const { data, error } = await sb.rpc('sn_cancel_trip', { p_trip: t.id, p_reason: r || 'Cancelled by Sanchaari' }); if (error) toast(error.message); else { toast(`Cancelled. ${data} refunds.`); load() } }
  return <div><H>Trips</H><div className="mb-4 max-w-md"><Seg value={f} onChange={setF} options={[{ v: 'published', l: 'Live' }, { v: 'draft', l: 'Drafts' }, { v: 'cancelled', l: 'Cancelled' }, { v: 'all', l: 'All' }]} /></div>
    {!rows ? <Spinner /> : <div className="card divide-y hairline">{rows.map((t) => <div key={t.id} className="flex flex-wrap items-center gap-3 p-4">
      <img src={img(t.cover_url || t.place?.photo_url, 200)} alt="" className="size-14 rounded-lg object-cover" />
      <div className="min-w-0 flex-1"><Link to={`/app/trip/${t.id}`} target="_blank" className="font-semibold">{t.title}</Link><div className="muted text-sm">{fmtRange(t.start_date, t.end_date, lang)} · {t.host?.name} · {t.kind === 'paid' ? inr(t.price_per_head) : 'Free'} · {t.seats_total} seats{t.is_sample ? ' · sample' : ''}</div></div>
      <Pill s={t.status} />{t.status === 'published' && <Button size="sm" variant="outline" onClick={() => cancel(t)}>Cancel and refund</Button>}
    </div>)}</div>}</div>
}

type AR = { id: string; target_type: string; target_id: string; reason: string; details: string; status: string; created_at: string; reporter_handle: string; target_label: string; target_owner: string | null }
export function AdminReports() {
  const { lang, t } = useT(); const toast = useToast()
  const [rows, setRows] = useState<AR[] | null>(null)
  const load = () => sb.rpc('sn_admin_reports').then(({ data }) => setRows((data ?? []) as AR[]))
  useEffect(() => { load() }, [])
  const act = async (r: AR, what: 'dismiss' | 'remove' | 'suspend' | 'done') => {
    if (what === 'remove') { const fn = r.target_type === 'comment' ? sb.rpc('sn_admin_remove_comment', { p_comment: r.target_id }) : sb.rpc('sn_admin_remove_post', { p_post: r.target_id, p_remove: true }); const { error } = await fn; if (error) { toast(error.message); return } }
    if (what === 'suspend' && r.target_owner) { const { error } = await sb.rpc('sn_admin_suspend', { p_user: r.target_owner, p_suspend: true }); if (error) { toast(error.message); return } }
    await sb.rpc('sn_admin_handle_report', { p_report: r.id, p_status: what === 'dismiss' ? 'dismissed' : 'actioned' }); toast('Done'); load()
  }
  const link = (r: AR) => r.target_type === 'post' ? `/app/p/${r.target_id}` : r.target_type === 'trip' ? `/app/trip/${r.target_id}` : r.target_type === 'profile' ? `/app/u/${r.target_label.replace('@', '')}` : '#'
  return <div><H sub="Every report gets a look. Remove content that breaks the rules and suspend repeat offenders.">Reports</H>
    {!rows ? <Spinner /> : rows.length === 0 ? <Empty text="No reports. All quiet." /> : <div className="card divide-y hairline">{rows.map((r) => <div key={r.id} className="flex flex-wrap items-center gap-3 p-4">
      <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><Pill s={r.status} /><span className="text-xs font-bold uppercase">{r.target_type}</span><span className="font-semibold">{t(r.reason)}</span></div>
        <Link to={link(r)} target="_blank" className="mt-1 block truncate text-sm underline">{r.target_label}</Link>
        {r.details && <p className="text-sm">“{r.details}”</p>}<div className="muted text-xs">by @{r.reporter_handle} · {fmtDate(r.created_at, lang, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div></div>
      {r.status === 'open' && <div className="flex flex-wrap gap-2">
        {['post', 'comment'].includes(r.target_type) && <Button size="sm" variant="outline" onClick={() => act(r, 'remove')}>Remove</Button>}
        {r.target_owner && <Button size="sm" variant="danger" onClick={() => act(r, 'suspend')}>Suspend owner</Button>}
        <Button size="sm" variant="outline" onClick={() => act(r, 'done')}>Mark handled</Button><Button size="sm" variant="ghost" onClick={() => act(r, 'dismiss')}>Dismiss</Button></div>}
    </div>)}</div>}</div>
}

export function AdminContent() {
  const { lang } = useT(); const toast = useToast()
  const [rows, setRows] = useState<Post[] | null>(null)
  const load = () => sb.from('sn_posts').select(POST_SELECT).order('created_at', { ascending: false }).limit(120).then(({ data }) => setRows((data ?? []) as Post[]))
  useEffect(() => { load() }, [])
  const flip = async (p: Post) => { const { error } = await sb.rpc('sn_admin_remove_post', { p_post: p.id, p_remove: !p.removed_at }); if (error) toast(error.message); else load() }
  return <div><H>Posts</H>{!rows ? <Spinner /> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{rows.map((p) => <div key={p.id} className={`card overflow-hidden ${p.removed_at ? 'opacity-50' : ''}`}>
    <Link to={`/app/p/${p.id}`} target="_blank"><img src={img(p.media[0]?.url, 400)} alt="" className="aspect-square w-full object-cover" /></Link>
    <div className="p-2.5"><div className="truncate text-sm font-semibold">{p.author?.name}</div><p className="muted line-clamp-2 text-xs">{p.caption}</p><div className="mt-2 flex items-center justify-between"><span className="muted text-[11px]">{fmtDate(p.created_at, lang)}</span><Button size="sm" variant={p.removed_at ? 'outline' : 'danger'} onClick={() => flip(p)}>{p.removed_at ? 'Restore' : 'Remove'}</Button></div></div>
  </div>)}</div>}</div>
}

type AU = { id: string; handle: string; name: string; email: string; account_type: string; home_city: string; suspended: boolean; is_sample: boolean; created_at: string; posts: number; reports: number }
export function AdminUsers() {
  const { lang } = useT(); const toast = useToast()
  const [q, setQ] = useState(''); const [rows, setRows] = useState<AU[] | null>(null)
  const load = () => sb.rpc('sn_admin_users', { p_q: q }).then(({ data }) => setRows((data ?? []) as AU[]))
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h) }, [q]) // eslint-disable-line
  const flip = async (u: AU) => { const { error } = await sb.rpc('sn_admin_suspend', { p_user: u.id, p_suspend: !u.suspended }); if (error) toast(error.message); else load() }
  return <div><H>Users</H><input className="field mb-4 max-w-md" placeholder="Search name, username or email" value={q} onChange={(e) => setQ(e.target.value)} />
    {!rows ? <Spinner /> : <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="muted text-left text-xs uppercase"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Type</th><th className="p-3">City</th><th className="p-3">Joined</th><th className="p-3">Posts</th><th className="p-3">Reports</th><th className="p-3"></th></tr></thead>
      <tbody className="divide-y hairline">{rows.map((u) => <tr key={u.id} className={u.suspended ? 'opacity-60' : ''}><td className="p-3"><Link to={`/app/u/${u.handle}`} target="_blank" className="font-semibold">{u.name || u.handle}</Link>{u.is_sample && <span className="muted ml-1 text-[10px]">sample</span>}</td><td className="p-3">{u.email}</td><td className="p-3">{u.account_type}</td><td className="p-3">{u.home_city}</td><td className="p-3">{fmtDate(u.created_at, lang)}</td><td className="p-3">{u.posts}</td><td className="p-3">{u.reports}</td>
        <td className="p-3">{u.account_type !== 'admin' && <Button size="sm" variant={u.suspended ? 'outline' : 'danger'} onClick={() => flip(u)}>{u.suspended ? 'Unsuspend' : 'Suspend'}</Button>}</td></tr>)}</tbody></table></div>}</div>
}

type AP = { id: string; created_at: string; trip_title: string; traveller: string; host: string; amount: number; trip_amount: number; fee: number; margin_pct: number; host_payout: number; status: string; refund_amount: number; refund_reason: string | null; mode: string; provider_ref: string }
export function AdminPayments() {
  const { lang } = useT(); const [rows, setRows] = useState<AP[] | null>(null)
  useEffect(() => { sb.rpc('sn_admin_payments').then(({ data }) => setRows((data ?? []) as AP[])) }, [])
  const sum = (k: keyof AP) => (rows ?? []).reduce((a, r) => a + Number(r[k] ?? 0), 0)
  return <div><H sub="Travellers pay Sanchaari. Host payouts are the trip price minus the host's margin. The platform fee stays with Sanchaari unless the host cancels.">Payments</H>
    <p className="mb-4 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900">Test mode. These are simulated payments. Going live needs a Razorpay account with business KYC; then the checkout switches from test to real.</p>
    {!rows ? <Spinner /> : rows.length === 0 ? <Empty text="No payments yet." /> : <>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4"><Card label="Collected" value={inr(sum('amount'))} /><Card label="Refunded" value={inr(sum('refund_amount'))} /><Card label="Fees" value={inr(rows.filter((r) => r.status !== 'refunded').reduce((a, r) => a + r.fee, 0))} /><Card label="Owed to hosts" value={inr(rows.filter((r) => r.status === 'captured').reduce((a, r) => a + r.host_payout, 0))} /></div>
      <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="muted text-left text-xs uppercase"><tr><th className="p-3">Date</th><th className="p-3">Trip</th><th className="p-3">Traveller</th><th className="p-3">Host</th><th className="p-3">Paid</th><th className="p-3">Fee</th><th className="p-3">Margin</th><th className="p-3">Host payout</th><th className="p-3">Status</th><th className="p-3">Ref</th></tr></thead>
        <tbody className="divide-y hairline">{rows.map((r) => <tr key={r.id}><td className="p-3">{fmtDate(r.created_at, lang)}</td><td className="p-3">{r.trip_title}</td><td className="p-3">{r.traveller}</td><td className="p-3">{r.host}</td><td className="p-3">{inr(r.amount)}</td><td className="p-3">{inr(r.fee)}</td><td className="p-3">{r.margin_pct}%</td><td className="p-3">{inr(r.host_payout)}</td><td className="p-3"><Pill s={r.status} />{r.refund_amount > 0 && <div className="muted text-xs">{inr(r.refund_amount)} back</div>}</td><td className="muted p-3 font-mono text-xs">{r.provider_ref}</td></tr>)}</tbody></table></div>
    </>}</div>
}

type Mod = { tips: { id: string; kind: string; title: string; body: string; contact_name: string | null; contact_phone: string | null; contact_consent: boolean; place: string; author: string; handle: string; created_at: string }[]; alerts: { id: string; kind: string; title: string; body: string; place: string | null; author: string | null; handle: string | null; created_at: string }[] }
export function AdminReview() {
  const toast = useToast()
  const [m, setM] = useState<Mod | null>(null)
  const load = () => sb.rpc('sn_admin_moderation').then(({ data }) => setM(data as Mod))
  useEffect(() => { load() }, [])
  const act = async (kind: 'tip' | 'alert', id: string, ok: boolean) => { const { error } = await sb.rpc('sn_admin_moderate', { p_kind: kind, p_id: id, p_approve: ok }); if (error) toast(error.message); else load() }
  if (!m) return <Spinner />
  const row = (kind: 'tip' | 'alert', x: { id: string; kind: string; title: string; body: string; place: string | null; author: string | null; handle: string | null; created_at: string }, extra?: ReactNode) => (
    <div key={x.id} className="card p-4">
      <div className="flex items-center gap-2 text-xs"><span className="rounded-full bg-sand-100 px-2 py-0.5 font-bold uppercase dark:bg-night-800">{kind} · {x.kind}</span><span className="muted">{x.place ?? 'no place'} · {x.author ? `${x.author} (@${x.handle})` : 'admin'} · {fmtDate(x.created_at, 'en')}</span></div>
      <div className="mt-2 font-semibold">{x.title}</div><p className="mt-1 text-sm">{x.body}</p>{extra}
      <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => act(kind, x.id, true)}>Approve</Button><Button size="sm" variant="outline" onClick={() => act(kind, x.id, false)}>Reject</Button></div>
    </div>)
  return <div className="max-w-2xl"><H>Tips and alerts to review</H>
    <p className="muted mb-4 text-sm">Nothing travellers send appears in the app until it is approved here. Check scam claims before approving, and approve a phone number only when the person has agreed to share it.</p>
    {m.tips.length + m.alerts.length === 0 ? <Empty text="Nothing waiting for review." /> : <div className="space-y-3">
      {m.alerts.map((a) => row('alert', a))}
      {m.tips.map((x) => row('tip', x, x.kind === 'contact' ? <p className="mt-2 flex items-center gap-2 rounded-lg bg-sand-100 px-3 py-2 text-sm dark:bg-night-800"><Phone className="size-4" />{x.contact_name} {x.contact_phone ?? ''} · {x.contact_consent ? 'consent given' : 'no consent'}</p> : undefined))}
    </div>}
  </div>
}

export function AdminSettings() {
  const toast = useToast()
  const [demo, setDemo] = useState<boolean | null>(null)
  useEffect(() => { sb.from('sn_settings').select('show_demo').eq('id', 1).maybeSingle().then(({ data }) => setDemo((data as { show_demo: boolean } | null)?.show_demo ?? true)) }, [])
  const [s, setS] = useState<{ platform_fee_per_seat: number; default_host_margin_pct: number; payments_mode: string; demo_logins: boolean } | null>(null)
  useEffect(() => { sb.rpc('sn_admin_overview').then(({ data }) => setS((data as Ov).settings)) }, [])
  if (!s) return <Spinner />
  const save = async () => { const { error } = await sb.rpc('sn_admin_settings', { p_fee: s.platform_fee_per_seat, p_margin: s.default_host_margin_pct, p_mode: s.payments_mode, p_demo: s.demo_logins }); toast(error ? error.message : 'Saved') }
  return <div className="max-w-lg"><H>Settings</H><div className="card space-y-5 p-5">
    <Field label="Platform fee per seat (₹)" hint="Paid by the traveller on top of the trip price. Applies to new approvals."><input className="field" type="number" min={0} value={s.platform_fee_per_seat} onChange={(e) => setS({ ...s, platform_fee_per_seat: Number(e.target.value) })} /></Field>
    <Field label="Default host margin (%)" hint="Used for hosts without their own agreed margin."><input className="field" type="number" min={0} max={100} step={0.5} value={s.default_host_margin_pct} onChange={(e) => setS({ ...s, default_host_margin_pct: Number(e.target.value) })} /></Field>
    <div><span className="label">Payments</span><Seg value={s.payments_mode} onChange={(v) => (v === 'live' ? toast('Live payments need Razorpay with business KYC first.') : setS({ ...s, payments_mode: v }))} options={[{ v: 'test', l: 'Test' }, { v: 'live', l: 'Live (needs Razorpay)' }]} /></div>
    <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-teal-800" checked={s.demo_logins} onChange={(e) => setS({ ...s, demo_logins: e.target.checked })} /><span><b>Demo logins</b><br /><span className="muted text-sm">Shows "Try the demo" buttons on the traveller and host login pages. Turn off before launch.</span></span></label>
    {demo !== null && <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-teal-800" checked={demo} onChange={async (e) => { const v = e.target.checked; setDemo(v); const { error } = await sb.rpc('sn_admin_show_demo', { p_show: v }); toast(error ? error.message : 'Saved') }} /><span><b>Demo content</b><br /><span className="muted text-sm">Shows the sample trips, people and posts used for investor demos. Turn this off before inviting real members.</span></span></label>}
    <Button onClick={save}>Save</Button></div></div>
}
