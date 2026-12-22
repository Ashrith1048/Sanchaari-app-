import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Heart, MapPin, MessageCircle, MoreHorizontal, Send, Trash2, Flag, Ban } from 'lucide-react'
import { sb, type Post, PROFILE_COLS, type Profile } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { AnimatePresence, motion } from 'motion/react'
import { EASE } from './fx'
import { ago, img } from '../lib/format'
import { Avatar, Button, NameLine, Sheet, useToast } from './ui'
import { ReportSheet } from './ReportSheet'
import { useGuestGate } from './AppShell'
import { openShare, type ShareRef } from './ShareSheet'
import { play } from '../lib/sfx'

export type PostStats = { likes: number; liked: boolean; saved: boolean; comments: number }

export async function loadPostStats(ids: string[], uid?: string): Promise<Record<string, PostStats>> {
  const out: Record<string, PostStats> = {}
  ids.forEach((i) => (out[i] = { likes: 0, liked: false, saved: false, comments: 0 }))
  if (!ids.length) return out
  const [l, c, s] = await Promise.all([
    sb.from('sn_likes').select('post_id,user_id').in('post_id', ids),
    sb.from('sn_comments').select('post_id').in('post_id', ids),
    uid ? sb.from('sn_saves').select('post_id').in('post_id', ids).eq('user_id', uid) : Promise.resolve({ data: [] as { post_id: string }[] }),
  ])
  for (const r of l.data ?? []) { out[r.post_id].likes++; if (r.user_id === uid) out[r.post_id].liked = true }
  for (const r of c.data ?? []) out[r.post_id].comments++
  for (const r of s.data ?? []) out[r.post_id].saved = true
  return out
}

/** Opens the share sheet. Kept with its old arguments so every caller still works. */
export function share(url: string, title: string, _toast?: (m: string) => void, _t?: (k: string) => string, ref?: ShareRef) {
  openShare(url, title, ref)
}

function Carousel({ post }: { post: Post }) {
  const [i, setI] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const onScroll = () => { const el = ref.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)) }
  const m = post.media
  return (
    <div className="relative bg-sand-100 dark:bg-night-800">
      <div ref={ref} onScroll={onScroll} className="no-scrollbar snap-x-mand flex overflow-x-auto">
        {m.map((x, k) => (
          <div key={k} className="snap-start relative aspect-[4/5] w-full shrink-0">
            {x.type === 'video'
              ? <video src={x.url} className="size-full object-cover" controls playsInline preload="metadata" />
              : <img src={img(x.url, 1080)} alt={x.alt ?? ''} loading="lazy" className="size-full object-cover" />}
          </div>
        ))}
      </div>
      {m.length > 1 && <>
        <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">{i + 1}/{m.length}</span>
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1">{m.map((_, k) => <span key={k} className={`size-1.5 rounded-full ${k === i ? 'bg-white' : 'bg-white/50'}`} />)}</div>
      </>}
    </div>
  )
}

type C = { id: string; body: string; created_at: string; user_id: string; author: Profile }
export function CommentsSheet({ post, open, onClose, onCount }: { post: Post; open: boolean; onClose: () => void; onCount: (n: number) => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [list, setList] = useState<C[] | null>(null); const [body, setBody] = useState(''); const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open) return
    sb.from('sn_comments').select(`id,body,created_at,user_id,author:sn_profiles!sn_comments_user_id_fkey(${PROFILE_COLS})`).eq('post_id', post.id).order('created_at').then(({ data }) => setList((data as unknown as C[]) ?? []))
  }, [open, post.id])
  const add = async () => {
    if (!me || !body.trim()) return
    setBusy(true)
    const { data, error } = await sb.from('sn_comments').insert({ post_id: post.id, user_id: me.profile.id, body: body.trim() }).select(`id,body,created_at,user_id,author:sn_profiles!sn_comments_user_id_fkey(${PROFILE_COLS})`).single()
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    const next = [...(list ?? []), data as unknown as C]; setList(next); onCount(next.length); setBody('')
  }
  const del = async (id: string) => {
    await sb.from('sn_comments').delete().eq('id', id)
    const next = (list ?? []).filter((c) => c.id !== id); setList(next); onCount(next.length)
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('comments')}>
      {!list ? <p className="muted py-6">{t('loading')}</p> : list.length === 0 ? <p className="muted py-6">{t('no_comments')}</p> : (
        <ul className="space-y-4 py-2">{list.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Link to={`/app/u/${c.author?.handle}`} onClick={onClose} className="press shrink-0"><Avatar url={c.author?.avatar_url} name={c.author?.name ?? '?'} size={32} /></Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm"><NameLine p={c.author} small /><span className="muted text-xs">{ago(c.created_at, lang)}</span></div>
              <p className="text-[15px]">{c.body}</p>
            </div>
            {me && (c.user_id === me.profile.id || post.user_id === me.profile.id) && <button onClick={() => del(c.id)} className="muted" aria-label="Delete comment"><Trash2 className="size-4" /></button>}
          </li>
        ))}</ul>
      )}
      {me && <div className="mt-3 flex gap-2"><input className="field" placeholder={t('add_comment')} value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /><Button onClick={add} busy={busy} aria-label={t('send')}><Send className="size-4" /></Button></div>}
    </Sheet>
  )
}

export function PostCard({ post, stats, onRemoved }: { post: Post; stats?: PostStats; onRemoved?: (id: string) => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast(); const gate = useGuestGate(); const nav = useNavigate()
  const [s, setS] = useState<PostStats>(stats ?? { likes: 0, liked: false, saved: false, comments: 0 })
  useEffect(() => { if (stats) setS(stats) }, [stats])
  const [menu, setMenu] = useState(false); const [rep, setRep] = useState(false); const [cm, setCm] = useState(false)
  const [burst, setBurst] = useState(false)
  const [lk, setLk] = useState(false)
  const mine = me?.profile.id === post.user_id
  const a = post.author

  const like = async () => {
    if (!gate()) return
    const was = s.liked
    if (!was) play('pop', { pitch: 1.5 })
    setS({ ...s, liked: !was, likes: s.likes + (was ? -1 : 1) })
    const r = was ? await sb.from('sn_likes').delete().match({ post_id: post.id, user_id: me!.profile.id }) : await sb.from('sn_likes').insert({ post_id: post.id, user_id: me!.profile.id })
    if (r.error) setS(s)
  }
  const dbl = () => { if (!s.liked) like(); setBurst(true); setTimeout(() => setBurst(false), 600) }
  const save = async () => {
    if (!gate()) return
    const was = s.saved; setS({ ...s, saved: !was })
    const r = was ? await sb.from('sn_saves').delete().match({ post_id: post.id, user_id: me!.profile.id }) : await sb.from('sn_saves').insert({ post_id: post.id, user_id: me!.profile.id })
    if (r.error) setS(s); else if (!was) toast(t('saved'))
  }
  const del = async () => {
    const { error } = await sb.from('sn_posts').delete().eq('id', post.id)
    if (error) { toast(t('something_wrong')); return }
    setMenu(false); toast(t('post_deleted')); onRemoved?.(post.id)
  }
  const block = async () => {
    if (!me || !a) return
    if (!confirm(t('block_confirm', { name: a.name }))) return
    await sb.from('sn_blocks').insert({ blocker: me.profile.id, blocked: a.id })
    await sb.from('sn_follows').delete().match({ follower: me.profile.id, followee: a.id })
    setMenu(false); toast(t('blocked_ok')); onRemoved?.(post.id)
  }

  return (
    <article className="card overflow-hidden pb-4 shadow-[0_20px_40px_-30px_rgba(0,0,0,.5)]">
      <header className="flex items-center gap-3 py-3.5 pl-4 pr-2">
        {a && <Link to={`/app/u/${a.handle}`}><Avatar url={a.avatar_url} name={a.name} size={38} /></Link>}
        <div className="min-w-0 flex-1">
          {a && <NameLine p={a} />}
          {post.place && <Link to={`/app/place/${post.place.slug}`} className="muted flex items-center gap-1 text-xs"><MapPin className="size-3" />{(lang === 'hi' && post.place.name_hi) || post.place.name}</Link>}
        </div>
        <span className="muted text-xs">{ago(post.created_at, lang)}</span>
        <button onClick={() => setMenu(true)} className="grid size-9 place-items-center rounded-full hover:bg-sand-100 dark:hover:bg-night-800" aria-label={t('more')}><MoreHorizontal className="size-5" /></button>
      </header>
      <div className="relative" onDoubleClick={dbl}>
        <Carousel post={post} />
        <AnimatePresence>{burst && <motion.span initial={{ scale: 0.2, opacity: 0, rotate: -15 }} animate={{ scale: [0.2, 1.25, 1], opacity: 1, rotate: 0 }} exit={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="pointer-events-none absolute inset-0 m-auto grid size-28 place-items-center"><Heart className="size-24 fill-white text-white drop-shadow-xl" /></motion.span>}</AnimatePresence>
      </div>
      <div className="flex items-center gap-0.5 px-2 pt-2.5">
        <motion.button whileTap={{ scale: 0.75 }} onClick={like} className="grid size-10 place-items-center rounded-full" aria-label={t('like')} aria-pressed={s.liked}><motion.span key={String(s.liked)} initial={s.liked ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}><Heart className={`size-6 ${s.liked ? 'fill-red-500 text-red-500' : ''}`} /></motion.span></motion.button>
        <button onClick={() => setCm(true)} className="grid size-10 place-items-center rounded-full" aria-label={t('comment')}><MessageCircle className="size-6" /></button>
        <button onClick={() => share(`/app/p/${post.id}`, post.caption.slice(0, 60) || 'Sanchaari', toast, t, { type: 'post', id: post.id })} className="grid size-10 place-items-center rounded-full" aria-label={t('share')}><Send className="size-6" /></button>
        <button onClick={save} className="ml-auto grid size-10 place-items-center rounded-full" aria-label={t('save_post')} aria-pressed={s.saved}><Bookmark className={`size-6 ${s.saved ? 'fill-current' : ''}`} /></button>
      </div>
      <div className="px-4">
        {s.likes > 0 && <button type="button" onClick={() => setLk(true)} className="text-sm font-semibold">{s.likes === 1 ? t('like_1') : t('likes', { n: s.likes })}</button>}
        {post.caption && <p className="mt-1 whitespace-pre-line text-[15px]"><Link to={`/app/u/${a?.handle}`} className="mr-1.5 font-semibold">{a?.handle}</Link>{post.caption}</p>}
        {post.trip_id && <Link to={`/app/trip/${post.trip_id}`} className="mt-1 inline-block text-sm font-medium text-teal-800 dark:text-teal-500">→ {t('trips')}</Link>}
        {s.comments > 0 && <button onClick={() => setCm(true)} className="muted mt-1 block text-sm">{s.comments === 1 ? t('view_comment_1') : t('view_comments', { n: s.comments })}</button>}
      </div>
      <Sheet open={menu} onClose={() => setMenu(false)}>
        <div className="flex flex-col gap-1">
          {mine ? <button onClick={del} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-red-600 hover:bg-sand-100 dark:hover:bg-night-800"><Trash2 className="size-5" />{t('delete_post')}</button> : <>
            <button onClick={() => { setMenu(false); if (gate()) setRep(true) }} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-sand-100 dark:hover:bg-night-800"><Flag className="size-5" />{t('report')}</button>
            {me && <button onClick={block} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-red-600 hover:bg-sand-100 dark:hover:bg-night-800"><Ban className="size-5" />{t('block')} {a?.name}</button>}
          </>}
          <button onClick={() => { setMenu(false); nav(`/app/p/${post.id}`) }} className="rounded-xl px-3 py-3 text-left hover:bg-sand-100 dark:hover:bg-night-800">{t('open_post')}</button>
        </div>
      </Sheet>
      <ReportSheet open={rep} onClose={() => setRep(false)} type="post" id={post.id} />
      <LikersSheet postId={post.id} open={lk} onClose={() => setLk(false)} />
      <CommentsSheet post={post} open={cm} onClose={() => setCm(false)} onCount={(n) => setS((x) => ({ ...x, comments: n }))} />
    </article>
  )
}

/** Who liked a post, like Instagram: tap a person to open their profile. */
function LikersSheet({ postId, open, onClose }: { postId: string; open: boolean; onClose: () => void }) {
  const { t } = useT()
  const [list, setList] = useState<Profile[] | null>(null)
  useEffect(() => {
    if (!open) return
    setList(null)
    sb.from('sn_likes').select(`created_at, user:sn_profiles!sn_likes_user_id_fkey(${PROFILE_COLS})`).eq('post_id', postId).order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setList(((data ?? []) as unknown as { user: Profile | null }[]).map((x) => x.user).filter(Boolean) as Profile[]))
  }, [open, postId])
  return (
    <Sheet open={open} onClose={onClose} title={t('liked_by')}>
      {!list ? <p className="muted py-6">{t('loading')}</p> : list.length === 0 ? <p className="muted py-6">{t('no_results')}</p> : (
        <ul className="space-y-1 py-1">{list.map((u) => (
          <li key={u.id}><Link to={`/app/u/${u.handle}`} onClick={onClose} className="press flex items-center gap-3 rounded-2xl px-1 py-2">
            <Avatar url={u.avatar_url} name={u.name || u.handle} size={44} />
            <span className="min-w-0"><span className="block truncate font-semibold">{u.name || '@' + u.handle}</span><span className="muted block truncate text-xs">@{u.handle}</span></span>
          </Link></li>))}
        </ul>)}
    </Sheet>
  )
}
