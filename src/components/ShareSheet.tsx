import { useEffect, useState } from 'react'
import { Check, Copy, Search, Send, Share2, Users, MessageCircle, Mail } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { SharedCard } from './SharedCard'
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

  const [picked, setPicked] = useState<Target[]>([])
  const [note, setNote] = useState('')
  const toggle = (x: Target) => { if (sent.has(x.key)) return; try { navigator.vibrate?.(6) } catch { /* ignore */ } setPicked((p) => (p.some((y) => y.key === x.key) ? p.filter((y) => y.key !== x.key) : [...p, x])) }
  async function deliver(x: Target, extra: string): Promise<boolean> {
    if (!me) return false
    const body = `${req.title}\n${full}`
    const ref = req.ref ? { ref_type: req.ref.type, ref_id: req.ref.id } : {}
    let error: unknown = null
    if (x.kind === 'room') {
      ({ error } = await sb.from('sn_trip_messages').insert({ trip_id: x.id, user_id: me.profile.id, body, ...ref }))
      if (!error && extra) ({ error } = await sb.from('sn_trip_messages').insert({ trip_id: x.id, user_id: me.profile.id, body: extra }))
    } else {
      let thread = x.id
      if (x.kind === 'person') { const r = await sb.rpc('sn_start_thread', { p_other: x.id }); thread = r.data as string; error = r.error }
      if (!error) ({ error } = await sb.from('sn_dms').insert({ thread_id: thread, sender: me.profile.id, body, ...ref }))
      if (!error && extra) ({ error } = await sb.from('sn_dms').insert({ thread_id: thread, sender: me.profile.id, body: extra }))
    }
    return !error
  }
  async function sendPicked() {
    if (!picked.length || busy) return
    setBusy('all')
    const extra = note.trim()
    const ok: string[] = []
    for (const x of picked) if (await deliver(x, extra)) ok.push(x.key)
    setBusy(null)
    if (ok.length < picked.length) toast(t('something_wrong'))
    if (ok.length) { try { navigator.vibrate?.(12) } catch { /* ignore */ } toast(t('so_share_sent_n', { n: ok.length })) }
    setSent((s) => { const n = new Set(s); ok.forEach((k) => n.add(k)); return n })
    setPicked((p) => p.filter((x) => !ok.includes(x.key))); if (ok.length === picked.length) setNote('')
  }

  const list = q.trim().length >= 2 ? [...(targets ?? []).filter((x) => x.name.toLowerCase().includes(q.toLowerCase())), ...found.filter((f) => !(targets ?? []).some((x) => x.name === f.name))] : targets ?? []
  const apps = [
    { name: 'WhatsApp', bg: 'bg-[#1f9d55]', icon: <MessageCircle className="size-6" />, href: `https://wa.me/?text=${encodeURIComponent(req.title + ' ' + full)}` },
    { name: 'Telegram', bg: 'bg-[#2a8bd0]', icon: <Send className="size-6" />, href: `https://t.me/share/url?url=${encodeURIComponent(full)}&text=${encodeURIComponent(req.title)}` },
    { name: 'X', bg: 'bg-ink-900 dark:bg-white/15', icon: <span className="text-lg font-black">X</span>, href: `https://x.com/intent/post?url=${encodeURIComponent(full)}&text=${encodeURIComponent(req.title)}` },
    { name: 'Email', bg: 'bg-teal-700', icon: <Mail className="size-6" />, href: `mailto:?subject=${encodeURIComponent(req.title)}&body=${encodeURIComponent(full)}` },
  ]
  const tile = (bg: string) => `grid size-14 place-items-center rounded-full text-white ${bg}`
  return (
    <Sheet open onClose={onClose} title={t('share_title')}>
      {req.ref && <div className="mb-4 flex justify-center"><div className="pointer-events-none"><SharedCard type={req.ref.type} id={req.ref.id} body={`${req.title}\n${full}`} /></div></div>}
      {me && <>
        <div className="relative mb-3"><Search className="muted absolute left-3.5 top-3 size-5" /><input className="field pl-11" placeholder={t('share_search')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="eyebrow muted mb-2">{q.trim().length >= 2 ? t('share_inside') : t('so_share_recent')}</div>
        {!targets ? <Spinner /> : list.length === 0 ? <p className="muted py-3 text-sm">{t('share_none')}</p> : (
          <ul className="grid max-h-64 grid-cols-4 gap-x-2 gap-y-4 overflow-y-auto pb-1 pt-1">{list.map((x) => {
            const on = picked.some((y) => y.key === x.key); const done = sent.has(x.key)
            return (
              <li key={x.key}>
                <button onClick={() => toggle(x)} disabled={done} aria-pressed={on} className="press flex w-full flex-col items-center gap-1.5 text-center">
                  <span className="relative">
                    <span className={`block rounded-full p-[2px] transition ${on ? 'bg-marigold-500' : 'bg-transparent'}`}>
                      {x.kind === 'room' ? <span className="grid size-14 place-items-center rounded-full bg-ink-900 text-marigold-400 dark:bg-white/10"><Users className="size-6" /></span> : <Avatar url={x.avatar} name={x.name} size={56} />}
                    </span>
                    <AnimatePresence>{(on || done) && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className={`absolute -bottom-0.5 -right-0.5 grid size-6 place-items-center rounded-full ring-2 ring-sand-50 dark:ring-night-900 ${done ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'bg-marigold-500 text-ink-900'}`}><Check className="size-3.5" strokeWidth={3} /></motion.span>}</AnimatePresence>
                  </span>
                  <span className="line-clamp-2 w-full text-[11.5px] font-semibold leading-tight">{x.name}</span>
                  <span className="muted -mt-1 w-full truncate text-[10px]">{done ? t('share_sent') : x.sub}</span>
                </button>
              </li>)
          })}</ul>)}
        <AnimatePresence>{picked.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="flex items-center gap-2 pt-3">
              <input className="field" placeholder={t('msg_ph')} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendPicked()} />
              <button onClick={sendPicked} disabled={busy === 'all'} className="press inline-flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-marigold-500 px-5 text-sm font-bold text-ink-900">
                <Send className="size-4" />{picked.length > 1 ? `${t('send')} · ${picked.length}` : t('send')}
              </button>
            </div>
          </motion.div>)}
        </AnimatePresence>
        <div className="my-4 h-px bg-black/10 dark:bg-white/10" />
      </>}
      <div className="eyebrow muted mb-3">{t('share_outside')}</div>
      <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1 text-center text-[12px] font-semibold">
        {apps.map((a) => <a key={a.name} href={a.href} target="_blank" rel="noopener noreferrer" className="press flex w-16 shrink-0 flex-col items-center gap-1.5"><span className={tile(a.bg)}>{a.icon}</span>{a.name}</a>)}
        <button onClick={() => navigator.clipboard.writeText(full).then(() => toast(t('share_copied')))} className="press flex w-16 shrink-0 flex-col items-center gap-1.5"><span className="grid size-14 place-items-center rounded-full border hairline bg-white/60 dark:bg-white/[.05]"><Copy className="size-6" /></span>{t('share_copy')}</button>
        {'share' in navigator && <button onClick={() => navigator.share({ title: req.title, url: full }).catch(() => {})} className="press flex w-16 shrink-0 flex-col items-center gap-1.5"><span className="grid size-14 place-items-center rounded-full border hairline bg-white/60 dark:bg-white/[.05]"><Share2 className="size-6" /></span>{t('share_more')}</button>}
      </div>
    </Sheet>
  )
}
