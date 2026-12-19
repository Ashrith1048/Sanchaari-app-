import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, TrainFront, Bus, Award, MessageCircle, Heart, UserPlus, Ticket, ShieldAlert, Lightbulb, Users, BellRing } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago, todayIST } from '../../lib/format'
import { Avatar, Button, Empty, Spinner, TopBar } from '../../components/ui'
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
const KIND_ICON: Record<string, typeof Bell> = { follow: UserPlus, like: Heart, comment: MessageCircle, dm: MessageCircle, dm_request: MessageCircle, room: Users, request: Ticket, approved: Ticket, paid: Ticket, confirmed: Ticket, declined: Ticket, trip_cancelled: Ticket, tip_helpful: Lightbulb, tip_approved: Lightbulb, tip_rejected: Lightbulb, alert_confirmed: ShieldAlert, alert_approved: ShieldAlert, alert_rejected: ShieldAlert, badge: Award, sos: ShieldAlert }

export default function Alerts({ host = false }: { host?: boolean }) {
  const { t, lang } = useT(); const { me, refresh } = useAuth()
  const [list, setList] = useState<N[] | null>(null)
  const [push, setPush] = useState<PushState | null>(null)
  const load = () => me && sb.from('sn_notifications').select(`*, actor:sn_profiles!sn_notifications_actor_id_fkey(${PROFILE_COLS})`).eq('user_id', me.profile.id).order('created_at', { ascending: false }).limit(100).then(({ data }) => setList((data ?? []) as N[]))
  useEffect(() => { load(); pushState().then(setPush) }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => {
    if (!me) return
    const ch = sb.channel('notif-' + me.profile.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_notifications', filter: `user_id=eq.${me.profile.id}` }, () => { load(); refresh() }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [me?.profile.id]) // eslint-disable-line
  const readAll = async () => { if (!me) return; await sb.from('sn_notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me.profile.id).is('read_at', null); load(); refresh() }
  if (!me) return <><TopBar title={t('act_title')} /><Empty text={t('guest_join')} /></>

  const today = todayIST()
  const day = (d: string) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const groups: [string, N[]][] = [[t('act_today'), []], [t('act_week'), []], [t('act_earlier'), []]]
  for (const n of list ?? []) { const d = day(n.created_at); const age = (new Date(today).getTime() - new Date(d).getTime()) / 86400000; groups[d === today ? 0 : age < 7 ? 1 : 2][1].push(n) }
  const text = (n: N) => {
    const key = n.kind === 'room' ? 'n_room_msg' : 'n_' + n.kind
    return t(key, { name: n.actor?.name ?? 'Sanchaari', title: String(n.data?.title ?? ''), text: String(n.data?.text ?? n.data?.preview ?? ''), badge: n.kind === 'badge' ? t('badge_' + n.entity_id) : '' })
  }
  return (
    <div className="mx-auto max-w-xl pb-8">
      {!host && <TopBar title={t('act_title')} right={<Button size="sm" variant="ghost" onClick={readAll}>{t('mark_read')}</Button>} />}
      {host && <div className="flex justify-end p-2"><Button size="sm" variant="ghost" onClick={readAll}>{t('mark_read')}</Button></div>}
      {push && push !== 'on' && <div className="card mx-4 mt-3 flex items-center gap-3 p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><BellRing className="size-5" /></span>
        <div className="min-w-0 flex-1"><div className="font-bold">{t('push_on')}</div><div className="muted text-[13px]">{push === 'blocked' ? t('push_blocked') : push === 'unsupported' ? t('push_unsupported') : t('push_on_sub')}</div></div>
        {push === 'off' && <Button size="sm" onClick={async () => setPush(await enablePush(me.profile.id))}>{t('push_on').split(' ').slice(0, 2).join(' ')}</Button>}
      </div>}
      {!list ? <Spinner /> : list.length === 0 ? <Empty icon={<Bell className="size-8" />} text={t('act_empty')} /> : groups.filter(([, l]) => l.length).map(([g, l]) => (
        <section key={g} className="mt-4">
          <h2 className="eyebrow muted px-4 pb-1">{g}</h2>
          <ul>{l.map((n) => { const I = n.kind === 'connect' || n.kind === 'connect_accepted' ? (n.data?.mode === 'bus' ? Bus : TrainFront) : KIND_ICON[n.kind] ?? Bell; const bt = n.kind === 'badge' ? BADGES[n.entity_id ?? ''] : null; return (
            <li key={n.id}><Link to={notifLink(n, host, me.profile.handle)} onClick={() => !n.read_at && sb.from('sn_notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id).then(() => refresh())} className={`flex items-center gap-3 px-4 py-3 transition active:bg-black/5 ${n.read_at ? '' : 'bg-marigold-500/[.07]'} ${n.kind === 'sos' ? 'border-l-4 border-red-600' : ''}`}>
              <div className="relative">
                {n.actor ? <Avatar url={n.actor.avatar_url} name={n.actor.name} size={44} /> : <span className="grid size-11 place-items-center rounded-full border-4 border-double" style={{ borderColor: bt?.tone ?? '#888', color: bt?.tone ?? undefined }}>{bt ? <bt.icon className="size-5" /> : <Bell className="size-5" />}</span>}
                {n.actor && <span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-ink-900 text-white ring-2 ring-sand-50 dark:bg-white dark:text-ink-900 dark:ring-night-950"><I className="size-3.5" /></span>}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] leading-snug">{text(n)}</p>
                {(n.kind === 'connect' && n.data?.train_no) ? <p className="muted mt-0.5 text-xs">{n.data.train_no} {n.data.train_name} · {n.data.to_city}</p> : n.data?.preview ? <p className="muted mt-0.5 truncate text-xs">{String(n.data.preview)}</p> : null}
              </div>
              <span className="muted shrink-0 text-xs">{ago(n.created_at, lang)}</span>
              {!n.read_at && <span className="size-2 shrink-0 rounded-full bg-marigold-500" />}
            </Link></li>) })}</ul>
        </section>))}
    </div>
  )
}
