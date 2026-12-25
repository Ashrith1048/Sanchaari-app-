import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { RouteHero, SafetyCard, StatusChip } from '../../components/social/ConnectBits'
import { TrainFront, Bus, Search, Plus, Inbox, ArrowRight, Check, X, Trash2, EyeOff } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { PillTabs } from '../../components/social/PillTabs'
import { useT } from '../../lib/i18n'
import { addDays, fmtDate, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Field, Spinner, TopBar, useToast } from '../../components/ui'
import { CityInput } from '../../components/CityInput'

type Journey = { id: string; user_id: string; mode: 'train' | 'bus'; train_no: string | null; train_name: string | null; from_city: string; to_city: string; travel_date: string; note: string; person?: { id: string; handle: string; name: string; avatar_url: string | null } }
type Conn = { id: string; status: string; created_at: string; incoming: boolean; journey: Journey; person: { id: string; handle: string; name: string; avatar_url: string | null } }
const J_SELECT = '*, person:sn_profiles!sn_journeys_user_id_fkey(id,handle,name,avatar_url)'

export default function Connect() {
  const { t } = useT(); const { me } = useAuth(); const [sp, setSp] = useSearchParams()
  const p0 = sp.get('tab')
  const [tab, setTabState] = useState<'find' | 'post' | 'mine'>(p0 === 'mine' || p0 === 'post' ? p0 : 'find')
  const setTab = (v: 'find' | 'post' | 'mine') => { setTabState(v); setSp(v === 'find' ? {} : { tab: v }, { replace: true }) }
  if (!me) return <><TopBar title={t('nav_connect')} /><Empty text={t('guest_join')} action={<Link to="/app/login" className="font-semibold underline">{t('land_cta')}</Link>} /></>
  return (
    <div className="mx-auto max-w-xl pb-10">
      <TopBar title={t('nav_connect')} />
      <div className="px-5 pt-4">
        <RouteHero title={t('cn_title')} sub={t('cn_sub')} />
        <div className="mt-4"><PillTabs id="connect" value={tab} onChange={setTab} options={[{ v: 'find', l: t('cn_search') }, { v: 'post', l: t('cn_post') }, { v: 'mine', l: t('cn_requests') }]} /></div>
      </div>
      <div className="px-5 pt-4">{tab === 'find' ? <Find onPost={() => setTab('post')} /> : tab === 'post' ? <PostJourney onDone={() => setTab('mine')} /> : <Mine onPost={() => setTab('post')} />}</div>
    </div>
  )
}

function ModeSwitch({ mode, set }: { mode: 'train' | 'bus'; set: (m: 'train' | 'bus') => void }) {
  const { t } = useT()
  return <div className="grid grid-cols-2 gap-2">{(['train', 'bus'] as const).map((m) => { const I = m === 'train' ? TrainFront : Bus; return (
    <button key={m} type="button" onClick={() => set(m)} aria-pressed={mode === m} className={`flex h-12 items-center justify-center gap-2 rounded-2xl border text-[15px] font-bold transition ${mode === m ? 'border-transparent bg-ink-900 text-sand-50 dark:bg-white dark:text-ink-900' : 'hairline'}`}><I className="size-5" />{t('cn_' + m)}</button>) })}</div>
}

function Find({ onPost }: { onPost: () => void }) {
  const { t } = useT(); const { me } = useAuth(); const reduce = useReducedMotion()
  const [mode, setMode] = useState<'train' | 'bus'>('train')
  const [no, setNo] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [date, setDate] = useState('')
  const [list, setList] = useState<Journey[] | null>(null)
  const [sent, setSent] = useState<Set<string>>(new Set())
  useEffect(() => { sb.from('sn_connects').select('journey_id').eq('from_user', me!.profile.id).then(({ data }) => setSent(new Set((data ?? []).map((x) => x.journey_id)))) }, []) // eslint-disable-line
  const [busy, setBusy] = useState(false)
  async function search() {
    setBusy(true)
    let q = sb.from('sn_journeys').select(J_SELECT).eq('mode', mode).gte('travel_date', todayIST()).order('travel_date').limit(50)
    if (mode === 'train' && no) q = q.eq('train_no', no)
    if (mode === 'bus' && from) q = q.ilike('from_city', from)
    if (mode === 'bus' && to) q = q.ilike('to_city', to)
    if (date) q = q.eq('travel_date', date)
    const { data } = await q
    setBusy(false)
    setList(((data ?? []) as Journey[]).filter((j) => j.user_id !== me!.profile.id))
  }
  useEffect(() => { search() }, [mode]) // eslint-disable-line
  return (
    <div className="space-y-4">
      <ModeSwitch mode={mode} set={(m) => { setMode(m); setList(null) }} />
      {mode === 'train'
        ? <div className="grid grid-cols-2 gap-2"><Field label={t('cn_train_no')}><input className="field font-mono" inputMode="numeric" maxLength={5} placeholder="12627" value={no} onChange={(e) => setNo(e.target.value.replace(/\D/g, ''))} /></Field><Field label={t('cn_date')}><input type="date" className="field" min={todayIST()} max={addDays(todayIST(), 120)} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
        : <div className="grid gap-2"><div className="grid grid-cols-2 gap-2"><Field label={t('cn_from')}><CityInput id="f-from" value={from} onChange={setFrom} /></Field><Field label={t('cn_to')}><CityInput id="f-to" value={to} onChange={setTo} /></Field></div><Field label={t('cn_date')}><input type="date" className="field" min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>}
      <Button className="w-full" busy={busy} onClick={search}><Search className="size-4" />{t('cn_search')}</Button>
      {!list ? <Spinner /> : list.length === 0 ? <Empty icon={mode === 'train' ? <TrainFront className="size-8" /> : <Bus className="size-8" />} text={t('cn_none')} action={<div className="space-y-2"><p className="muted text-sm">{t('so_cn_empty_hint')}</p><Button size="sm" variant="accent" onClick={onPost}><Plus className="size-4" />{t('so_cn_post_cta')}</Button></div>} /> : <>
        <motion.div initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center gap-2 pt-1 text-sm font-bold">
          <span className="relative flex size-2.5"><span className="absolute inline-flex size-full rounded-full bg-marigold-500 opacity-75 motion-safe:animate-ping" /><span className="relative inline-flex size-2.5 rounded-full bg-marigold-500" /></span>
          {list.length === 1 ? t('so_cn_live_one') : t('so_cn_live', { n: list.length })}
        </motion.div>
        <ul className="space-y-3">{list.map((j, i) => <motion.li key={j.id} initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.05, type: 'spring', stiffness: 320, damping: 30 }}><JourneyRow j={j} sent={sent.has(j.id)} onSent={() => setSent((s) => new Set(s).add(j.id))} /></motion.li>)}</ul>
      </>}
      <SafetyCard />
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
    <div className="card relative overflow-hidden p-5">
      <span className="pointer-events-none absolute -left-3 top-[62px] size-6 rounded-full bg-sand-50 dark:bg-night-950" /><span className="pointer-events-none absolute -right-3 top-[62px] size-6 rounded-full bg-sand-50 dark:bg-night-950" />
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ink-900 text-marigold-400 dark:bg-white/10"><I className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{j.mode === 'train' ? <><span className="font-mono">{j.train_no}</span> {j.train_name}</> : `${j.from_city} → ${j.to_city}`}</div>
          <div className="muted truncate text-sm">{j.mode === 'train' ? `${j.from_city} → ${j.to_city} · ` : ''}{fmtDate(j.travel_date, lang, { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        </div>
      </div>
      <div className="my-3.5 border-t-2 border-dashed border-ink-900/10 dark:border-white/10" />
      {j.note && <p className="mb-3 text-[14px]">{j.note}</p>}
      <div className="flex items-center gap-2">
        {j.person && <Link to={`/app/u/${j.person.handle}`} className="flex min-w-0 items-center gap-2"><Avatar url={j.person.avatar_url} name={j.person.name} size={28} /><span className="truncate text-sm font-semibold">{j.person.name.split(' ')[0]}</span></Link>}
        {onSent && <Button size="sm" className="ml-auto" variant={sent ? 'outline' : 'accent'} disabled={sent} busy={busy} onClick={ask}>
          <AnimatePresence mode="wait" initial={false}><motion.span key={sent ? 'y' : 'n'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-1.5">{sent ? <><Check className="size-4" />{t('cn_requested')}</> : <><I className="size-4" />{t('cn_request')}</>}</motion.span></AnimatePresence>
        </Button>}
      </div>
    </div>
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

function Mine({ onPost }: { onPost: () => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const woman = me?.private.gender === 'woman'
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
  const remove = async (j: Journey) => {
    setMine((m) => m.filter((x) => x.id !== j.id))
    const { error } = await sb.from('sn_journeys').delete().eq('id', j.id)
    if (error) { toast(t('something_wrong')); load(); return }
    toast(woman ? t('so_cn_hidden') : t('cn_delete'))
  }
  return (
    <div className="space-y-6">
      <section>
        <h2 className="eyebrow muted mb-2 flex items-center gap-2"><Inbox className="size-4" />{t('cn_requests')}</h2>
        {!conns ? <Spinner /> : conns.length === 0 ? <p className="muted text-sm">{t('cn_none')}</p> : <ul className="space-y-2">{conns.map((c) => { const I = c.journey.mode === 'train' ? TrainFront : Bus; return (
          <li key={c.id} className="card flex items-center gap-3 p-3.5">
            <Link to={`/app/u/${c.person.handle}`} className="press relative shrink-0"><Avatar url={c.person.avatar_url} name={c.person.name} size={44} /><span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-marigold-500 text-ink-900 ring-2 ring-sand-50 dark:ring-night-950"><I className="size-3.5" /></span></Link>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] font-semibold">{c.incoming ? (c.journey.mode === 'train' ? t('cn_incoming_train', { no: c.journey.train_no ?? '' }) : t('cn_incoming_bus', { to: c.journey.to_city })) : `${c.person.name.split(' ')[0]} · ${c.journey.mode === 'train' ? c.journey.train_no : c.journey.to_city}`}</div>
              <div className="muted mt-0.5 flex items-center gap-1.5 truncate text-xs"><span className="truncate">{c.person.name} · {fmtDate(c.journey.travel_date, lang)}</span>{!(c.incoming && c.status === 'requested') && <StatusChip status={c.status} />}</div>
            </div>
            {c.incoming && c.status === 'requested' ? <div className="flex gap-1.5"><button onClick={() => answer(c, false)} className="grid size-9 place-items-center rounded-full border hairline" aria-label={t('cn_decline')}><X className="size-4" /></button><button onClick={() => answer(c, true)} className="grid size-9 place-items-center rounded-full bg-marigold-500 text-ink-900" aria-label={t('cn_accept')}><Check className="size-4" /></button></div>
              : c.status === 'accepted' && <button onClick={async () => { const { data } = await sb.rpc('sn_start_thread', { p_other: c.person.id }); if (data) nav(`/app/m/${data}`) }} className="inline-flex h-9 items-center gap-1 rounded-full border hairline px-3 text-sm font-bold">{t('cn_chat')}<ArrowRight className="size-3.5" /></button>}
          </li>) })}</ul>}
      </section>
      <section>
        <h2 className="eyebrow muted mb-2">{t('cn_mine')}</h2>
        {mine.length === 0 ? <div className="card p-5 text-center"><p className="muted text-sm">{t('so_cn_none_mine')}</p><Button size="sm" variant="accent" className="mt-3" onClick={onPost}><Plus className="size-4" />{t('so_cn_post_cta')}</Button></div> : <>
          {woman && <p className="muted mb-2 text-[12.5px]">{t('so_cn_hide_note')}</p>}
          <ul className="space-y-2"><AnimatePresence initial={false}>{mine.map((j) => <motion.li key={j.id} layout exit={{ opacity: 0, height: 0, marginTop: 0 }} className="relative"><JourneyRow j={j} />
            {woman ? <button onClick={() => remove(j)} className="press absolute right-3 top-3 inline-flex h-8 items-center gap-1.5 rounded-full border hairline bg-white px-3 text-xs font-bold dark:bg-night-900"><EyeOff className="size-3.5" />{t('so_cn_hide')}</button>
              : <button onClick={() => remove(j)} className="press absolute right-3 top-3 grid size-8 place-items-center rounded-full border hairline" aria-label={t('cn_delete')}><Trash2 className="size-4" /></button>}
          </motion.li>)}</AnimatePresence></ul>
        </>}
      </section>
    </div>
  )
}
