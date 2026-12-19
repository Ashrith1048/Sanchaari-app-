import { useEffect, useState } from 'react'
import { Check, Copy, Search, Send, Share2, Users, MessageCircle } from 'lucide-react'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Avatar, Sheet, Spinner, useToast } from './ui'

export type ShareRef = { type: 'post' | 'trip' | 'place' | 'badge'; id: string }
type Req = { url: string; title: string; ref?: ShareRef }
const EVENT = 'sn:share'
/** Opens the share sheet: people and trip groups inside Sanchaari first, then other apps. */
export function openShare(url: string, title: string, ref?: ShareRef) { dispatchEvent(new CustomEvent<Req>(EVENT, { detail: { url, title, ref } })) }

type Target = { key: string; kind: 'dm' | 'room' | 'person'; id: string; name: string; sub?: string; avatar?: string | null }

export function ShareHost() {
  const [req, setReq] = useState<Req | null>(null)
  useEffect(() => { const h = (e: Event) => setReq((e as CustomEvent<Req>).detail); addEventListener(EVENT, h); return () => removeEventListener(EVENT, h) }, [])
  return req ? <ShareSheet req={req} onClose={() => setReq(null)} /> : null
}

function ShareSheet({ req, onClose }: { req: Req; onClose: () => void }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [targets, setTargets] = useState<Target[] | null>(null)
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Target[]>([])
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const full = req.url.startsWith('http') ? req.url : location.origin + req.url

  useEffect(() => {
    if (!me) { setTargets([]); return }
    (async () => {
      const [inbox, rooms, hosted] = await Promise.all([
        sb.rpc('sn_inbox'),
        sb.from('sn_bookings').select('trip_id, trip:sn_trips(title,end_date)').eq('user_id', me.profile.id).eq('status', 'confirmed'),
        sb.from('sn_trips').select('id,title,end_date').eq('host_id', me.profile.id).eq('status', 'published'),
      ])
      const out: Target[] = []
      for (const r of (inbox.data ?? []) as { thread_id: string; name: string; handle: string; avatar_url: string | null; is_request: boolean }[])
        if (!r.is_request) out.push({ key: 'dm' + r.thread_id, kind: 'dm', id: r.thread_id, name: r.name, sub: '@' + r.handle, avatar: r.avatar_url })
      for (const b of (rooms.data ?? []) as unknown as { trip_id: string; trip: { title: string } | null }[])
        if (b.trip) out.push({ key: 'room' + b.trip_id, kind: 'room', id: b.trip_id, name: b.trip.title, sub: t('room') })
      for (const h of (hosted.data ?? []) as { id: string; title: string }[])
        if (!out.some((x) => x.key === 'room' + h.id)) out.push({ key: 'room' + h.id, kind: 'room', id: h.id, name: h.title, sub: t('room') })
      setTargets(out)
    })()
  }, [me?.profile.id]) // eslint-disable-line

  useEffect(() => {
    if (!me || q.trim().length < 2) { setFound([]); return }
    const h = setTimeout(() => sb.rpc('sn_discover_people', { p_q: q, p_city: '', p_limit: 8 }).then(({ data }) =>
      setFound(((data ?? []) as { id: string; handle: string; name: string; avatar_url: string | null }[]).filter((p) => p.id !== me.profile.id).map((p) => ({ key: 'p' + p.id, kind: 'person', id: p.id, name: p.name, sub: '@' + p.handle, avatar: p.avatar_url })))), 250)
    return () => clearTimeout(h)
  }, [q, me?.profile.id]) // eslint-disable-line

  async function send(x: Target) {
    if (!me || sent.has(x.key)) return
    setBusy(x.key)
    const body = `${req.title}\n${full}`
    const ref = req.ref ? { ref_type: req.ref.type, ref_id: req.ref.id } : {}
    let error: unknown = null
    if (x.kind === 'room') ({ error } = await sb.from('sn_trip_messages').insert({ trip_id: x.id, user_id: me.profile.id, body, ...ref }))
    else {
      let thread = x.id
      if (x.kind === 'person') { const r = await sb.rpc('sn_start_thread', { p_other: x.id }); thread = r.data as string; error = r.error }
      if (!error) ({ error } = await sb.from('sn_dms').insert({ thread_id: thread, sender: me.profile.id, body, ...ref }))
    }
    setBusy(null)
    if (error) { toast(t('something_wrong')); return }
    try { navigator.vibrate?.(10) } catch { /* ignore */ }
    setSent((s) => new Set(s).add(x.key))
  }

  const list = q.trim().length >= 2 ? [...(targets ?? []).filter((x) => x.name.toLowerCase().includes(q.toLowerCase())), ...found.filter((f) => !(targets ?? []).some((x) => x.name === f.name))] : targets ?? []
  const apps = [
    { name: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(req.title + ' ' + full)}` },
    { name: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(full)}&text=${encodeURIComponent(req.title)}` },
    { name: 'X', href: `https://x.com/intent/post?url=${encodeURIComponent(full)}&text=${encodeURIComponent(req.title)}` },
    { name: 'Email', href: `mailto:?subject=${encodeURIComponent(req.title)}&body=${encodeURIComponent(full)}` },
  ]
  return (
    <Sheet open onClose={onClose} title={t('share_title')}>
      {me && <>
        <div className="eyebrow muted mb-2">{t('share_inside')}</div>
        <div className="relative mb-3"><Search className="muted absolute left-3.5 top-3 size-5" /><input className="field pl-11" placeholder={t('share_search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!targets ? <Spinner /> : list.length === 0 ? <p className="muted py-3 text-sm">{t('share_none')}</p> : (
          <ul className="max-h-64 space-y-1 overflow-y-auto">{list.map((x) => (
            <li key={x.key} className="flex items-center gap-3 rounded-2xl px-1 py-1.5">
              {x.kind === 'room' ? <span className="grid size-11 place-items-center rounded-full bg-teal-800 text-white dark:bg-white/10"><Users className="size-5" /></span> : <Avatar url={x.avatar} name={x.name} size={44} />}
              <div className="min-w-0 flex-1"><div className="truncate font-semibold">{x.name}</div><div className="muted truncate text-xs">{x.sub}</div></div>
              <button onClick={() => send(x)} disabled={busy === x.key} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition active:scale-95 ${sent.has(x.key) ? 'bg-sand-100 text-ink-700 dark:bg-white/10 dark:text-white/70' : 'bg-marigold-500 text-ink-900'}`}>
                {sent.has(x.key) ? <><Check className="size-4" />{t('share_sent')}</> : <><Send className="size-4" />{t('send')}</>}
              </button>
            </li>))}
          </ul>)}
        <div className="my-4 h-px bg-black/10 dark:bg-white/10" />
      </>}
      <div className="eyebrow muted mb-3">{t('share_outside')}</div>
      <div className="grid grid-cols-4 gap-3 text-center text-[12px] font-semibold">
        {apps.map((a) => <a key={a.name} href={a.href} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-1.5"><span className="grid size-14 place-items-center rounded-2xl border hairline bg-white/60 dark:bg-white/[.05]"><MessageCircle className="size-6" /></span>{a.name}</a>)}
        <button onClick={() => navigator.clipboard.writeText(full).then(() => toast(t('share_copied')))} className="flex flex-col items-center gap-1.5"><span className="grid size-14 place-items-center rounded-2xl border hairline bg-white/60 dark:bg-white/[.05]"><Copy className="size-6" /></span>{t('share_copy')}</button>
        {'share' in navigator && <button onClick={() => navigator.share({ title: req.title, url: full }).catch(() => {})} className="flex flex-col items-center gap-1.5"><span className="grid size-14 place-items-center rounded-2xl border hairline bg-white/60 dark:bg-white/[.05]"><Share2 className="size-6" /></span>{t('share_more')}</button>}
      </div>
    </Sheet>
  )
}
