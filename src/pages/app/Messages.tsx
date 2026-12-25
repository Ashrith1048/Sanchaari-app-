import { useEffect, useMemo, useRef, useState } from 'react'
import { SharedCard } from '../../components/SharedCard'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Search, MessageCircle, Inbox as InboxIcon, X, Users, Flag } from 'lucide-react'
import { ReportSheet } from '../../components/ReportSheet'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { PillTabs } from '../../components/social/PillTabs'
import { useT } from '../../lib/i18n'
import { addDays, ago, fmtTime, img, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Shimmer, TopBar, Spinner, useToast } from '../../components/ui'
import { Composer, DaySep, RichText, MsgIn, NewBelow, Stamp, TypingDots, bubbleClass, groupPositions, useStickToBottom, useVisualHeight } from '../../components/social/chat'

type Row = { thread_id: string; other_id: string; handle: string; name: string; avatar_url: string | null; accepted: boolean; is_request: boolean; last_body: string; last_at: string; unread: number }
type RoomChip = { id: string; title: string; end_date: string | null; cover_url: string | null }
type Dm = { id: number; thread_id: string; sender: string; body: string; created_at: string; read_at: string | null; ref_type?: string | null; ref_id?: string | null }

/** A shared card arrives as "title + link"; the inbox shows only the title line. */
const preview = (b: string) => (b ?? '').split('\n').filter((l) => !/^https?:\/\//.test(l.trim()))[0] ?? ''

export default function Messages() {
  const { t, lang } = useT(); const { me } = useAuth(); const reduce = useReducedMotion()
  const [rows, setRows] = useState<Row[] | null>(null); const [tab, setTab] = useState<'inbox' | 'req'>('inbox')
  const [q, setQ] = useState('')
  const [rooms, setRooms] = useState<RoomChip[]>([])
  useEffect(() => {
    if (!me) return
    const since = addDays(todayIST(), -14)
    Promise.all([
      sb.from('sn_bookings').select('trip:sn_trips(id,title,end_date,cover_url)').eq('user_id', me.profile.id).eq('status', 'confirmed'),
      sb.from('sn_trips').select('id,title,end_date,cover_url').eq('host_id', me.profile.id).eq('status', 'published'),
    ]).then(([b, h]) => {
      const out = new Map<string, RoomChip>()
      for (const r of (b.data ?? []) as unknown as { trip: RoomChip | null }[]) if (r.trip) out.set(r.trip.id, r.trip)
      for (const r of (h.data ?? []) as RoomChip[]) out.set(r.id, r)
      setRooms([...out.values()].filter((r) => !r.end_date || r.end_date >= since).sort((a, b) => (a.end_date ?? '').localeCompare(b.end_date ?? '')))
    })
  }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => {
    if (!me) return
    const load = () => sb.rpc('sn_inbox').then(({ data }) => setRows((data ?? []) as Row[]))
    load()
    const ch = sb.channel('inbox-' + me.profile.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_notifications', filter: `user_id=eq.${me.profile.id}` }, load).subscribe()
    const vis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', vis)
    return () => { sb.removeChannel(ch); document.removeEventListener('visibilitychange', vis) }
  }, [me?.profile.id]) // eslint-disable-line
  if (!me) return <><TopBar title={t('inbox')} /><Empty text={t('guest_join')} action={<Link to="/app/login" className="font-semibold text-teal-800 dark:text-marigold-400">{t('land_cta')}</Link>} /></>
  const needle = q.trim().toLowerCase()
  const list = (rows ?? []).filter((r) => (tab === 'req' ? r.is_request : !r.is_request)).filter((r) => !needle || r.name?.toLowerCase().includes(needle) || r.handle?.toLowerCase().includes(needle))
  const reqN = (rows ?? []).filter((r) => r.is_request).length
  const unreadN = (rows ?? []).filter((r) => !r.is_request && r.unread > 0).length
  return (
    <div className="mx-auto max-w-xl pb-8">
      <TopBar title={t('inbox')} />
      <div className="space-y-3 px-4 pt-3">
        <div className="relative"><Search className="muted absolute left-3.5 top-3 size-5" /><input className="field pl-11 pr-10" placeholder={t('so_search_chats')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('so_search_chats')} />{q && <button onClick={() => setQ('')} className="muted absolute right-3 top-3" aria-label={t('remove')}><X className="size-5" /></button>}</div>
        <PillTabs id="inbox" value={tab} onChange={setTab} options={[{ v: 'inbox', l: `${t('inbox')}${unreadN ? ` · ${unreadN}` : ''}` }, { v: 'req', l: `${t('requests_tab')}${reqN ? ` (${reqN})` : ''}` }]} />
        {tab === 'inbox' && !needle && rooms.length > 0 && (
          <div>
            <div className="eyebrow muted mb-2 px-1">{t('so_rooms')}</div>
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1">{rooms.map((r) => (
              <Link key={r.id} to={`/app/room/${r.id}`} className="press flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center">
                <span className="rounded-[22px] bg-marigold-500 p-[2px]"><span className="block size-16 overflow-hidden rounded-[20px] bg-ink-900">{r.cover_url ? <img src={img(r.cover_url, 200)} alt="" className="size-full object-cover" /> : <Users className="m-auto mt-5 size-6 text-marigold-400" />}</span></span>
                <span className="line-clamp-2 text-[11px] font-semibold leading-tight">{r.title}</span>
              </Link>))}</div>
          </div>)}
        {tab === 'req' && <p className="muted px-1 text-[12.5px]">{t('so_req_hint')}</p>}
      </div>
      {!rows ? <ul className="mt-2 space-y-1 px-5">{[0, 1, 2, 3, 4].map((i) => <li key={i} className="flex items-center gap-3 py-2.5"><Shimmer className="size-12 rounded-full" /><div className="flex-1 space-y-2"><Shimmer className="h-3.5 w-1/2 rounded" /><Shimmer className="h-3 w-3/4 rounded" /></div></li>)}</ul>
        : list.length === 0 ? <Empty icon={tab === 'req' ? <InboxIcon className="size-8" /> : <MessageCircle className="size-8" />} text={needle ? t('so_no_match') : tab === 'req' ? t('so_no_requests') : t('no_msgs')} action={!needle && tab === 'inbox' ? <Link to="/app/explore" className="font-semibold text-teal-800 underline dark:text-marigold-400">{t('so_find_people')}</Link> : undefined} />
        : <ul className="mt-2">{list.map((r, i) => {
          const unread = r.unread > 0
          return (
            <motion.li key={r.thread_id} layout={!reduce} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
              <Link to={`/app/m/${r.thread_id}`} className="press flex items-center gap-3 px-5 py-3 transition-colors hover:bg-sand-100 dark:hover:bg-night-900">
                <span className={`rounded-full p-[2px] ${unread ? 'bg-marigold-500' : ''}`}><span className="block rounded-full bg-sand-50 p-[1.5px] dark:bg-night-950"><Avatar url={r.avatar_url} name={r.name} size={50} /></span></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2"><span className={`truncate ${unread ? 'font-bold' : 'font-semibold'}`}>{r.name || '@' + r.handle}</span><span className={`shrink-0 text-xs ${unread ? 'font-semibold text-ink-900 dark:text-marigold-400' : 'muted'}`}>{r.last_at ? ago(r.last_at, lang) : ''}</span></div>
                  <div className="flex items-center gap-2"><div className={`min-w-0 flex-1 truncate text-sm ${unread ? 'font-semibold text-ink-900 dark:text-sand-50' : 'muted'}`}>{preview(r.last_body) || (r.is_request ? t('so_wants_chat') : t('so_say_hi'))}</div>
                    {unread && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-marigold-500 px-1.5 text-[11px] font-bold text-ink-900">{r.unread > 9 ? '9+' : r.unread}</span>}</div>
                </div>
              </Link>
            </motion.li>)
        })}</ul>}
    </div>
  )
}

export function Thread() {
  const { id } = useParams(); const [sp] = useSearchParams(); const { t, lang } = useT(); const { me, refresh } = useAuth(); const toast = useToast()
  const [th, setTh] = useState<{ id: string; a: string; b: string; started_by: string; accepted: boolean } | null>(null)
  const [other, setOther] = useState<Profile | null>(null)
  const [msgs, setMsgs] = useState<Dm[]>([])
  const [missing, setMissing] = useState(false)
  const [typing, setTyping] = useState(false)
  const q = sp.get('q')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [rep, setRep] = useState(false)
  const initial = useRef<Set<number> | null>(null)
  const chRef = useRef<ReturnType<typeof sb.channel> | null>(null)
  const lastPing = useRef(0); const typingOff = useRef<number>(0)
  const vh = useVisualHeight()
  const { box, onScroll, unseen, jump } = useStickToBottom(msgs.length + (typing ? 0.5 : 0), !!th)
  useEffect(() => {
    if (!me || !id) return
    let off = false
    ;(async () => {
      const { data } = await sb.from('sn_threads').select('*').eq('id', id).maybeSingle()
      if (off) return
      if (!data) { setMissing(true); return }
      setTh(data)
      const oid = data.a === me.profile.id ? data.b : data.a
      const [{ data: o }, { data: m }] = await Promise.all([
        sb.from('sn_profiles').select(PROFILE_COLS).eq('id', oid).maybeSingle(),
        sb.from('sn_dms').select('*').eq('thread_id', id).order('created_at').limit(300),
      ])
      if (off) return
      const list = (m ?? []) as Dm[]
      initial.current = new Set(list.map((x) => x.id))
      setOther(o as Profile); setMsgs(list)
      await sb.from('sn_dms').update({ read_at: new Date().toISOString() }).eq('thread_id', id).neq('sender', me.profile.id).is('read_at', null)
      refresh()
    })()
    const ch = sb.channel('dm-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_dms', filter: `thread_id=eq.${id}` }, (p) => {
        const n = p.new as Dm
        setMsgs((x) => (x.some((y) => y.id === n.id) ? x : [...x, n]))
        if (n.sender !== me.profile.id) {
          setTyping(false)
          if (document.visibilityState === 'visible') sb.from('sn_dms').update({ read_at: new Date().toISOString() }).eq('id', n.id).is('read_at', null).then(() => refresh())
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'sn_dms', filter: `thread_id=eq.${id}` }, (p) => {
        const n = p.new as Dm
        setMsgs((x) => x.map((y) => (y.id === n.id ? { ...y, read_at: n.read_at } : y)))
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if ((payload as { u?: string })?.u === me.profile.id) return
        setTyping(true); clearTimeout(typingOff.current); typingOff.current = window.setTimeout(() => setTyping(false), 3500)
      })
      .subscribe()
    chRef.current = ch
    return () => { off = true; clearTimeout(typingOff.current); sb.removeChannel(ch); chRef.current = null }
  }, [id, me?.profile.id]) // eslint-disable-line
  const pos = useMemo(() => groupPositions(msgs, (m) => m.sender, (m) => m.created_at), [msgs])
  if (missing) return <><TopBar /><Empty text={t('so_thread_gone')} action={<Link to="/app/messages" className="font-semibold underline">{t('inbox')}</Link>} /></>
  if (!me || !th) return <><TopBar /><Spinner /></>
  const incomingRequest = !th.accepted && th.started_by !== me.profile.id
  const ping = () => {
    const now = Date.now(); if (now - lastPing.current < 2500 || !chRef.current) return
    lastPing.current = now
    chRef.current.send({ type: 'broadcast', event: 'typing', payload: { u: me.profile.id } }).catch(() => {})
  }
  const send = async () => {
    const typed = body.trim()
    if (!typed || sending) return
    const text = (q && msgs.length === 0 ? `${t('reply_to_prompt', { q })}\n` : '') + typed
    setBody(''); setSending(true)
    const { data, error } = await sb.from('sn_dms').insert({ thread_id: th.id, sender: me.profile.id, body: text }).select().single()
    setSending(false)
    if (error) { toast(t('something_wrong')); setBody(typed); return }
    setMsgs((x) => (x.some((y) => y.id === data.id) ? x : [...x, data as Dm]))
  }
  const decide = async (ok: boolean) => {
    const { error } = await sb.rpc('sn_accept_thread', { p_thread: th.id, p_accept: ok })
    if (error) { toast(t('something_wrong')); return }
    if (ok) setTh({ ...th, accepted: true }); else history.back()
  }
  const lastMine = [...msgs].reverse().find((m) => m.sender === me.profile.id)
  const firstName = other?.name?.split(' ')[0]
  return (
    <div className="mx-auto flex max-w-xl flex-col" style={{ height: vh ? vh + 'px' : '100dvh' }}>
      <TopBar title={other ? <Link to={`/app/u/${other.handle}`} className="press flex min-w-0 items-center gap-2.5"><Avatar url={other.avatar_url} name={other.name} size={34} /><span className="min-w-0 leading-tight"><span className="block truncate text-[15px] font-bold tracking-tight">{other.name || '@' + other.handle}</span><span className="muted block truncate text-[11.5px] font-normal">{typing ? t('so_typing') : '@' + other.handle}</span></span></Link> : ''}
        right={other ? <button onClick={() => setRep(true)} className="press grid size-10 place-items-center rounded-full" aria-label={t('so_report')}><Flag className="size-[18px]" /></button> : undefined} />
      {other && <ReportSheet open={rep} onClose={() => setRep(false)} type="profile" id={other.id} />}
      <div className="relative min-h-0 flex-1">
        <div ref={box} onScroll={onScroll} className="h-full overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
          {other && msgs.length === 0 && (
            <div className="mx-auto mt-10 max-w-xs text-center">
              <Link to={`/app/u/${other.handle}`} className="press inline-block"><Avatar url={other.avatar_url} name={other.name} size={84} /></Link>
              <div className="mt-3 font-display text-[24px] leading-tight">{other.name}</div>
              <div className="muted text-sm">@{other.handle}</div>
              <p className="muted mt-3 text-[13.5px]">{th.accepted ? t('so_dm_start', { name: firstName ?? '' }) : t('msg_request_note')}</p>
            </div>
          )}
          {msgs.map((m, i) => {
            const mine = m.sender === me.profile.id; const p = pos[i]
            const fresh = !!initial.current && !initial.current.has(m.id)
            return (
              <div key={m.id}>
                {p.newDay && <DaySep iso={m.created_at} />}
                <MsgIn fresh={fresh} mine={mine} className={`flex items-end gap-2 ${mine ? 'justify-end' : ''} ${p.first ? 'mt-3' : 'mt-0.5'}`}>
                  {!mine && (p.last ? <Link to={other ? `/app/u/${other.handle}` : '#'} className="press shrink-0"><Avatar url={other?.avatar_url} name={other?.name ?? '?'} size={28} /></Link> : <span className="w-7 shrink-0" />)}
                  <div className={bubbleClass(mine, p)}>
                    {m.ref_type && m.ref_id ? <div className="-mx-1.5 mb-1 mt-0.5"><SharedCard type={m.ref_type} id={m.ref_id} body={m.body} mine={mine} /></div> : <RichText text={m.body} mine={mine} />}
                    {p.last && <Stamp iso={m.created_at} mine={mine} read={!!m.read_at} showRead />}
                  </div>
                </MsgIn>
                {lastMine?.id === m.id && m.read_at && <div className="muted mt-1 pr-1 text-right text-[11px]">{t('so_seen_at', { time: fmtTime(m.read_at, lang) })}</div>}
              </div>
            )
          })}
          <AnimatePresence>{typing && <TypingDots key="typing" />}</AnimatePresence>
        </div>
        <NewBelow show={unseen} onClick={jump} />
      </div>
      {incomingRequest ? (
        <div className="safe-b space-y-4 border-t hairline p-5">
          <p className="text-sm">{t('req_from', { name: other?.name ?? '' })}</p>
          <p className="muted text-xs">{t('so_req_safe')}</p>
          <div className="flex gap-2"><Button className="flex-1" onClick={() => decide(true)}>{t('accept')}</Button><Button variant="outline" className="flex-1" onClick={() => decide(false)}>{t('decline')}</Button></div>
        </div>
      ) : (
        <div className="safe-b border-t hairline bg-sand-50/90 p-3 backdrop-blur dark:bg-night-950/90">
          {!th.accepted && <p className="muted mb-2 text-xs">{t('msg_request_note')}</p>}
          {q && msgs.length === 0 && <p className="mb-2 rounded-xl bg-sand-100 px-3 py-2 text-xs dark:bg-night-800">{t('reply_to_prompt', { q })}</p>}
          <Composer value={body} onChange={setBody} onSend={send} onTyping={ping} busy={sending} placeholder={t('msg_ph')} />
        </div>
      )}
    </div>
  )
}
