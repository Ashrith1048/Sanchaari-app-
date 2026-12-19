import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { TrainFront, Bus, Search, Plus, Inbox, ArrowRight, Check, X, Trash2 } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { addDays, fmtDate, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Field, Seg, Spinner, TopBar, useToast } from '../../components/ui'
import { CityInput } from '../../components/CityInput'

type Journey = { id: string; user_id: string; mode: 'train' | 'bus'; train_no: string | null; train_name: string | null; from_city: string; to_city: string; travel_date: string; note: string; person?: { id: string; handle: string; name: string; avatar_url: string | null } }
type Conn = { id: string; status: string; created_at: string; incoming: boolean; journey: Journey; person: { id: string; handle: string; name: string; avatar_url: string | null } }
const J_SELECT = '*, person:sn_profiles!sn_journeys_user_id_fkey(id,handle,name,avatar_url)'

export default function Connect() {
  const { t } = useT(); const { me } = useAuth()
  const [tab, setTab] = useState<'find' | 'post' | 'mine'>('find')
  if (!me) return <><TopBar title={t('nav_connect')} /><Empty text={t('guest_join')} action={<Link to="/app/login" className="font-semibold underline">{t('land_cta')}</Link>} /></>
  return (
    <div className="mx-auto max-w-xl pb-10">
      <TopBar title={t('nav_connect')} />
      <div className="px-4 pt-4">
        <div className="flex items-start gap-3"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><TrainFront className="size-6" /></span><div><h1 className="font-display text-[26px] leading-tight">{t('cn_title')}</h1><p className="muted mt-1 text-sm">{t('cn_sub')}</p></div></div>
        <div className="mt-4"><Seg value={tab} onChange={setTab} options={[{ v: 'find', l: t('cn_search') }, { v: 'post', l: t('cn_post') }, { v: 'mine', l: t('cn_requests') }]} /></div>
      </div>
      <div className="px-4 pt-4">{tab === 'find' ? <Find /> : tab === 'post' ? <PostJourney onDone={() => setTab('mine')} /> : <Mine />}</div>
    </div>
  )
}

function ModeSwitch({ mode, set }: { mode: 'train' | 'bus'; set: (m: 'train' | 'bus') => void }) {
  const { t } = useT()
  return <div className="grid grid-cols-2 gap-2">{(['train', 'bus'] as const).map((m) => { const I = m === 'train' ? TrainFront : Bus; return (
    <button key={m} type="button" onClick={() => set(m)} aria-pressed={mode === m} className={`flex h-12 items-center justify-center gap-2 rounded-2xl border text-[15px] font-bold transition ${mode === m ? 'border-transparent bg-ink-900 text-sand-50 dark:bg-white dark:text-ink-900' : 'hairline'}`}><I className="size-5" />{t('cn_' + m)}</button>) })}</div>
}

function Find() {
  const { t } = useT(); const { me } = useAuth()
  const [mode, setMode] = useState<'train' | 'bus'>('train')
  const [no, setNo] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [date, setDate] = useState('')
  const [list, setList] = useState<Journey[] | null>(null)
  const [sent, setSent] = useState<Set<string>>(new Set())
  useEffect(() => { sb.from('sn_connects').select('journey_id').eq('from_user', me!.profile.id).then(({ data }) => setSent(new Set((data ?? []).map((x) => x.journey_id)))) }, []) // eslint-disable-line
  async function search() {
    let q = sb.from('sn_journeys').select(J_SELECT).eq('mode', mode).gte('travel_date', todayIST()).order('travel_date').limit(50)
    if (mode === 'train' && no) q = q.eq('train_no', no)
    if (mode === 'bus' && from) q = q.ilike('from_city', from)
    if (mode === 'bus' && to) q = q.ilike('to_city', to)
    if (date) q = q.eq('travel_date', date)
    const { data } = await q
    setList(((data ?? []) as Journey[]).filter((j) => j.user_id !== me!.profile.id))
  }
  useEffect(() => { search() }, [mode]) // eslint-disable-line
  return (
    <div className="space-y-3">
      <ModeSwitch mode={mode} set={(m) => { setMode(m); setList(null) }} />
      {mode === 'train'
        ? <div className="grid grid-cols-2 gap-2"><Field label={t('cn_train_no')}><input className="field font-mono" inputMode="numeric" maxLength={5} placeholder="12627" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, ''))} /></Field><Field label={t('cn_date')}><input type="date" className="field" min={todayIST()} max={addDays(todayIST(), 120)} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
        : <div className="grid gap-2"><div className="grid grid-cols-2 gap-2"><Field label={t('cn_from')}><CityInput id="f-from" value={from} onChange={setFrom} /></Field><Field label={t('cn_to')}><CityInput id="f-to" value={to} onChange={setTo} /></Field></div><Field label={t('cn_date')}><input type="date" className="field" min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>}
      <Button className="w-full" onClick={search}><Search className="size-4" />{t('cn_search')}</Button>
      {!list ? <Spinner /> : list.length === 0 ? <Empty text={t('cn_none')} /> : <ul className="space-y-2.5 pt-2">{list.map((j) => <JourneyRow key={j.id} j={j} sent={sent.has(j.id)} onSent={() => setSent((s) => new Set(s).add(j.id))} />)}</ul>}
    </div>
  )
}

function JourneyRow({ j, sent, onSent }: { j: Journey; sent?: boolean; onSent?: () => void }) {
  const { t, lang } = useT(); const toast = useToast()
  const [busy, setBusy] = useState(false)
  const I = j.mode === 'train' ? TrainFront : Bus
  const ask = async () => {
    setBusy(true)
    const { error } = await sb.rpc('sn_connect', { p_journey: j.id })
    setBusy(false)
    if (error) { toast(error.message.includes('request_limit') ? t('request_limit') : t('something_wrong')); return }
    try { navigator.vibrate?.(10) } catch { /* ignore */ }
    onSent?.()
  }
  return (
    <li className="card p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink-900 text-marigold-400 dark:bg-white/10"><I className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{j.mode === 'train' ? <><span className="font-mono">{j.train_no}</span> {j.train_name}</> : `${j.from_city} → ${j.to_city}`}</div>
          <div className="muted truncate text-sm">{j.mode === 'train' ? `${j.from_city} → ${j.to_city} · ` : ''}{fmtDate(j.travel_date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        </div>
      </div>
      {j.note && <p className="mt-2 text-[14px]">{j.note}</p>}
      <div className="mt-3 flex items-center gap-2">
        {j.person && <Link to={`/app/u/${j.person.handle}`} className="flex min-w-0 items-center gap-2"><Avatar url={j.person.avatar_url} name={j.person.name} size={28} /><span className="truncate text-sm font-semibold">{j.person.name.split(' ')[0]}</span></Link>}
        {onSent && <Button size="sm" className="ml-auto" variant={sent ? 'outline' : 'accent'} disabled={sent} busy={busy} onClick={ask}>{sent ? <><Check className="size-4" />{t('cn_requested')}</> : t('cn_request')}</Button>}
      </div>
    </li>
  )
}

function PostJourney({ onDone }: { onDone: () => void }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [f, setF] = useState({ mode: 'train' as 'train' | 'bus', train_no: '', train_name: '', from: me?.profile.home_city ?? '', to: '', date: '', note: '' })
  const [busy, setBusy] = useState(false)
  const okNo = f.mode === 'bus' || /^\d{4,5}$/.test(f.train_no)
  const ok = okNo && f.from.trim().length > 1 && f.to.trim().length > 1 && !!f.date
  async function save() {
    setBusy(true)
    const { error } = await sb.from('sn_journeys').insert({ user_id: me!.profile.id, mode: f.mode, train_no: f.mode === 'train' ? f.train_no : null, train_name: f.mode === 'train' ? f.train_name.trim() || null : null, from_city: f.from.trim(), to_city: f.to.trim(), travel_date: f.date, note: f.note.trim() })
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    toast(t('cn_posted')); onDone()
  }
  return (
    <div className="space-y-4">
      <Field label={t('cn_mode')}><ModeSwitch mode={f.mode} set={(m) => setF({ ...f, mode: m })} /></Field>
      {f.mode === 'train' && <div className="grid grid-cols-[1fr_1.6fr] gap-2">
        <Field label={t('cn_train_no')} hint={!okNo && f.train_no ? t('cn_bad_train') : undefined}><input className="field font-mono" inputMode="numeric" maxLength={5} value={f.train_no} onChange={(e) => setF({ ...f, train_no: e.target.value.replace(/\D/g, '') })} /></Field>
        <Field label={t('cn_train_name')}><input className="field" maxLength={60} value={f.train_name} onChange={(e) => setF({ ...f, train_name: e.target.value })} /></Field>
      </div>}
      <div className="grid grid-cols-2 gap-2"><Field label={t('cn_from')}><CityInput id="p-from" value={f.from} onChange={(v) => setF({ ...f, from: v })} /></Field><Field label={t('cn_to')}><CityInput id="p-to" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></Field></div>
      <Field label={t('cn_date')}><input type="date" className="field" min={todayIST()} max={addDays(todayIST(), 120)} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      <Field label={t('cn_note')}><input className="field" maxLength={140} placeholder={t('cn_note_ph')} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <p className="rounded-2xl bg-sand-100 px-3.5 py-3 text-[13px] dark:bg-white/[.05]">{t('cn_privacy')} {t('cn_rules')}</p>
      <Button className="w-full" size="lg" busy={busy} disabled={!ok} onClick={save}><Plus className="size-4" />{t('cn_post')}</Button>
    </div>
  )
}

function Mine() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [conns, setConns] = useState<Conn[] | null>(null)
  const [mine, setMine] = useState<Journey[]>([])
  const load = () => {
    sb.rpc('sn_my_connects').then(({ data }) => setConns((data ?? []) as Conn[]))
    sb.from('sn_journeys').select('*').eq('user_id', me!.profile.id).gte('travel_date', todayIST()).order('travel_date').then(({ data }) => setMine((data ?? []) as Journey[]))
  }
  useEffect(load, []) // eslint-disable-line
  const answer = async (c: Conn, yes: boolean) => {
    const { data, error } = await sb.rpc('sn_answer_connect', { p_connect: c.id, p_accept: yes })
    if (error) { toast(t('something_wrong')); return }
    if (yes && data) nav(`/app/m/${data}`); else load()
  }
  const remove = async (j: Journey) => { await sb.from('sn_journeys').delete().eq('id', j.id); load() }
  return (
    <div className="space-y-6">
      <section>
        <h2 className="eyebrow muted mb-2 flex items-center gap-2"><Inbox className="size-4" />{t('cn_requests')}</h2>
        {!conns ? <Spinner /> : conns.length === 0 ? <p className="muted text-sm">{t('cn_none')}</p> : <ul className="space-y-2">{conns.map((c) => { const I = c.journey.mode === 'train' ? TrainFront : Bus; return (
          <li key={c.id} className="card flex items-center gap-3 p-3.5">
            <div className="relative"><Avatar url={c.person.avatar_url} name={c.person.name} size={44} /><span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-marigold-500 text-ink-900 ring-2 ring-sand-50 dark:ring-night-950"><I className="size-3.5" /></span></div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{c.incoming ? (c.journey.mode === 'train' ? t('cn_incoming_train', { no: c.journey.train_no ?? '' }) : t('cn_incoming_bus', { to: c.journey.to_city })) : `${c.person.name.split(' ')[0]} · ${c.journey.mode === 'train' ? c.journey.train_no : c.journey.to_city}`}</div>
              <div className="muted truncate text-xs">{c.person.name} · {fmtDate(c.journey.travel_date, lang)} · {c.status === 'requested' ? (c.incoming ? '' : t('cn_requested')) : c.status === 'accepted' ? '✓' : t('cn_decline')}</div>
            </div>
            {c.incoming && c.status === 'requested' ? <div className="flex gap-1.5"><button onClick={() => answer(c, false)} className="grid size-9 place-items-center rounded-full border hairline" aria-label={t('cn_decline')}><X className="size-4" /></button><button onClick={() => answer(c, true)} className="grid size-9 place-items-center rounded-full bg-marigold-500 text-ink-900" aria-label={t('cn_accept')}><Check className="size-4" /></button></div>
              : c.status === 'accepted' && <button onClick={async () => { const { data } = await sb.rpc('sn_start_thread', { p_other: c.person.id }); if (data) nav(`/app/m/${data}`) }} className="inline-flex h-9 items-center gap-1 rounded-full border hairline px-3 text-sm font-bold">{t('cn_chat')}<ArrowRight className="size-3.5" /></button>}
          </li>) })}</ul>}
      </section>
      <section>
        <h2 className="eyebrow muted mb-2">{t('cn_mine')}</h2>
        {mine.length === 0 ? <p className="muted text-sm">—</p> : <ul className="space-y-2">{mine.map((j) => <li key={j.id} className="relative"><JourneyRow j={j} /><button onClick={() => remove(j)} className="absolute right-3 top-3 grid size-8 place-items-center rounded-full border hairline" aria-label={t('cn_delete')}><Trash2 className="size-4" /></button></li>)}</ul>}
      </section>
    </div>
  )
}
