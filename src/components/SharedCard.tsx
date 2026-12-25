import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, MapPin, Award, Image as ImageIcon } from 'lucide-react'
import { sb } from '../lib/supabase'
import { fmtRange, img } from '../lib/format'
import { useT } from '../lib/i18n'

/*
  A post, trip, place or badge shared into a chat or a trip room shows as a tappable preview card,
  the way Instagram shows a shared post in DMs, instead of a bare link.
*/
type Preview = { to: string; title: string; sub?: string; photo?: string | null; kind: string }
const cache = new Map<string, Preview | null>()

export function SharedCard({ type, id, body, mine }: { type: string; id: string; body: string; mine?: boolean }) {
  const { t, lang } = useT()
  const key = type + ':' + id
  const [p, setP] = useState<Preview | null | undefined>(cache.get(key))
  useEffect(() => {
    if (cache.has(key)) { setP(cache.get(key)); return }
    let off = false
    ;(async () => {
      let out: Preview | null = null
      if (type === 'post') {
        const { data } = await sb.from('sn_posts').select('id,caption,media,author:sn_profiles!sn_posts_user_id_fkey(name,handle)').eq('id', id).maybeSingle()
        const d = data as unknown as { id: string; caption: string; media: { url: string; type: string }[]; author: { name: string; handle: string } | null } | null
        if (d) out = { kind: t('share_k_post'), to: `/app/p/${d.id}`, title: d.author?.name ?? t('share_k_post'), sub: d.caption, photo: d.media?.find((m) => m.type !== 'video')?.url }
      } else if (type === 'trip') {
        const { data } = await sb.from('sn_trips').select('id,title,cover_url,start_date,end_date,place:sn_places(name,name_hi,photo_url)').eq('id', id).maybeSingle()
        const d = data as unknown as { id: string; title: string; cover_url: string | null; start_date: string; end_date: string; place: { name: string; name_hi: string; photo_url: string | null } | null } | null
        if (d) out = { kind: t('share_k_trip'), to: `/app/trip/${d.id}`, title: d.title, sub: `${(lang === 'hi' && d.place?.name_hi) || d.place?.name || ''} · ${fmtRange(d.start_date, d.end_date, lang)}`, photo: d.cover_url || d.place?.photo_url }
      } else if (type === 'place') {
        const { data } = await sb.from('sn_places').select('slug,name,name_hi,state,photo_url').eq('slug', id).maybeSingle()
        const d = data as { slug: string; name: string; name_hi: string; state: string; photo_url: string | null } | null
        if (d) out = { kind: t('share_k_place'), to: `/app/place/${d.slug}`, title: (lang === 'hi' && d.name_hi) || d.name, sub: d.state, photo: d.photo_url }
      } else if (type === 'badge') {
        const path = body.split('\n').find((l) => l.includes('/app/u/'))
        const to = path ? new URL(path, location.origin).pathname : '/app'
        out = { kind: t('share_k_badge'), to, title: t('badge_' + id), sub: t('badge_d_' + id), photo: null }
      }
      cache.set(key, out)
      if (!off) setP(out)
    })()
    return () => { off = true }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps

  if (p === undefined) return <div className="h-[86px] w-64 animate-pulse rounded-2xl bg-black/10 dark:bg-white/10" />
  if (p === null) return <p className="whitespace-pre-line text-[15px]">{body}</p>
  const Icon = type === 'trip' ? CalendarDays : type === 'place' ? MapPin : type === 'badge' ? Award : ImageIcon
  return (
    <Link to={p.to} className={`press flex w-64 max-w-full overflow-hidden rounded-2xl border text-left ${mine ? 'border-ink-900/10 bg-white/45 text-ink-900' : 'border-black/5 bg-sand-50 dark:border-white/10 dark:bg-night-900'}`}>
      {p.photo ? <img src={img(p.photo, 240)} alt="" className="size-[86px] shrink-0 object-cover" /> : <span className="grid size-[86px] shrink-0 place-items-center bg-marigold-500 text-ink-900"><Icon className="size-8" /></span>}
      <span className="min-w-0 flex-1 px-3 py-2.5">
        <span className={`eyebrow flex items-center gap-1 text-[9px] ${mine ? 'text-ink-900/60' : 'muted'}`}><Icon className="size-3" />{p.kind}</span>
        <span className="mt-0.5 line-clamp-1 block text-[14px] font-bold leading-snug">{p.title}</span>
        {p.sub && <span className={`line-clamp-2 block text-[12px] leading-snug ${mine ? 'text-ink-900/70' : 'muted'}`}>{p.sub}</span>}
      </span>
    </Link>
  )
}
