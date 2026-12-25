import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CircleCheck, Download, ExternalLink, Flag, Gauge, Image, Inbox, LogOut, Phone, Search, Settings, ShieldAlert, Ticket, UsersRound, Wallet } from 'lucide-react'
import { sb, TRIP_SELECT, POST_SELECT, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, fmtRange, img, inr } from '../../lib/format'
import { Logo } from '../../components/Logo'
import { Button, Field, Seg, Sheet, Shimmer, Spinner, useToast } from '../../components/ui'
import { AdminEmpty, CountUp, DataTable, Filters, Kpi, PageHead, SearchBox, StatusPill, type Col } from '../../components/admin/kit'

type Ov = Record<string, number> & { settings: { platform_fee_per_seat: number; default_host_margin_pct: number; payments_mode: string; demo_logins: boolean } }
const money = (n: number) => inr(Math.round(n))
const has = (q: string, ...xs: (string | null | undefined)[]) => { const s = q.trim().toLowerCase(); return !s || xs.some((x) => (x ?? '').toLowerCase().includes(s)) }
const count = <R,>(rows: R[] | null, f: (r: R) => boolean) => (rows ?? []).filter(f).length
const Loading = () => <div className="space-y-3">{[0, 1, 2].map((i) => <Shimmer key={i} className="h-20" />)}</div>

export function AdminLayout() {
  const { me, loading, signOut } = useAuth(); const nav = useNavigate(); const { t } = useT(); const loc = useLocation()
  const [o, setO] = useState<Ov | null>(null)
  const isAdmin = !!me?.is_admin
  useEffect(() => { if (isAdmin) sb.rpc('sn_admin_overview').then(({ data }) => setO(data as Ov)) }, [isAdmin, loc.pathname])
  if (loading) return <Spinner className="py-24" />
  if (!me || !me.is_admin) return <Navigate to="/admin/login" replace />
  const items: { to: string; icon: typeof Gauge; l: string; end?: boolean; n?: number }[] = [
    { to: '/admin', icon: Gauge, l: t('ad_nav_overview'), end: true }, { to: '/admin/hosts', icon: UsersRound, l: t('ad_nav_hosts'), n: o?.hosts_pending }, { to: '/admin/trips', icon: Ticket, l: t('ad_nav_trips') },
    { to: '/admin/reports', icon: Flag, l: t('ad_nav_reports'), n: o?.reports_open }, { to: '/admin/content', icon: Image, l: t('ad_nav_posts') }, { to: '/admin/review', icon: ShieldAlert, l: t('ad_nav_review') }, { to: '/admin/users', icon: Search, l: t('ad_nav_users') },
    { to: '/admin/payments', icon: Wallet, l: t('ad_nav_payments') }, { to: '/admin/settings', icon: Settings, l: t('ad_nav_settings') },
  ]
  const out = async () => { await signOut(); nav('/admin/login') }
  const badge = (n?: number, on?: boolean) => n ? <span className={`ml-auto rounded-full px-1.5 text-[11px] font-bold tabular-nums ${on ? 'bg-night-950 text-marigold-400' : 'bg-marigold-500 text-ink-900'}`}>{n}</span> : null
  const mode = o?.settings.payments_mode
  return (
    <div className="min-h-dvh bg-sand-100/50 dark:bg-night-950 lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r hairline bg-white p-5 dark:bg-night-900 lg:flex">
        <Logo to="/admin" /><span className="eyebrow mt-2 w-fit rounded-full bg-marigold-500 px-2 py-0.5 text-ink-900">{t('ad_console')}</span>
        <nav className="mt-8 flex flex-col gap-1">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-ink-900 text-sand-50 dark:bg-marigold-500 dark:text-ink-900' : 'text-ink-700 hover:bg-sand-100 dark:text-sand-100/75 dark:hover:bg-night-800'}`}>{({ isActive }) => <><i.icon className="size-4" />{i.l}{badge(i.n, isActive)}</>}</NavLink>)}</nav>
        <div className="mt-auto space-y-3">
          {mode && <div className="rounded-xl bg-marigold-500/10 px-3 py-2 text-xs"><span className="font-bold">{mode === 'test' ? t('ad_test_mode') : t('ad_live_mode')}</span><span className="muted block">{t('ad_mode_sub')}</span></div>}
          <div className="muted truncate text-xs">{me.profile.name || me.profile.handle}</div>
          <button onClick={out} className="flex items-center gap-2 text-sm font-semibold"><LogOut className="size-4" />{t('logout')}</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b hairline bg-white/90 backdrop-blur-xl dark:bg-night-900/90 lg:hidden">
          <div className="safe-t flex items-center justify-between px-4 pt-3"><div className="flex items-center gap-2"><Logo to="/admin" /><span className="eyebrow rounded-full bg-marigold-500 px-2 py-0.5 text-ink-900">{t('ad_console')}</span></div>
            <button onClick={out} aria-label={t('logout')} className="grid size-10 place-items-center rounded-full hover:bg-sand-100 dark:hover:bg-night-800"><LogOut className="size-5" /></button></div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto p-2">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-ink-900 text-sand-50 dark:bg-marigold-500 dark:text-ink-900' : 'text-ink-700 dark:text-sand-100/75'}`}>{({ isActive }) => <><i.icon className="size-4" />{i.l}{badge(i.n, isActive)}</>}</NavLink>)}</nav>
        </header>
        <main className="mx-auto max-w-6xl p-4 pb-16 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}

export function AdminOverview() {
  const { t } = useT()
  const [o, setO] = useState<Ov | null>(null); const [err, setErr] = useState(false)
  useEffect(() => { sb.rpc('sn_admin_overview').then(({ data, error }) => { if (error) setErr(true); else setO(data as Ov) }) }, [])
  if (err) return <AdminEmpty icon={<ShieldAlert className="size-6" />} title={t('something_wrong')} text={t('ad_load_fail')} action={<Button size="sm" variant="outline" onClick={() => location.reload()}>{t('ad_retry')}</Button>} />
  if (!o) return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Shimmer key={i} className="h-28" />)}</div>
  const todo = (o.hosts_pending ?? 0) + (o.reports_open ?? 0)
  const fees = Number(o.fees ?? 0), margin = Number(o.margin ?? 0), refunded = Number(o.refunded ?? 0), total = Math.max(1, fees + margin + refunded)
  return <div>
    <PageHead title={t('ad_nav_overview')} sub={t('ad_ov_sub', { mode: o.settings.payments_mode === 'test' ? t('ad_test_mode') : t('ad_live_mode'), fee: inr(o.settings.platform_fee_per_seat), margin: o.settings.default_host_margin_pct })} />
    <div className={`mb-6 flex flex-wrap items-center gap-3 rounded-3xl p-4 ${todo ? 'bg-marigold-500 text-ink-900' : 'bg-emerald-500/10'}`}>
      {todo ? <Inbox className="size-6" /> : <CircleCheck className="size-6 text-emerald-600 dark:text-emerald-400" />}
      <div className="min-w-0 flex-1"><div className="font-display text-[20px] leading-tight">{todo ? t('ad_todo', { n: todo }) : t('ad_clear')}</div><div className={`text-sm ${todo ? 'text-ink-900/75' : 'muted'}`}>{todo ? t('ad_todo_sub', { h: o.hosts_pending ?? 0, r: o.reports_open ?? 0 }) : t('ad_clear_sub')}</div></div>
      {o.hosts_pending > 0 && <Link to="/admin/hosts" className="rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-sand-50">{t('ad_review_hosts')}</Link>}
      {o.reports_open > 0 && <Link to="/admin/reports" className="rounded-xl bg-ink-900 px-3.5 py-2 text-sm font-bold text-sand-50">{t('ad_handle_reports')}</Link>}
    </div>
    <Section title={t('ad_s_people')}>
      <Kpi i={0} label={t('ad_k_travellers')} value={o.travellers} to="/admin/users" />
      <Kpi i={1} label={t('ad_k_hosts')} value={o.hosts} to="/admin/hosts" tone="good" />
      <Kpi i={2} label={t('ad_k_hosts_wait')} value={o.hosts_pending} to="/admin/hosts" tone="alert" />
      <Kpi i={3} label={t('ad_k_signups')} value={o.signups_7d} />
    </Section>
    <Section title={t('ad_s_activity')}>
      <Kpi i={4} label={t('ad_k_trips')} value={o.trips_live} to="/admin/trips" tone="good" />
      <Kpi i={5} label={t('ad_k_seats')} value={o.bookings} />
      <Kpi i={6} label={t('ad_k_posts')} value={o.posts} to="/admin/content" />
      <Kpi i={7} label={t('ad_k_reports')} value={o.reports_open} to="/admin/reports" tone="alert" />
    </Section>
    <Section title={t('ad_s_money')}>
      <Kpi i={8} label={t('ad_k_collected')} value={Number(o.collected ?? 0)} format={money} to="/admin/payments" tone="money" />
      <Kpi i={9} label={t('ad_k_fees')} value={fees} format={money} tone="money" />
      <Kpi i={10} label={t('ad_k_margin')} value={margin} format={money} tone="money" />
      <Kpi i={11} label={t('ad_k_refunded')} value={refunded} format={money} />
    </Section>
    {fees + margin + refunded > 0 && <div className="card mt-2 p-4">
      <div className="muted mb-3 text-[11px] font-bold uppercase tracking-[.14em]">{t('ad_split')}</div>
      <div className="flex h-3 overflow-hidden rounded-full bg-sand-100 dark:bg-white/[.06]">
        <span className="bg-marigold-500" style={{ width: `${(fees / total) * 100}%` }} /><span className="bg-teal-500" style={{ width: `${(margin / total) * 100}%` }} /><span className="bg-red-400" style={{ width: `${(refunded / total) * 100}%` }} />
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-sm">{[['bg-marigold-500', t('ad_k_fees'), fees], ['bg-teal-500', t('ad_k_margin'), margin], ['bg-red-400', t('ad_k_refunded'), refunded]].map(([c, l, v]) => <span key={l as string} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${c}`} />{l} <b className="tabular-nums"><CountUp value={v as number} format={money} /></b></span>)}</div>
    </div>}
  </div>
}
const Section = ({ title, children }: { title: string; children: ReactNode }) => <section className="mb-6"><h2 className="eyebrow muted mb-2.5">{title}</h2><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div></section>

type AH = { id: string; handle: string; name: string; email: string; status: string; brand_name: string; instagram: string; phone: string; city: string; experience: string; margin_pct: number | null; admin_note: string; applied_at: string; trips: number; is_sample: boolean }
export function AdminHosts() {
  const toast = useToast(); const { lang, t } = useT()
  const [rows, setRows] = useState<AH[] | null>(null); const [edit, setEdit] = useState<AH | null>(null); const [m, setM] = useState(''); const [note, setNote] = useState('')
  const [f, setF] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'suspended'>('all'); const [q, setQ] = useState(''); const [busy, setBusy] = useState(''); const [sure, setSure] = useState(false)
  const load = () => sb.rpc('sn_admin_hosts').then(({ data }) => { const r = (data ?? []) as AH[]; setRows(r); return r })
  useEffect(() => { load().then((r) => { if (r.some((h) => h.status === 'pending')) setF('pending') }) }, []) // eslint-disable-line
  const set = async (h: AH, status: string | null) => {
    if (status === 'suspended' && !sure) { setSure(true); return }
    const mv = m === '' ? null : Number(m)
    if (mv !== null && (Number.isNaN(mv) || mv < 0 || mv > 100)) { toast(t('ad_margin_bad')); return }
    setBusy(status ?? 'save')
    const { error } = await sb.rpc('sn_admin_set_host', { p_host: h.id, p_status: status, p_margin: mv, p_note: note })
    setBusy('')
    if (error) toast(error.message); else { toast(t('saved_ok')); setEdit(null); load() }
  }
  const shown = (rows ?? []).filter((h) => (f === 'all' || h.status === f) && has(q, h.name, h.brand_name, h.email, h.city, h.handle))
  const st = (s: string) => t('ad_st_' + s) === 'ad_st_' + s ? s : t('ad_st_' + s)
  return <div><PageHead title={t('ad_nav_hosts')} sub={t('ad_hosts_sub')} />
    <div className="mb-4 space-y-3"><SearchBox value={q} onChange={setQ} placeholder={t('ad_search_hosts')} clearLabel={t('ad_clear_search')} />
      <Filters value={f} onChange={setF} options={(['all', 'pending', 'approved', 'rejected', 'suspended'] as const).map((v) => ({ v, l: v === 'all' ? t('ad_all') : st(v), n: v === 'all' ? rows?.length ?? 0 : count(rows, (h) => h.status === v) }))} /></div>
    {!rows ? <Loading /> : shown.length === 0 ? <AdminEmpty icon={<UsersRound className="size-6" />} title={rows.length ? t('ad_none_match') : t('ad_hosts_none')} text={rows.length ? t('ad_none_match_sub') : undefined} /> : <div className="grid gap-3 md:grid-cols-2">{shown.map((h) => (
      <button key={h.id} type="button" onClick={() => { setEdit(h); setSure(false); setM(h.margin_pct?.toString() ?? ''); setNote(h.admin_note ?? '') }} className="card p-4 text-left transition hover:-translate-y-0.5">
        <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="truncate font-semibold">{h.brand_name || h.name}</div><div className="muted truncate text-sm">@{h.handle} · {h.city || t('ad_no_city')}</div></div><StatusPill s={h.status} label={st(h.status)} /></div>
        {h.experience && <p className="mt-2 line-clamp-2 text-sm">{h.experience}</p>}
        <div className="muted mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs"><span>{t('ad_applied', { d: fmtDate(h.applied_at, lang) })}</span><span>{t('ad_n_trips', { n: h.trips })}</span><span>{t('ad_margin_is', { m: h.margin_pct ?? t('ad_default') })}</span></div>
      </button>))}</div>}
    <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.brand_name || edit?.name}>
      {edit && <div className="space-y-4">
        <div className="flex items-center gap-2"><StatusPill s={edit.status} label={st(edit.status)} /><span className="muted text-sm">@{edit.handle}</span></div>
        <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-sand-100 p-3 text-sm dark:bg-white/[.04]">
          <div className="col-span-2 min-w-0"><dt className="muted text-xs">{t('email')}</dt><dd className="truncate font-medium">{edit.email}</dd></div>
          <div><dt className="muted text-xs">{t('ad_phone')}</dt><dd className="font-medium">{edit.phone ? <a className="underline" href={`tel:${edit.phone}`}>{edit.phone}</a> : t('ad_not_given')}</dd></div>
          <div><dt className="muted text-xs">{t('home_city')}</dt><dd className="font-medium">{edit.city || t('ad_not_given')}</dd></div>
          <div className="col-span-2 min-w-0"><dt className="muted text-xs">Instagram</dt><dd className="truncate font-medium">{edit.instagram ? (/^[\w.]+$/.test(edit.instagram.replace(/^@/, '')) ? <a className="inline-flex items-center gap-1 underline" target="_blank" rel="noopener noreferrer" href={`https://www.instagram.com/${edit.instagram.replace(/^@/, '')}/`}>@{edit.instagram.replace(/^@/, '')}<ExternalLink className="size-3" /></a> : edit.instagram) : t('ad_not_given')}</dd></div>
        </dl>
        <div><span className="label">{t('ad_experience')}</span><p className="text-sm">{edit.experience || t('ad_no_experience')}</p></div>
        <Field label={t('ad_margin_label')} hint={t('ad_margin_hint')}><input className="field" type="number" inputMode="decimal" min={0} max={100} step={0.5} value={m} onChange={(e) => setM(e.target.value)} placeholder={t('ad_default')} /></Field>
        <Field label={t('ad_note_label')}><textarea className="field min-h-20" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Button className="col-span-2" busy={busy === 'approved'} disabled={!!busy} onClick={() => set(edit, 'approved')}>{edit.status === 'approved' ? t('ad_save_approved') : t('ad_approve')}</Button>
          <Button variant="outline" busy={busy === 'save'} disabled={!!busy} onClick={() => set(edit, null)}>{t('ad_save_only')}</Button>
          <Button variant="outline" busy={busy === 'rejected'} disabled={!!busy} onClick={() => set(edit, 'rejected')}>{t('ad_reject')}</Button>
          <Button className="col-span-2" variant="danger" busy={busy === 'suspended'} disabled={!!busy} onClick={() => set(edit, 'suspended')}>{sure ? t('ad_suspend_sure') : t('ad_suspend')}</Button>
        </div>
      </div>}
    </Sheet></div>
}

export function AdminTrips() {
  const { lang, t } = useT(); const toast = useToast()
  const [rows, setRows] = useState<Trip[] | null>(null); const [f, setF] = useState<'all' | 'published' | 'draft' | 'completed' | 'cancelled'>('published'); const [q, setQ] = useState('')
  const [cx, setCx] = useState<Trip | null>(null); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false)
  const load = () => { setRows(null); let qq = sb.from('sn_trips').select(TRIP_SELECT).order('start_date', { ascending: false }).limit(300); if (f !== 'all') qq = qq.eq('status', f); qq.then(({ data }) => setRows((data ?? []) as Trip[])) }
  useEffect(load, [f]) // eslint-disable-line
  const cancel = async () => {
    if (!cx) return
    setBusy(true)
    const { data, error } = await sb.rpc('sn_cancel_trip', { p_trip: cx.id, p_reason: reason.trim() || 'Cancelled by Sanchaari' })
    setBusy(false)
    if (error) toast(error.message); else { toast(t('ad_cancelled_n', { n: Number(data ?? 0) })); setCx(null); load() }
  }
  const shown = (rows ?? []).filter((x) => has(q, x.title, x.host?.name, x.place?.name, x.start_city))
  const stl = (s: string) => ({ published: t('ad_f_live'), draft: t('ad_f_drafts'), completed: t('ad_f_done'), cancelled: t('ad_f_cancelled') } as Record<string, string>)[s] ?? s
  return <div><PageHead title={t('ad_nav_trips')} sub={t('ad_trips_sub')} />
    <div className="mb-4 space-y-3"><SearchBox value={q} onChange={setQ} placeholder={t('ad_search_trips')} clearLabel={t('ad_clear_search')} />
      <Filters value={f} onChange={setF} options={[{ v: 'published', l: t('ad_f_live') }, { v: 'draft', l: t('ad_f_drafts') }, { v: 'completed', l: t('ad_f_done') }, { v: 'cancelled', l: t('ad_f_cancelled') }, { v: 'all', l: t('ad_all') }]} /></div>
    {!rows ? <Loading /> : shown.length === 0 ? <AdminEmpty icon={<Ticket className="size-6" />} title={q ? t('ad_none_match') : t('ad_trips_none')} /> : <div className="space-y-3">{shown.map((x) => <div key={x.id} className="card flex flex-wrap items-center gap-3 p-3 sm:p-4">
      <img src={img(x.cover_url || x.place?.photo_url, 200)} alt="" loading="lazy" className="size-16 rounded-2xl object-cover" />
      <div className="min-w-0 flex-1"><Link to={`/app/trip/${x.id}`} target="_blank" className="inline-flex max-w-full items-center gap-1 font-semibold hover:underline"><span className="truncate">{x.title}</span><ExternalLink className="muted size-3.5 shrink-0" /></Link>
        <div className="muted text-sm">{fmtRange(x.start_date, x.end_date, lang)} · {x.host?.name}</div>
        <div className="muted text-sm">{x.kind === 'paid' ? inr(x.price_per_head) : t('ad_free')} · {t('ad_seats', { n: x.seats_total })}</div></div>
      <div className="flex items-center gap-2"><StatusPill s={x.status} label={stl(x.status)} />{x.status === 'published' && <Button size="sm" variant="outline" className="border-red-500/40 text-red-600 dark:text-red-400" onClick={() => { setCx(x); setReason('') }}>{t('ad_cancel_refund')}</Button>}</div>
    </div>)}</div>}
    <Sheet open={!!cx} onClose={() => setCx(null)} title={t('ad_cancel_title')}>
      {cx && <div className="space-y-4">
        <p className="text-sm">{t('ad_cancel_body', { title: cx.title })}</p>
        <Field label={t('ad_cancel_reason')} hint={t('ad_cancel_hint')}><textarea className="field min-h-20" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <div className="grid gap-2"><Button variant="danger" busy={busy} onClick={cancel}>{t('ad_cancel_go')}</Button><Button variant="ghost" onClick={() => setCx(null)}>{t('ad_keep_trip')}</Button></div>
      </div>}
    </Sheet>
  </div>
}

type AR = { id: string; target_type: string; target_id: string; reason: string; details: string; status: string; created_at: string; reporter_handle: string; target_label: string; target_owner: string | null }
export function AdminReports() {
  const { lang, t } = useT(); const toast = useToast()
  const [rows, setRows] = useState<AR[] | null>(null); const [f, setF] = useState<'open' | 'done' | 'all'>('open'); const [busy, setBusy] = useState(''); const [sure, setSure] = useState('')
  const load = () => sb.rpc('sn_admin_reports').then(({ data }) => setRows((data ?? []) as AR[]))
  useEffect(() => { load() }, [])
  const act = async (r: AR, what: 'dismiss' | 'remove' | 'suspend' | 'done') => {
    if (what === 'suspend' && sure !== r.id) { setSure(r.id); return }
    setBusy(r.id + what); setSure('')
    try {
      if (what === 'remove') { const fn = r.target_type === 'comment' ? sb.rpc('sn_admin_remove_comment', { p_comment: r.target_id }) : sb.rpc('sn_admin_remove_post', { p_post: r.target_id, p_remove: true }); const { error } = await fn; if (error) { toast(error.message); return } }
      if (what === 'suspend' && r.target_owner) { const { error } = await sb.rpc('sn_admin_suspend', { p_user: r.target_owner, p_suspend: true }); if (error) { toast(error.message); return } }
      const { error } = await sb.rpc('sn_admin_handle_report', { p_report: r.id, p_status: what === 'dismiss' ? 'dismissed' : 'actioned' })
      if (error) { toast(error.message); return }
      toast(t('ad_done')); load()
    } finally { setBusy('') }
  }
  const link = (r: AR) => r.target_type === 'post' ? `/app/p/${r.target_id}` : r.target_type === 'trip' ? `/app/trip/${r.target_id}` : r.target_type === 'profile' ? `/app/u/${r.target_label.replace('@', '')}` : null
  const shown = (rows ?? []).filter((r) => f === 'all' || (f === 'open' ? r.status === 'open' : r.status !== 'open'))
  return <div><PageHead title={t('ad_nav_reports')} sub={t('ad_reports_sub')} />
    <div className="mb-4"><Filters value={f} onChange={setF} options={[{ v: 'open', l: t('ad_f_open'), n: count(rows, (r) => r.status === 'open') }, { v: 'done', l: t('ad_f_handled'), n: count(rows, (r) => r.status !== 'open') }, { v: 'all', l: t('ad_all'), n: rows?.length ?? 0 }]} /></div>
    {!rows ? <Loading /> : shown.length === 0 ? <AdminEmpty icon={<CircleCheck className="size-6" />} title={f === 'open' ? t('ad_reports_none') : t('ad_none_match')} text={f === 'open' ? t('ad_reports_none_sub') : undefined} /> : <div className="space-y-3">{shown.map((r) => { const to = link(r); return <div key={r.id} className={`card p-4 ${r.status === 'open' ? 'border-l-4 !border-l-marigold-500' : ''}`}>
      <div className="flex flex-wrap items-center gap-2"><StatusPill s={r.status} label={t('ad_st_' + r.status) === 'ad_st_' + r.status ? r.status : t('ad_st_' + r.status)} /><span className="rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-bold uppercase dark:bg-white/[.07]">{r.target_type}</span><span className="font-semibold">{t(r.reason)}</span></div>
      {to ? <Link to={to} target="_blank" className="mt-2 inline-flex max-w-full items-center gap-1 text-sm font-medium underline"><span className="truncate">{r.target_label}</span><ExternalLink className="size-3.5 shrink-0" /></Link> : <p className="mt-2 truncate text-sm font-medium">{r.target_label}</p>}
      {r.details && <p className="mt-1 rounded-xl bg-sand-100 px-3 py-2 text-sm dark:bg-white/[.04]">“{r.details}”</p>}
      <div className="muted mt-2 text-xs">{t('ad_reported_by', { h: r.reporter_handle, d: fmtDate(r.created_at, lang, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })}</div>
      {r.status === 'open' && <div className="mt-3 flex flex-wrap gap-2 border-t hairline pt-3">
        {['post', 'comment'].includes(r.target_type) && <Button size="sm" variant="outline" busy={busy === r.id + 'remove'} disabled={!!busy} onClick={() => act(r, 'remove')}>{t('ad_remove')}</Button>}
        {r.target_owner && <Button size="sm" variant="danger" busy={busy === r.id + 'suspend'} disabled={!!busy} onClick={() => act(r, 'suspend')}>{sure === r.id ? t('ad_suspend_sure') : t('ad_suspend_owner')}</Button>}
        <Button size="sm" variant="outline" busy={busy === r.id + 'done'} disabled={!!busy} onClick={() => act(r, 'done')}>{t('ad_mark_handled')}</Button><Button size="sm" variant="ghost" busy={busy === r.id + 'dismiss'} disabled={!!busy} onClick={() => act(r, 'dismiss')}>{t('ad_dismiss')}</Button></div>}
    </div> })}</div>}</div>
}

export function AdminContent() {
  const { lang, t } = useT(); const toast = useToast()
  const [rows, setRows] = useState<Post[] | null>(null); const [f, setF] = useState<'all' | 'live' | 'removed'>('all'); const [q, setQ] = useState(''); const [busy, setBusy] = useState('')
  const load = () => sb.from('sn_posts').select(POST_SELECT).order('created_at', { ascending: false }).limit(120).then(({ data }) => setRows((data ?? []) as Post[]))
  useEffect(() => { load() }, [])
  const flip = async (p: Post) => { setBusy(p.id); const { error } = await sb.rpc('sn_admin_remove_post', { p_post: p.id, p_remove: !p.removed_at }); setBusy(''); if (error) toast(error.message); else { toast(p.removed_at ? t('ad_restored') : t('ad_removed')); load() } }
  const shown = (rows ?? []).filter((p) => (f === 'all' || (f === 'removed' ? !!p.removed_at : !p.removed_at)) && has(q, p.caption, p.author?.name, p.author?.handle))
  return <div><PageHead title={t('ad_nav_posts')} sub={t('ad_posts_sub')} />
    <div className="mb-4 space-y-3"><SearchBox value={q} onChange={setQ} placeholder={t('ad_search_posts')} clearLabel={t('ad_clear_search')} />
      <Filters value={f} onChange={setF} options={[{ v: 'all', l: t('ad_all'), n: rows?.length ?? 0 }, { v: 'live', l: t('ad_f_visible'), n: count(rows, (p) => !p.removed_at) }, { v: 'removed', l: t('ad_f_removed'), n: count(rows, (p) => !!p.removed_at) }]} /></div>
    {!rows ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{Array.from({ length: 8 }, (_, i) => <Shimmer key={i} className="aspect-[4/5]" />)}</div> : shown.length === 0 ? <AdminEmpty icon={<Image className="size-6" />} title={t('ad_none_match')} /> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{shown.map((p) => <div key={p.id} className="card overflow-hidden">
    <Link to={`/app/p/${p.id}`} target="_blank" className="relative block">{p.media[0]?.url ? <img src={img(p.media[0].url, 400)} alt="" loading="lazy" className={`aspect-square w-full object-cover ${p.removed_at ? 'grayscale opacity-50' : ''}`} /> : <div className="aspect-square w-full bg-sand-100 dark:bg-white/[.05]" />}{p.removed_at && <span className="absolute left-2 top-2"><StatusPill s="removed" label={t('ad_f_removed')} /></span>}</Link>
    <div className="p-2.5"><div className="truncate text-sm font-semibold">{p.author?.name}</div><p className="muted line-clamp-2 min-h-8 text-xs">{p.caption}</p><div className="mt-2 flex items-center justify-between gap-2"><span className="muted text-[11px]">{fmtDate(p.created_at, lang)}</span><Button size="sm" busy={busy === p.id} variant={p.removed_at ? 'outline' : 'danger'} onClick={() => flip(p)}>{p.removed_at ? t('ad_restore') : t('ad_remove')}</Button></div></div>
  </div>)}</div>}</div>
}

type AU = { id: string; handle: string; name: string; email: string; account_type: string; home_city: string; suspended: boolean; is_sample: boolean; created_at: string; posts: number; reports: number }
export function AdminUsers() {
  const { lang, t } = useT(); const toast = useToast()
  const [q, setQ] = useState(''); const [rows, setRows] = useState<AU[] | null>(null); const [f, setF] = useState<'all' | 'traveller' | 'host' | 'suspended'>('all'); const [busy, setBusy] = useState('')
  const load = () => sb.rpc('sn_admin_users', { p_q: q }).then(({ data }) => setRows((data ?? []) as AU[]))
  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h) }, [q]) // eslint-disable-line
  const flip = async (u: AU) => { setBusy(u.id); const { error } = await sb.rpc('sn_admin_suspend', { p_user: u.id, p_suspend: !u.suspended }); setBusy(''); if (error) toast(error.message); else { toast(u.suspended ? t('ad_unsuspended') : t('ad_suspended')); load() } }
  const shown = (rows ?? []).filter((u) => f === 'all' || (f === 'suspended' ? u.suspended : u.account_type === f))
  const cols: Col<AU>[] = [
    { k: 'name', l: t('name'), hideOnCard: true, cell: (u) => <Link to={`/app/u/${u.handle}`} target="_blank" className="font-semibold hover:underline">{u.name || u.handle}</Link> },
    { k: 'email', l: t('email'), cell: (u) => <span className="break-all">{u.email}</span> },
    { k: 'type', l: t('ad_type'), cell: (u) => <span className="capitalize">{u.account_type}</span> },
    { k: 'city', l: t('home_city'), cell: (u) => u.home_city || '·' },
    { k: 'joined', l: t('ad_joined'), cell: (u) => fmtDate(u.created_at, lang) },
    { k: 'posts', l: t('ad_k_posts'), right: true, cell: (u) => u.posts },
    { k: 'reports', l: t('ad_nav_reports'), right: true, cell: (u) => u.reports > 0 ? <span className="font-bold text-red-600 dark:text-red-400">{u.reports}</span> : 0 },
  ]
  return <div><PageHead title={t('ad_nav_users')} sub={t('ad_users_sub')} />
    <div className="mb-4 space-y-3"><SearchBox value={q} onChange={setQ} placeholder={t('ad_search_users')} clearLabel={t('ad_clear_search')} />
      <Filters value={f} onChange={setF} options={[{ v: 'all', l: t('ad_all'), n: rows?.length ?? 0 }, { v: 'traveller', l: t('ad_f_travellers'), n: count(rows, (u) => u.account_type === 'traveller') }, { v: 'host', l: t('ad_nav_hosts'), n: count(rows, (u) => u.account_type === 'host') }, { v: 'suspended', l: t('ad_st_suspended'), n: count(rows, (u) => u.suspended) }]} /></div>
    {!rows ? <Loading /> : shown.length === 0 ? <AdminEmpty icon={<Search className="size-6" />} title={t('ad_none_match')} text={q ? t('ad_none_match_sub') : undefined} /> :
      <DataTable rows={shown} cols={cols} rowKey={(u) => u.id} dim={(u) => u.suspended}
        title={(u) => <div className="flex items-center justify-between gap-2"><Link to={`/app/u/${u.handle}`} target="_blank" className="truncate hover:underline">{u.name || u.handle}</Link>{u.suspended && <StatusPill s="suspended" label={t('ad_st_suspended')} />}</div>}
        actions={(u) => u.account_type !== 'admin' ? <Button size="sm" busy={busy === u.id} variant={u.suspended ? 'outline' : 'danger'} onClick={() => flip(u)}>{u.suspended ? t('ad_unsuspend') : t('ad_suspend')}</Button> : <span className="muted text-xs">{t('ad_admin_acc')}</span>} />}
  </div>
}

type AP = { id: string; created_at: string; trip_title: string; traveller: string; host: string; amount: number; trip_amount: number; fee: number; margin_pct: number; host_payout: number; status: string; refund_amount: number; refund_reason: string | null; mode: string; provider_ref: string }
export function AdminPayments() {
  const { lang, t } = useT(); const [rows, setRows] = useState<AP[] | null>(null); const [f, setF] = useState('all')
  useEffect(() => { sb.rpc('sn_admin_payments').then(({ data }) => setRows((data ?? []) as AP[])) }, [])
  const sum = (k: keyof AP) => (rows ?? []).reduce((a, r) => a + Number(r[k] ?? 0), 0)
  const statuses = useMemo(() => [...new Set((rows ?? []).map((r) => r.status))], [rows])
  const shown = (rows ?? []).filter((r) => f === 'all' || r.status === f)
  const csv = () => {
    const head = ['date', 'trip', 'traveller', 'host', 'paid', 'fee', 'margin_pct', 'host_payout', 'status', 'refund', 'mode', 'ref']
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const body = shown.map((r) => [r.created_at, r.trip_title, r.traveller, r.host, r.amount, r.fee, r.margin_pct, r.host_payout, r.status, r.refund_amount, r.mode, r.provider_ref].map(esc).join(','))
    const url = URL.createObjectURL(new Blob([[head.join(','), ...body].join('\n')], { type: 'text/csv' }))
    const a = document.createElement('a'); a.href = url; a.download = `sanchaari-payments-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const cols: Col<AP>[] = [
    { k: 'date', l: t('ad_date'), cell: (r) => fmtDate(r.created_at, lang) },
    { k: 'trip', l: t('ad_trip'), hideOnCard: true, cell: (r) => <span className="font-medium">{r.trip_title}</span> },
    { k: 'trav', l: t('ad_traveller'), cell: (r) => r.traveller },
    { k: 'host', l: t('ad_host'), cell: (r) => r.host },
    { k: 'paid', l: t('ad_paid'), right: true, cell: (r) => <b>{inr(r.amount)}</b> },
    { k: 'fee', l: t('ad_fee'), right: true, cell: (r) => inr(r.fee) },
    { k: 'margin', l: t('ad_margin'), right: true, cell: (r) => `${r.margin_pct}%` },
    { k: 'payout', l: t('ad_payout'), right: true, cell: (r) => inr(r.host_payout) },
    { k: 'status', l: t('ad_status'), cell: (r) => <div><StatusPill s={r.status} />{r.refund_amount > 0 && <div className="muted mt-0.5 text-xs">{t('ad_back', { a: inr(r.refund_amount) })}</div>}</div> },
    { k: 'ref', l: t('ad_ref'), cell: (r) => <span className="muted font-mono text-xs">{r.provider_ref}</span> },
  ]
  return <div><PageHead title={t('ad_nav_payments')} sub={t('ad_pay_sub')} right={rows && rows.length > 0 ? <Button size="sm" variant="outline" onClick={csv}><Download className="size-4" />{t('ad_csv')}</Button> : undefined} />
    <p className="mb-5 flex items-start gap-2 rounded-2xl bg-marigold-100 px-4 py-3 text-sm text-ink-900"><Wallet className="mt-0.5 size-4 shrink-0" />{t('ad_pay_test')}</p>
    {!rows ? <Loading /> : rows.length === 0 ? <AdminEmpty icon={<Wallet className="size-6" />} title={t('ad_pay_none')} text={t('ad_pay_none_sub')} /> : <>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4"><Kpi i={0} label={t('ad_k_collected')} value={sum('amount')} format={money} tone="money" /><Kpi i={1} label={t('ad_k_refunded')} value={sum('refund_amount')} format={money} /><Kpi i={2} label={t('ad_k_fees')} value={rows.filter((r) => r.status !== 'refunded').reduce((a, r) => a + r.fee, 0)} format={money} tone="money" /><Kpi i={3} label={t('ad_owed')} value={rows.filter((r) => r.status === 'captured').reduce((a, r) => a + r.host_payout, 0)} format={money} tone="alert" /></div>
      <div className="mb-4"><Filters value={f} onChange={setF} options={[{ v: 'all', l: t('ad_all'), n: rows.length }, ...statuses.map((s) => ({ v: s, l: s, n: count(rows, (r) => r.status === s) }))]} /></div>
      <DataTable rows={shown} cols={cols} rowKey={(r) => r.id} title={(r) => r.trip_title} />
    </>}</div>
}

type Mod = { tips: { id: string; kind: string; title: string; body: string; contact_name: string | null; contact_phone: string | null; contact_consent: boolean; place: string; author: string; handle: string; created_at: string }[]; alerts: { id: string; kind: string; title: string; body: string; place: string | null; author: string | null; handle: string | null; created_at: string }[] }
export function AdminReview() {
  const toast = useToast(); const { t, lang } = useT()
  const [m, setM] = useState<Mod | null>(null); const [f, setF] = useState<'all' | 'alert' | 'tip'>('all'); const [busy, setBusy] = useState('')
  const load = () => sb.rpc('sn_admin_moderation').then(({ data }) => setM((data as Mod) ?? { tips: [], alerts: [] }))
  useEffect(() => { load() }, [])
  const act = async (kind: 'tip' | 'alert', id: string, ok: boolean) => { setBusy(id + ok); const { error } = await sb.rpc('sn_admin_moderate', { p_kind: kind, p_id: id, p_approve: ok }); setBusy(''); if (error) toast(error.message); else { toast(ok ? t('ad_approved') : t('ad_rejected')); load() } }
  if (!m) return <Loading />
  const row = (kind: 'tip' | 'alert', x: { id: string; kind: string; title: string; body: string; place: string | null; author: string | null; handle: string | null; created_at: string }, extra?: ReactNode) => (
    <div key={x.id} className={`card border-l-4 p-4 ${kind === 'alert' ? '!border-l-red-500' : '!border-l-teal-500'}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs"><span className="rounded-full bg-sand-100 px-2 py-0.5 font-bold uppercase dark:bg-night-800">{kind === 'alert' ? t('ad_alert') : t('ad_tip')} · {x.kind}</span><span className="muted">{x.place ?? t('ad_no_place')} · {x.author ? `${x.author} (@${x.handle})` : t('ad_admin_acc')} · {fmtDate(x.created_at, lang)}</span></div>
      <div className="mt-2 font-semibold">{x.title}</div><p className="mt-1 text-sm">{x.body}</p>{extra}
      <div className="mt-3 flex gap-2"><Button size="sm" busy={busy === x.id + true} disabled={!!busy} onClick={() => act(kind, x.id, true)}>{t('ad_approve')}</Button><Button size="sm" variant="outline" busy={busy === x.id + false} disabled={!!busy} onClick={() => act(kind, x.id, false)}>{t('ad_reject')}</Button></div>
    </div>)
  const n = m.tips.length + m.alerts.length
  return <div className="max-w-2xl"><PageHead title={t('ad_review_title')} sub={t('ad_review_sub')} />
    {n > 0 && <div className="mb-4"><Filters value={f} onChange={setF} options={[{ v: 'all', l: t('ad_all'), n }, { v: 'alert', l: t('ad_alerts'), n: m.alerts.length }, { v: 'tip', l: t('ad_tips'), n: m.tips.length }]} /></div>}
    {n === 0 ? <AdminEmpty icon={<CircleCheck className="size-6" />} title={t('ad_review_none')} text={t('ad_review_none_sub')} /> : <div className="space-y-3">
      {f !== 'tip' && m.alerts.map((a) => row('alert', a))}
      {f !== 'alert' && m.tips.map((x) => row('tip', x, x.kind === 'contact' ? <p className={`mt-2 flex flex-wrap items-center gap-2 rounded-xl px-3 py-2 text-sm ${x.contact_consent ? 'bg-emerald-500/10' : 'bg-red-500/10'}`}><Phone className="size-4" />{x.contact_name} {x.contact_phone ?? ''} · <b>{x.contact_consent ? t('ad_consent_yes') : t('ad_consent_no')}</b></p> : undefined))}
    </div>}
  </div>
}

function Toggle({ on, onChange, label, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; sub: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center gap-4 text-left">
      <span className="min-w-0 flex-1"><b className="block">{label}</b><span className="muted text-sm">{sub}</span></span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-marigold-500' : 'bg-sand-200 dark:bg-white/15'}`}><span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${on ? 'left-6' : 'left-1'}`} /></span>
    </button>
  )
}

export function AdminSettings() {
  const toast = useToast(); const { t } = useT()
  const [demo, setDemo] = useState<boolean | null>(null)
  useEffect(() => { sb.from('sn_settings').select('show_demo').eq('id', 1).maybeSingle().then(({ data }) => setDemo((data as { show_demo: boolean } | null)?.show_demo ?? true)) }, [])
  type S = { platform_fee_per_seat: number; default_host_margin_pct: number; payments_mode: string; demo_logins: boolean }
  const [s, setS] = useState<S | null>(null); const [saved, setSaved] = useState<S | null>(null); const [busy, setBusy] = useState(false)
  useEffect(() => { sb.rpc('sn_admin_overview').then(({ data }) => { const v = (data as Ov | null)?.settings ?? null; setS(v); setSaved(v) }) }, [])
  if (!s) return <Loading />
  const dirty = JSON.stringify(s) !== JSON.stringify(saved)
  const bad = !(s.platform_fee_per_seat >= 0) || !(s.default_host_margin_pct >= 0 && s.default_host_margin_pct <= 100)
  const save = async () => { if (bad) { toast(t('ad_margin_bad')); return } setBusy(true); const { error } = await sb.rpc('sn_admin_settings', { p_fee: s.platform_fee_per_seat, p_margin: s.default_host_margin_pct, p_mode: s.payments_mode, p_demo: s.demo_logins }); setBusy(false); if (error) toast(error.message); else { setSaved(s); toast(t('saved_ok')) } }
  const ex = 5000, margin = Math.round(ex * s.default_host_margin_pct / 100)
  return <div className="max-w-xl"><PageHead title={t('ad_nav_settings')} sub={t('ad_set_sub')} />
    <div className="space-y-5">
      <div className="card space-y-5 p-5">
        <h2 className="eyebrow muted">{t('ad_set_money')}</h2>
        <Field label={t('ad_fee_label')} hint={t('ad_fee_hint')}><input className="field" type="number" inputMode="numeric" min={0} value={s.platform_fee_per_seat} onChange={(e) => setS({ ...s, platform_fee_per_seat: Number(e.target.value) })} /></Field>
        <Field label={t('ad_dmargin_label')} hint={t('ad_dmargin_hint')}><input className="field" type="number" inputMode="decimal" min={0} max={100} step={0.5} value={s.default_host_margin_pct} onChange={(e) => setS({ ...s, default_host_margin_pct: Number(e.target.value) })} /></Field>
        <div className="rounded-2xl bg-sand-100 p-3 text-sm dark:bg-white/[.04]">{t('ad_example', { price: inr(ex), fee: inr(s.platform_fee_per_seat || 0), total: inr(ex + (s.platform_fee_per_seat || 0)), margin: inr(margin), payout: inr(ex - margin) })}</div>
        <div><span className="label">{t('ad_nav_payments')}</span><Seg value={s.payments_mode} onChange={(v) => (v === 'live' ? toast(t('ad_live_need')) : setS({ ...s, payments_mode: v }))} options={[{ v: 'test', l: t('ad_test_mode') }, { v: 'live', l: t('ad_live_opt') }]} /></div>
      </div>
      <div className="card space-y-5 p-5">
        <h2 className="eyebrow muted">{t('ad_set_demo')}</h2>
        <Toggle on={s.demo_logins} onChange={(v) => setS({ ...s, demo_logins: v })} label={t('ad_demo_logins')} sub={t('ad_demo_logins_sub')} />
        {demo !== null && <Toggle on={demo} onChange={async (v) => { setDemo(v); const { error } = await sb.rpc('sn_admin_show_demo', { p_show: v }); if (error) { setDemo(!v); toast(error.message) } else toast(t('saved_ok')) }} label={t('ad_demo_content')} sub={t('ad_demo_content_sub')} />}
      </div>
      <div className="sticky bottom-4 flex items-center gap-3 rounded-2xl border hairline bg-white/90 p-3 backdrop-blur dark:bg-night-900/90">
        <span className="muted flex-1 text-sm">{dirty ? t('ad_unsaved') : t('ad_all_saved')}</span>
        {dirty && <Button variant="ghost" size="sm" onClick={() => setS(saved)}>{t('ad_undo')}</Button>}
        <Button size="sm" busy={busy} disabled={!dirty} onClick={save}>{t('save')}</Button>
      </div>
    </div></div>
}
