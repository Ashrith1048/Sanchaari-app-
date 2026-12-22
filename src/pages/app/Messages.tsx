import { useEffect, useRef, useState } from 'react'
import { SharedCard } from '../../components/SharedCard'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Send } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago, fmtTime } from '../../lib/format'
import { Avatar, Button, Empty, NameLine, Seg, Spinner, TopBar, useToast } from '../../components/ui'

type Row = { thread_id: string; other_id: string; handle: string; name: string; avatar_url: string | null; accepted: boolean; is_request: boolean; last_body: string; last_at: string; unread: number }
type Dm = { id: number; thread_id: string; sender: string; body: string; created_at: string; read_at: string | null; ref_type?: string | null; ref_id?: string | null }

export default function Messages() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [rows, setRows] = useState<Row[] | null>(null); const [tab, setTab] = useState<'inbox' | 'req'>('inbox')
  useEffect(() => { if (me) sb.rpc('sn_inbox').then(({ data }) => setRows((data ?? []) as Row[])) }, [me?.profile.id]) // eslint-disable-line
  if (!me) return <><TopBar title={t('inbox')} /><Empty text={t('guest_join')} action={<Link to="/app/login" className="font-semibold text-teal-800 dark:text-marigold-400">{t('land_cta')}</Link>} /></>
  const list = (rows ?? []).filter((r) => (tab === 'req' ? r.is_request : !r.is_request))
  const reqN = (rows ?? []).filter((r) => r.is_request).length
  return (
    <div className="mx-auto max-w-xl">
      <TopBar title={t('inbox')} />
      <div className="p-3"><Seg value={tab} onChange={setTab} options={[{ v: 'inbox', l: t('inbox') }, { v: 'req', l: `${t('requests_tab')}${reqN ? ` (${reqN})` : ''}` }]} /></div>
      {!rows ? <Spinner /> : list.length === 0 ? <Empty text={t('no_msgs')} /> : <ul>{list.map((r) => (
        <li key={r.thread_id}><Link to={`/app/m/${r.thread_id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sand-100 dark:hover:bg-night-900">
          <Avatar url={r.avatar_url} name={r.name} size={48} />
          <div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><span className="truncate font-semibold">{r.name}</span><span className="muted shrink-0 text-xs">{ago(r.last_at, lang)}</span></div>
            <div className={`truncate text-sm ${r.unread ? 'font-semibold' : 'muted'}`}>{r.last_body}</div></div>
          {r.unread > 0 && <span className="size-2.5 rounded-full bg-marigold-500" />}
        </Link></li>
      ))}</ul>}
    </div>
  )
}

export function Thread() {
  const { id } = useParams(); const [sp] = useSearchParams(); const { t, lang } = useT(); const { me, refresh } = useAuth(); const toast = useToast()
  const [th, setTh] = useState<{ id: string; a: string; b: string; started_by: string; accepted: boolean } | null>(null)
  const [other, setOther] = useState<Profile | null>(null)
  const [msgs, setMsgs] = useState<Dm[]>([])
  const q = sp.get('q')
  const [body, setBody] = useState(q ? '' : '')
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!me || !id) return
    (async () => {
      const { data } = await sb.from('sn_threads').select('*').eq('id', id).maybeSingle()
      if (!data) return
      setTh(data)
      const oid = data.a === me.profile.id ? data.b : data.a
      const [{ data: o }, { data: m }] = await Promise.all([
        sb.from('sn_profiles').select(PROFILE_COLS).eq('id', oid).maybeSingle(),
        sb.from('sn_dms').select('*').eq('thread_id', id).order('created_at').limit(300),
      ])
      setOther(o as Profile); setMsgs((m ?? []) as Dm[])
      await sb.from('sn_dms').update({ read_at: new Date().toISOString() }).eq('thread_id', id).neq('sender', me.profile.id).is('read_at', null)
      refresh()
    })()
    const ch = sb.channel('dm-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_dms', filter: `thread_id=eq.${id}` }, (p) => {
      setMsgs((x) => (x.some((y) => y.id === (p.new as Dm).id) ? x : [...x, p.new as Dm]))
    }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [id, me?.profile.id]) // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])
  if (!me || !th) return <><TopBar /><Spinner /></>
  const incomingRequest = !th.accepted && th.started_by !== me.profile.id
  const send = async () => {
    const text = (q && msgs.length === 0 ? `${t('reply_to_prompt', { q })}\n` : '') + body.trim()
    if (!body.trim()) return
    setBody('')
    const { data, error } = await sb.from('sn_dms').insert({ thread_id: th.id, sender: me.profile.id, body: text }).select().single()
    if (error) { toast(t('something_wrong')); setBody(body); return }
    setMsgs((x) => (x.some((y) => y.id === data.id) ? x : [...x, data as Dm]))
  }
  const decide = async (ok: boolean) => {
    await sb.rpc('sn_accept_thread', { p_thread: th.id, p_accept: ok })
    if (ok) setTh({ ...th, accepted: true }); else history.back()
  }
  return (
    <div className="mx-auto flex h-dvh max-w-xl flex-col">
      <TopBar title={other ? <Link to={`/app/u/${other.handle}`} className="flex items-center gap-2"><Avatar url={other.avatar_url} name={other.name} size={32} /><span className="truncate text-sm font-bold tracking-tight">{other.name || '@' + other.handle}</span></Link> : ''} />
      <div className="flex-1 space-y-2 overflow-y-auto p-5">
        {msgs.map((m) => { const mine = m.sender === me.profile.id; return (
          <div key={m.id} className={`flex ${mine ? 'justify-end' : ''}`}><div className={`max-w-[78%] rounded-2xl px-3.5 py-2 ${mine ? 'rounded-br-md bg-teal-800 text-white dark:bg-teal-600' : 'rounded-bl-md bg-white dark:bg-night-800'}`}>
            {m.ref_type && m.ref_id ? <div className="-mx-1.5 mb-1 mt-0.5"><SharedCard type={m.ref_type} id={m.ref_id} body={m.body} mine={mine} /></div> : <p className="whitespace-pre-line text-[15px]">{m.body}</p>}<div className={`text-right text-[10px] ${mine ? 'text-white/70' : 'muted'}`}>{fmtTime(m.created_at, lang)}</div></div></div>
        ) })}
        <div ref={end} />
      </div>
      {incomingRequest ? (
        <div className="safe-b space-y-4 border-t hairline p-5"><p className="text-sm">{t('req_from', { name: other?.name ?? '' })}</p><div className="flex gap-2"><Button className="flex-1" onClick={() => decide(true)}>{t('accept')}</Button><Button variant="outline" className="flex-1" onClick={() => decide(false)}>{t('decline')}</Button></div></div>
      ) : (
        <div className="safe-b border-t hairline p-3">
          {!th.accepted && <p className="muted mb-2 text-xs">{t('msg_request_note')}</p>}
          {q && msgs.length === 0 && <p className="mb-2 rounded-lg bg-sand-100 px-3 py-2 text-xs dark:bg-night-800">{t('reply_to_prompt', { q })}</p>}
          <div className="flex gap-2"><input className="field" placeholder={t('msg_ph')} value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} /><Button onClick={send} aria-label={t('send')}><Send className="size-4" /></Button></div>
        </div>
      )}
    </div>
  )
}
