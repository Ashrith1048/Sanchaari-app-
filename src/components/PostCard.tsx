import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bookmark, Heart, MapPin, MessageCircle, MoreHorizontal, Send, Trash2, Flag, Ban, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { sb, type Post, PROFILE_COLS, type Profile } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { EASE } from './fx'
import { ago, img } from '../lib/format'
import { Avatar, Button, NameLine, Sheet, useToast } from './ui'
import { ReportSheet } from './ReportSheet'
import { useGuestGate } from './AppShell'
import { openShare, type ShareRef } from './ShareSheet'
import { buzz } from '../lib/sfx'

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

/** Swipeable photos with animated dots. Taps are passed up so the card can tell a double tap. */
function Carousel({ post, onTap }: { post: Post; onTap?: (e: RPointerEvent) => void }) {
  const { t } = useT()
  const [i, setI] = useState(0)
  const [loaded, setLoaded] = useState<Record<number, boolean>>({})
  const ref = useRef<HTMLDivElement>(null)
  const down = useRef<{ x: number; y: number } | null>(null)
  const onScroll = () => { const el = ref.current; if (el && el.clientWidth) setI(Math.max(0, Math.min(m.length - 1, Math.round(el.scrollLeft / el.clientWidth)))) }
  const go = (k: number) => { const el = ref.current; if (el) el.scrollTo({ left: k * el.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }
  const m = post.media ?? []
  if (!m.length) return null
  return (
    <div className="group relative bg-sand-100 dark:bg-night-800">
      <div ref={ref} onScroll={onScroll} role="group" aria-roledescription="carousel" aria-label={t('hm_photo_of', { i: i + 1, n: m.length })}
        onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY } }}
        onPointerUp={(e) => { const d = down.current; down.current = null; if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) onTap?.(e) }}
        className="no-scrollbar snap-x-mand flex overflow-x-auto overscroll-x-contain">
        {m.map((x, k) => (
          <div key={k} className="relative aspect-[4/5] w-full shrink-0 snap-start snap-always">
            {!loaded[k] && x.type !== 'video' && <div className="shimmer absolute inset-0" />}
            {x.type === 'video'
              ? <video src={x.url} className="size-full object-cover" controls playsInline preload="metadata" />
              : <img src={img(x.url, 1080)} alt={x.alt ?? ''} loading={k === 0 ? 'eager' : 'lazy'} decoding="async" draggable={false} onLoad={() => setLoaded((l) => ({ ...l, [k]: true }))}
                  className={`size-full select-none object-cover transition-opacity duration-500 ${loaded[k] ? 'opacity-100' : 'opacity-0'}`} />}
          </div>
        ))}
      </div>
      {m.length > 1 && <>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-white backdrop-blur">{i + 1}/{m.length}</span>
        {i > 0 && <button type="button" onClick={() => go(i - 1)} aria-label={t('hm_prev_photo')} className="absolute left-2 top-1/2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink-900 opacity-0 shadow transition group-hover:opacity-100 sm:grid"><ChevronLeft className="size-5" /></button>}
        {i < m.length - 1 && <button type="button" onClick={() => go(i + 1)} aria-label={t('hm_next_photo')} className="absolute right-2 top-1/2 hidden size-8 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-ink-900 opacity-0 shadow transition group-hover:opacity-100 sm:grid"><ChevronRight className="size-5" /></button>}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {m.map((_, k) => <span key={k} className={`h-1.5 rounded-full shadow-sm transition-all duration-300 ${k === i ? 'w-4 bg-marigold-500' : 'w-1.5 bg-white/70'}`} />)}
        </div>
      </>}
    </div>
  )
}

/** The big yellow heart with a ring of sparks, shown on a double tap. Silent; a short buzz only. */
function HeartBurst({ show }: { show: boolean }) {
  const reduce = useReducedMotion()
  return (
    <AnimatePresence>{show && (
      <motion.span key="burst" className="pointer-events-none absolute inset-0 grid place-items-center" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }}>
        {!reduce && <motion.span className="absolute size-28 rounded-full border-4 border-marigold-400" initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.6, ease: EASE }} />}
        {!reduce && Array.from({ length: 8 }).map((_, k) => {
          const a = (k / 8) * Math.PI * 2
          return <motion.span key={k} className="absolute size-2.5 rounded-full bg-marigold-400" initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: Math.cos(a) * 92, y: Math.sin(a) * 92, scale: 0.2, opacity: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.05 }} />
        })}
        <motion.span initial={reduce ? { opacity: 0 } : { scale: 0.2, opacity: 0, rotate: -18 }} animate={reduce ? { opacity: 1 } : { scale: [0.2, 1.3, 0.95, 1], opacity: 1, rotate: [-18, 6, 0] }}
          exit={reduce ? { opacity: 0 } : { scale: 1.5, opacity: 0, y: -30 }} transition={{ duration: 0.5, ease: EASE }}>
          <Heart className="size-28 fill-marigold-500 text-marigold-500 drop-shadow-[0_8px_24px_rgba(0,0,0,.45)]" strokeWidth={1.5} />
        </motion.span>
      </motion.span>)}
    </AnimatePresence>
  )
}

/** Caption with tappable @handles, folded to three lines with a "more" link when long. */
function Caption({ handle, text }: { handle?: string; text: string }) {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  const long = text.length > 160 || text.split('\n').length > 3
  const parts = text.split(/(@[a-z0-9_.]{2,30})/gi)
  return (
    <div className="mt-1 text-[15px] leading-snug">
      <p className={`whitespace-pre-line ${long && !open ? 'line-clamp-3' : ''}`}>
        {handle && <Link to={`/app/u/${handle}`} className="mr-1.5 font-semibold">{handle}</Link>}
        {parts.map((x, k) => x.startsWith('@') && k % 2 === 1 ? <Link key={k} to={`/app/u/${x.slice(1).toLowerCase()}`} className="font-semibold text-teal-800 dark:text-marigold-400">{x}</Link> : <span key={k}>{x}</span>)}
      </p>
      {long && <button type="button" onClick={() => setOpen(!open)} className="muted text-sm font-semibold">{open ? t('hm_less') : t('hm_more')}</button>}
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
            {me && (c.user_id === me.profile.id || post.user_id === me.profile.id) && <button onClick={() => del(c.id)} className="muted" aria-label={t('hm_delete_comment')}><Trash2 className="size-4" /></button>}
          </li>
        ))}</ul>
      )}
      {me && <div className="mt-3 flex gap-2"><input className="field" placeholder={t('add_comment')} value={body} maxLength={600} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) add() }} enterKeyHint="send" /><Button onClick={add} busy={busy} aria-label={t('send')}><Send className="size-4" /></Button></div>}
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

  const busyLike = useRef(false)
  const [pop, setPop] = useState(0)
  const reduce = useReducedMotion()
  const like = async (force?: boolean) => {
    if (!gate() || busyLike.current) return
    const was = s.liked
    if (force && was) return
    busyLike.current = true
    if (!was) { buzz(10); setPop((n) => n + 1) }
    setS((x) => ({ ...x, liked: !was, likes: Math.max(0, x.likes + (was ? -1 : 1)) }))
    const r = was ? await sb.from('sn_likes').delete().match({ post_id: post.id, user_id: me!.profile.id }) : await sb.from('sn_likes').insert({ post_id: post.id, user_id: me!.profile.id })
    busyLike.current = false
    if (r.error) setS((x) => ({ ...x, liked: was, likes: Math.max(0, x.likes + (was ? 1 : -1)) }))
  }
  // A double tap likes (never unlikes), like Instagram. Single taps are left alone so swiping and video controls keep working.
  const lastTap = useRef(0)
  const burstTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const onTap = () => {
    const now = Date.now()
    if (now - lastTap.current < 320) {
      lastTap.current = 0
      if (!me) { gate(); return }
      like(true); setBurst(true); clearTimeout(burstTimer.current); burstTimer.current = setTimeout(() => setBurst(false), 750)
    } else lastTap.current = now
  }
  useEffect(() => () => clearTimeout(burstTimer.current), [])
  const save = async () => {
    if (!gate()) return
    const was = s.saved; setS((x) => ({ ...x, saved: !was }))
    const r = was ? await sb.from('sn_saves').delete().match({ post_id: post.id, user_id: me!.profile.id }) : await sb.from('sn_saves').insert({ post_id: post.id, user_id: me!.profile.id })
    if (r.error) setS((x) => ({ ...x, saved: was })); else if (!was) { buzz(6); toast(t('saved')) }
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
      {post.media?.length > 0 && <div className="relative touch-manipulation" title={t('hm_double_tap')}>
        <Carousel post={post} onTap={onTap} />
        <HeartBurst show={burst} />
      </div>}
      <div className="flex items-center gap-0.5 px-2 pt-2.5">
        <motion.button whileTap={{ scale: 0.75 }} onClick={() => like()} className="relative grid size-10 place-items-center rounded-full" aria-label={t('like')} aria-pressed={s.liked}><motion.span key={String(s.liked)} initial={s.liked ? { scale: 0.4 } : false} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 12 }}><Heart className={`size-6 transition-colors ${s.liked ? 'fill-marigold-500 text-marigold-500' : ''}`} /></motion.span>
          {!reduce && pop > 0 && <span key={pop} className="pointer-events-none absolute inset-0">{Array.from({ length: 6 }).map((_, k) => { const ang = (k / 6) * Math.PI * 2 - Math.PI / 2; return <motion.span key={k} className="absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] size-1.5 rounded-full bg-marigold-500" initial={{ x: 0, y: 0, opacity: 1, scale: 1 }} animate={{ x: Math.cos(ang) * 20, y: Math.sin(ang) * 20, opacity: 0, scale: 0.3 }} transition={{ duration: 0.45, ease: EASE }} /> })}</span>}
        </motion.button>
        <button onClick={() => setCm(true)} className="grid size-10 place-items-center rounded-full" aria-label={t('comment')}><MessageCircle className="size-6" /></button>
        <button onClick={() => share(`/app/p/${post.id}`, post.caption.slice(0, 60) || 'Sanchaari', toast, t, { type: 'post', id: post.id })} className="grid size-10 place-items-center rounded-full" aria-label={t('share')}><Send className="size-6" /></button>
        <button onClick={save} className="ml-auto grid size-10 place-items-center rounded-full" aria-label={t('save_post')} aria-pressed={s.saved}><Bookmark className={`size-6 ${s.saved ? 'fill-current' : ''}`} /></button>
      </div>
      <div className="px-4">
        {s.likes > 0 && <button type="button" onClick={() => setLk(true)} className="text-sm font-semibold tabular-nums">{s.likes === 1 ? t('like_1') : t('likes', { n: s.likes.toLocaleString('en-IN') })}</button>}
        {post.caption && <Caption handle={a?.handle} text={post.caption} />}
        {post.trip_id && <Link to={`/app/trip/${post.trip_id}`} className="mt-2 inline-flex items-center gap-1 rounded-full bg-marigold-500/15 px-3 py-1 text-[13px] font-bold text-ink-900 dark:text-marigold-400">{t('hm_see_trip')}<ArrowRight className="size-3.5" /></Link>}
        {s.comments > 0
          ? <button onClick={() => setCm(true)} className="muted mt-1.5 block text-sm">{s.comments === 1 ? t('view_comment_1') : t('view_comments', { n: s.comments })}</button>
          : me && <button onClick={() => setCm(true)} className="muted mt-1.5 block text-sm">{t('hm_add_comment_row')}</button>}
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
