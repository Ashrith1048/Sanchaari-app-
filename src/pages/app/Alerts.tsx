import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago } from '../../lib/format'
import { Avatar, Button, Empty, Spinner, TopBar } from '../../components/ui'

type N = { id: number; kind: string; entity_id: string | null; data: Record<string, string | number>; read_at: string | null; created_at: string; actor: Profile | null }

export function notifLink(n: { kind: string; entity_id: string | null; actor?: Profile | null }, host = false) {
  switch (n.kind) {
    case 'follow': return n.actor ? `/app/u/${n.actor.handle}` : '/app'
    case 'like': case 'comment': case 'post_removed': return `/app/p/${n.entity_id}`
    case 'request': case 'paid': case 'left': return host ? `/host/trips/${n.entity_id}` : `/app/trips?tab=listed`
    case 'approved': case 'confirmed': case 'declined': case 'trip_cancelled': return `/app/trip/${n.entity_id}`
    case 'sos': return host ? `/host/room/${n.entity_id}` : `/app/room/${n.entity_id}`
    default: return host ? '/host' : '/app'
  }
}

export default function Alerts({ host = false }: { host?: boolean }) {
  const { t, lang } = useT(); const { me, refresh } = useAuth()
  const [list, setList] = useState<N[] | null>(null)
  const load = () => me && sb.from('sn_notifications').select(`*, actor:sn_profiles!sn_notifications_actor_id_fkey(${PROFILE_COLS})`).eq('user_id', me.profile.id).order('created_at', { ascending: false }).limit(80).then(({ data }) => setList((data ?? []) as N[]))
  useEffect(() => { load() }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => {
    if (!me) return
    const ch = sb.channel('notif-' + me.profile.id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_notifications', filter: `user_id=eq.${me.profile.id}` }, () => { load(); refresh() }).subscribe()
    return () => { sb.removeChannel(ch) }
  }, [me?.profile.id]) // eslint-disable-line
  const readAll = async () => { if (!me) return; await sb.from('sn_notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me.profile.id).is('read_at', null); load(); refresh() }
  if (!me) return <><TopBar title={t('nav_alerts')} /><Empty text={t('guest_join')} /></>
  return (
    <div className="mx-auto max-w-xl">
      {!host && <TopBar title={t('nav_alerts')} right={<Button size="sm" variant="ghost" onClick={readAll}>{t('mark_read')}</Button>} />}
      {host && <div className="flex justify-end p-2"><Button size="sm" variant="ghost" onClick={readAll}>{t('mark_read')}</Button></div>}
      {!list ? <Spinner /> : list.length === 0 ? <Empty icon={<Bell className="size-8" />} text={t('no_alerts')} /> : <ul>{list.map((n) => (
        <li key={n.id}><Link to={notifLink(n, host)} onClick={() => !n.read_at && sb.from('sn_notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id)} className={`flex items-center gap-3 px-4 py-3 ${n.read_at ? '' : 'bg-teal-50/70 dark:bg-night-900'} ${n.kind === 'sos' ? 'border-l-4 border-red-600' : ''}`}>
          <Avatar url={n.actor?.avatar_url} name={n.actor?.name ?? 'S'} size={40} />
          <p className="flex-1 text-[15px]">{t('n_' + n.kind, { name: n.actor?.name ?? 'Sanchaari', title: String(n.data?.title ?? ''), text: String(n.data?.text ?? '') })}</p>
          <span className="muted text-xs">{ago(n.created_at, lang)}</span>
        </Link></li>
      ))}</ul>}
    </div>
  )
}
