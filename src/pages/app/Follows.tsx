import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Search, Users, Lock } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { Avatar, Button, Empty, Seg, Shimmer, TopBar, Verified, useToast } from '../../components/ui'
import { Rise } from '../../components/fx'
import { useGuestGate } from '../../components/AppShell'
import { vibeMatch, type Taste } from '../../lib/vibe'

type Row = { id: string; handle: string; name: string; avatar_url: string | null; home_city: string; account_type: string; verified: boolean; is_following: boolean; follows_me: boolean; is_me: boolean }

/** Followers and Following, like Instagram: tabs, search, tap a person to open them, follow back or remove from the list. */
export default function Follows() {
  const { handle } = useParams(); const { t } = useT(); const { me, refresh } = useAuth(); const toast = useToast(); const gate = useGuestGate()
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('tab') === 'following' ? 'following' : 'followers') as 'followers' | 'following'
  const [rows, setRows] = useState<Row[] | null>(null)
  const [locked, setLocked] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [tot, setTot] = useState<{ followers: number; following: number } | null>(null)
  const [match, setMatch] = useState<Record<string, number>>({})
  const mineList = me?.profile.handle === handle

  useEffect(() => {
    setRows(null)
    sb.rpc('sn_get_profile', { p_handle: handle }).then(({ data }) => {
      const d = data as { can_see: boolean; followers: number; following: number } | null
      setLocked(!!d && !d.can_see); if (d) setTot({ followers: d.followers, following: d.following })
    })
    sb.rpc('sn_follow_list', { p_handle: handle, p_kind: tab }).then(({ data }) => {
      const list = (data ?? []) as Row[]; setRows(list)
      // vibe match with each person on the list, worked out from the same taste answers the profile uses
      const ids = list.filter((r) => !r.is_me).map((r) => r.id).slice(0, 200)
      if (!me || !ids.length) { setMatch({}); return }
      sb.from('sn_profiles').select('id,likes,dislikes,vibe,travel_styles').in('id', ids).then(({ data: tx }) => {
        const out: Record<string, number> = {}
        for (const x of (tx ?? []) as (Taste & { id: string })[]) { const v = vibeMatch(me.profile as Taste, x); if (v != null) out[x.id] = v }
        setMatch(out)
      })
    })
  }, [handle, tab, me?.profile.id])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (rows ?? []).filter((r) => !s || r.name.toLowerCase().includes(s) || r.handle.toLowerCase().includes(s))
  }, [rows, q])

  const toggle = async (r: Row) => {
    if (!gate() || !me) return
    setBusy(r.id)
    const was = r.is_following
    setRows((x) => x?.map((y) => (y.id === r.id ? { ...y, is_following: !was } : y)) ?? null)
    const res = was ? await sb.from('sn_follows').delete().match({ follower: me.profile.id, followee: r.id }) : await sb.from('sn_follows').insert({ follower: me.profile.id, followee: r.id })
    setBusy(null)
    if (res.error) { setRows((x) => x?.map((y) => (y.id === r.id ? { ...y, is_following: was } : y)) ?? null); toast(t('something_wrong')) } else refresh()
  }
  // On your own Followers list you can remove someone, as on Instagram. They are not told.
  const remove = async (r: Row) => {
    if (!me || !confirm(t('fl_remove_confirm', { name: r.name }))) return
    setBusy(r.id)
    const { error } = await sb.from('sn_follows').delete().match({ follower: r.id, followee: me.profile.id })
    setBusy(null)
    if (error) { toast(t('something_wrong')); return }
    setRows((x) => x?.filter((y) => y.id !== r.id) ?? null); setTot((x) => (x ? { ...x, followers: Math.max(0, x.followers - 1) } : x)); toast(t('fl_removed')); refresh()
  }

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <TopBar title={'@' + handle} />
      <div className="sticky top-16 z-20 space-y-3 bg-sand-50/90 px-5 pb-3 pt-2 backdrop-blur-xl dark:bg-night-950/85">
        <Seg value={tab} onChange={(v) => setSp((p) => { p.set('tab', v); return p }, { replace: true })} options={[{ v: 'followers', l: tot ? `${tot.followers.toLocaleString('en-IN')} ${tot.followers === 1 ? t('pf_follower_one') : t('followers')}` : t('followers') }, { v: 'following', l: tot ? `${tot.following.toLocaleString('en-IN')} ${t('following_tab')}` : t('following_tab') }]} />
        <div className="relative"><Search className="muted absolute left-3.5 top-3 size-5" /><input className="field pl-11" placeholder={t('fl_search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('fl_search')} /></div>
      </div>
      {locked ? <Empty icon={<Lock className="size-8" />} text={t('private_profile')} />
        : !rows ? <div className="space-y-4 px-5 pt-3">{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3"><Shimmer className="size-12 rounded-full" /><div className="flex-1 space-y-2"><Shimmer className="h-3 w-36" /><Shimmer className="h-2.5 w-24" /></div></div>)}</div>
        : list.length === 0 ? <Empty icon={<Users className="size-8" />} text={q ? t('no_results') : tab === 'followers' ? t('fl_none_followers') : t('fl_none_following')} />
        : <ul className="px-5 pt-1">{list.map((r, i) => (
          <Rise key={r.id} i={i}><li className="flex items-center gap-3 py-2.5">
            <Link to={`/app/u/${r.handle}`} className="press flex min-w-0 flex-1 items-center gap-3">
              <span className="relative shrink-0"><Avatar url={r.avatar_url} name={r.name || r.handle} size={50} />{match[r.id] != null && <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-px text-[9.5px] font-extrabold tabular-nums shadow ${match[r.id] >= 70 ? 'bg-marigold-500 text-ink-900' : 'bg-night-900 text-sand-100'}`} title={t('fl_match', { n: match[r.id] })}>{match[r.id]}%</span>}</span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5"><span className="truncate font-bold">{r.name || '@' + r.handle}</span>{r.verified && <Verified />}{r.account_type === 'host' && <span className="rounded-md bg-marigold-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-marigold-700 dark:text-marigold-400">Host</span>}</span>
                <span className="muted block truncate text-[13px]">@{r.handle}{r.home_city ? ' · ' + r.home_city : ''}{r.follows_me && !r.is_me ? ' · ' + t('follows_you') : ''}</span>
              </span>
            </Link>
            {!r.is_me && (mineList && tab === 'followers'
              ? <div className="flex gap-2">
                  {!r.is_following && <Button size="sm" busy={busy === r.id} onClick={() => toggle(r)}>{t('follow_back')}</Button>}
                  <Button size="sm" variant="outline" disabled={busy === r.id} onClick={() => remove(r)}>{t('fl_remove')}</Button>
                </div>
              : <Button size="sm" variant={r.is_following ? 'outline' : 'primary'} busy={busy === r.id} onClick={() => toggle(r)}>{r.is_following ? t('following') : r.follows_me ? t('follow_back') : t('follow')}</Button>)}
          </li></Rise>))}
        </ul>}
    </div>
  )
}
