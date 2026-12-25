import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Bell, TrainFront, Bus, Award, MessageCircle, Heart, UserPlus, Ticket, ShieldAlert, Lightbulb, Users, BellRing, CheckCheck, ChevronRight, BadgeCheck, Trash2 } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Shimmer, TopBar } from '../../components/ui'
import { enablePush, pushState, type PushState } from '../../lib/push'
import { BADGES } from '../../lib/badges'

type N = { id: number; kind: string; entity_id: string | null; data: Record<string, string | number>; read_at: string | null; created_at: string; actor: Profile | null }

export function notifLink(n: { kind: string; entity_id: string | null; actor?: Profile | null; data?: Record<string, string | number> }, host = false, me?: string) {
  switch (n.kind) {
    case 'follow': return n.actor ? `/app/u/${n.actor.handle}` : '/app'
    case 'like': case 'comment': case 'post_removed': return `/app/p/${n.entity_id}`
    case 'request': case 'paid': case 'left': return host ? `/host/trips/${n.entity_id}` : `/app/trips?tab=listed`
    case 'approved': case 'confirmed': case 'declined': case 'trip_cancelled': return `/app/trip/${n.entity_id}`
    case 'sos': return host ? `/host/room/${n.entity_id}` : `/app/room/${n.entity_id}`
    case 'room': return host ? `/host/room/${n.entity_id}` : `/app/room/${n.entity_id}`
    case 'dm': case 'dm_request': case 'connect_accepted': return `/app/m/${n.entity_id}`
    case 'connect': return '/app/connect?tab=mine'
    case 'badge': return me ? `/app/u/${me}/passport` : '/app'
    case 'tip_helpful': case 'tip_approved': case 'tip_rejected': case 'alert_confirmed': case 'alert_approved': case 'alert_rejected': return '/app/map'
    default: return host ? '/host' : '/app'
  }
}
const KIND_ICON: Record<string, typeof Bell> = { follow: UserPlus, like: Heart, comment: MessageCircle, dm: MessageCircle, dm_request: MessageCircle, room: Users, request: Ticket, approved: Ticket, paid: Ticket, confirmed: Ticket, declined: Ticket, trip_cancelled: Ticket, tip_helpful: Lightbulb, tip_approved: Lightbulb, tip_rejected: Lightbulb, alert_confirmed: ShieldAlert, alert_approved: ShieldAlert, alert_rejected: ShieldAlert, badge: Award, sos: ShieldAlert, left: Ticket, post_removed: Trash2, host_approved: BadgeCheck, host_rejected: BadgeCheck, host_suspended: ShieldAlert }

export default function Alerts({ host = false }: { host?: boolean }) {
  const { t, lang } = useT(); const { me, refresh } = useAuth(); const reduce = useReducedMotion()
  const [list, setList] = useState<N[] | null>(null)
  const [push, setPush] = useState<PushState | null>(null)
  const [only, setOnly] = useState<'all' | 'unread'>('all')
  const fresh = useRef<Set<number>>(new Set())
  const loaded = useRef(false)
  const load = () => me && sb.from('sn_notifications').select(`*, actor:sn_profiles!sn_notifications_actor_id_fkey(${PROFILE_COLS})`).eq('user_id', me.profile.id).order('created_at', { ascending: false }).limit(100).then(({ data }) => {
    const rows = (data ?? []) as N[]
    setList((old) => {
      if (old && loaded.current) { const known = new Set(old.map((x) => x.id)); for (const r of rows) if (!known.has(r.id)) fresh.current.add(r.id) }
      loaded.current = true
      return rows
    })
  })
  useEffect(() => { load(); pushState().then(setPush) }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => {
    if (!me) return
    const ch = sb.channel('notif-' + me.profile.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_notifications', filter: `user_id=eq.${me.profile.id}` }, () => { load(); refresh() }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [me?.profile.id]) // eslint-disable-line
  const readAll = async () => {
    if (!me) return
    const now = new Date().toISOString()
    setList((l) => l?.map((n) => (n.read_at ? n : { ...n, read_at: now })) ?? l)
    await sb.from('sn_notifications').update({ read_at: now }).eq('user_id', me.profile.id).is('read_at', null); refresh()
  }
  const readOne = (n: N) => {
    if (n.read_at) return
    const now = new Date().toISOString()
    setList((l) => l?.map((x) => (x.id === n.id ? { ...x, read_at: now } : x)) ?? l)
    sb.from('sn_notifications').update({ read_at: now }).eq('id', n.id).then(() => refresh())
  }
  if (!me) return <><TopBar title={t('act_title')} /><Empty text={t('guest_join')} /></>

  const unreadN = (list ?? []).filter((n) => !n.read_at).length
  const shown = (list ?? []).filter((n) => only === 'all' || !n.read_at)
  const today = todayIST()
  const day = (d: string) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const groups: [string, N[]][] = [[t('act_today'), []], [t('act_week'), []], [t('act_earlier'), []]]
  for (const n of shown) { const d = day(n.created_at); const age = (new Date(today).getTime() - new Date(d).getTime()) / 86400000; groups[d === today ? 0 : age < 7 ? 1 : 2][1].push(n) }
  const text = (n: N) => {
    const key = n.kind === 'room' ? 'n_room_msg' : 'n_' + n.kind
    const out = t(key, { name: n.actor?.name ?? 'Sanchaari', title: String(n.data?.title ?? ''), text: String(n.data?.text ?? n.data?.preview ?? ''), badge: n.kind === 'badge' ? t('badge_' + n.entity_id) : '' })
    return out === key ? t('so_n_generic') : out
  }
  const markBtn = unreadN > 0 ? <Button size="sm" variant="ghost" onClick={readAll}><CheckCheck className="size-4" />{t('mark_read')}</Button> : undefined
  let idx = 0
  return (
    <div className="mx-auto max-w-xl pb-8">
      {!host && <TopBar title={t('act_title')} right={markBtn} />}
      {host && markBtn && <div className="flex justify-end p-2">{markBtn}</div>}
      <div className="flex items-center gap-2 px-5 pt-3">
        {(['all', 'unread'] as const).map((k) => (
          <button key={k} onClick={() => setOnly(k)} aria-pressed={only === k} className={`press relative h-9 rounded-full px-4 text-[13px] font-bold transition-colors ${only === k ? 'text-sand-50 dark:text-ink-900' : 'border hairline'}`}>
            {only === k && <motion.span layoutId="act-chip" className="absolute inset-0 rounded-full bg-ink-900 dark:bg-sand-50" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative">{t(k === 'all' ? 'so_act_all' : 'so_act_unread')}{k === 'unread' && unreadN > 0 && <span className="ml-1.5 rounded-full bg-marigold-500 px-1.5 text-[11px] text-ink-900">{unreadN}</span>}</span>
          </button>))}
      </div>
      {push && push !== 'on' && <div className="card mx-5 mt-4 flex items-center gap-3 p-5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><BellRing className="size-5" /></span>
        <div className="min-w-0 flex-1"><div className="font-bold">{t('push_on')}</div><div className="muted text-[13px]">{push === 'blocked' ? t('push_blocked') : push === 'unsupported' ? t('push_unsupported') : t('push_on_sub')}</div></div>
        {push === 'off' && <Button size="sm" onClick={async () => setPush(await enablePush(me.profile.id))}>{t('push_on').split(' ').slice(0, 2).join(' ')}</Button>}
      </div>}
      {!list ? <ul className="mt-4 space-y-1 px-5">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} className="flex items-center gap-3 py-2.5"><Shimmer className="size-11 rounded-full" /><div className="flex-1 space-y-2"><Shimmer className="h-3.5 w-4/5 rounded" /><Shimmer className="h-3 w-1/3 rounded" /></div></li>)}</ul>
        : shown.length === 0 ? <Empty icon={<Bell className="size-8" />} text={only === 'unread' && list.length ? t('so_act_none_unread') : t('act_empty')} />
        : groups.filter(([, l]) => l.length).map(([g, l]) => (
        <section key={g} className="mt-5">
          <h2 className="flex items-center justify-between px-5 py-1.5"><span className="font-display text-[17px]">{g}</span>{g === t('act_today') && l.some((n) => !n.read_at) && <span className="text-[11px] font-bold text-marigold-600 dark:text-marigold-400">{t('so_act_new', { n: l.filter((n) => !n.read_at).length })}</span>}</h2>
          <ul>{l.map((n) => {
            const I = n.kind === 'connect' || n.kind === 'connect_accepted' ? (n.data?.mode === 'bus' ? Bus : TrainFront) : KIND_ICON[n.kind] ?? Bell
            const bt = n.kind === 'badge' ? BADGES[n.entity_id ?? ''] : null
            const to = notifLink(n, host, me.profile.handle)
            const i = idx++
            const isNew = fresh.current.has(n.id)
            return (
            <motion.li key={n.id} layout={!reduce} initial={reduce ? false : isNew ? { opacity: 0, y: -12, scale: 0.98 } : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: isNew ? 0 : Math.min(i, 10) * 0.025, type: 'spring', stiffness: 380, damping: 32 }}
              className={`relative flex items-center gap-3 px-5 py-3 transition-colors ${n.read_at ? '' : 'bg-marigold-500/[.08]'} ${n.kind === 'sos' ? 'border-l-4 border-red-600 bg-red-500/[.06]' : ''}`}>
              <div className="relative shrink-0">
                {n.actor ? <Link to={`/app/u/${n.actor.handle}`} onClick={() => readOne(n)} className="press block" aria-label={n.actor.name}><Avatar url={n.actor.avatar_url} name={n.actor.name} size={46} /></Link>
                  : <span className="grid size-[46px] place-items-center rounded-full border-4 border-double" style={{ borderColor: bt?.tone ?? '#FFC400', color: bt?.tone ?? undefined }}>{bt ? <bt.icon className="size-5" /> : <I className="size-5" />}</span>}
                {n.actor && <span className={`pointer-events-none absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full ring-2 ring-sand-50 dark:ring-night-950 ${n.kind === 'sos' ? 'bg-red-600 text-white' : n.kind === 'like' ? 'bg-marigold-500 text-ink-900' : 'bg-ink-900 text-white dark:bg-white dark:text-ink-900'}`}><I className="size-3.5" /></span>}
              </div>
              <Link to={to} onClick={() => readOne(n)} className="press flex min-w-0 flex-1 items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className={`text-[14.5px] leading-snug ${n.read_at ? '' : 'font-semibold'}`}>{text(n)}</p>
                  {(n.kind === 'connect' && n.data?.train_no) ? <p className="muted mt-0.5 flex items-center gap-1 text-xs"><I className="size-3" /><span className="font-mono">{n.data.train_no}</span> {n.data.train_name} · {n.data.to_city}</p> : n.data?.preview ? <p className="muted mt-0.5 truncate text-xs">{String(n.data.preview)}</p> : null}
                  <span className="muted mt-0.5 block text-[11.5px]">{ago(n.created_at, lang)}</span>
                </div>
                {!n.read_at && <span className="size-2.5 shrink-0 rounded-full bg-marigold-500" aria-label={t('so_act_unread')} />}
                <ChevronRight className="muted size-4 shrink-0" />
              </Link>
            </motion.li>) })}</ul>
        </section>))}
    </div>
  )
}
