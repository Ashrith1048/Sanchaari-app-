import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence, useReducedMotion, type PanInfo } from 'motion/react'
import { Plus, X, MapPin, Pause } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { ago, img } from '../lib/format'
import { buzz } from '../lib/sfx'
import { Avatar, Shimmer } from './ui'

type Story = { id: string; user_id: string; media_url: string; media_type: string; place_slug: string | null; credit: string | null; created_at: string; author: Profile; place: { name: string; name_hi: string } | null }
type Group = { user: Profile; items: Story[] }

const PHOTO_MS = 5000
const SEEN_KEY = 'sn-stories-seen'
function readSeen(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]') as string[]) } catch { return new Set() } }
function markSeen(id: string) {
  try { const s = readSeen(); if (s.has(id)) return; s.add(id); localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-400))) } catch { /* storage full or blocked */ }
}

/** The row of story circles on Home. Unseen stories come first and carry the yellow ring. */
export function StoryBar() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const [seen, setSeen] = useState<Set<string>>(() => readSeen())
  useEffect(() => {
    sb.from('sn_stories').select(`*, author:sn_profiles!sn_stories_user_id_fkey(${PROFILE_COLS}), place:sn_places(name,name_hi)`).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => {
        const m = new Map<string, Group>()
        for (const s of (data ?? []) as Story[]) { if (!s.author) continue; if (!m.has(s.user_id)) m.set(s.user_id, { user: s.author, items: [] }); m.get(s.user_id)!.items.unshift(s) }
        const seenNow = readSeen()
        const done = (g: Group) => g.items.every((x) => seenNow.has(x.id))
        const arr = [...m.values()].sort((a, b) => {
          if (a.user.id === me?.profile.id) return -1
          if (b.user.id === me?.profile.id) return 1
          return Number(done(a)) - Number(done(b))
        })
        setGroups(arr)
      })
  }, [me?.profile.id])
  const close = useCallback(() => { setOpen(null); setSeen(readSeen()) }, [])
  const mineHas = groups?.some((g) => g.user.id === me?.profile.id)
  if (groups && groups.length === 0 && !me) return null
  return (
    <>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 py-3">
        {me && groups && !mineHas && (
          <Link to="/app/create?mode=story" className="flex w-16 shrink-0 flex-col items-center gap-1">
            <span className="relative"><Avatar url={me.profile.avatar_url} name={me.profile.name || me.profile.handle} size={60} /><span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-sand-50 bg-marigold-500 text-ink-900 dark:border-night-950"><Plus className="size-3" strokeWidth={3} /></span></span>
            <span className="w-full truncate text-center text-xs">{t('your_story')}</span>
          </Link>
        )}
        {!groups && Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex w-16 shrink-0 flex-col items-center gap-1.5"><Shimmer className="size-[66px] rounded-full" /><Shimmer className="h-2.5 w-12" /></div>
        ))}
        {groups?.map((g, i) => {
          const done = g.items.every((x) => seen.has(x.id))
          return (
            <motion.button key={g.user.id} onClick={() => setOpen(i)} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: Math.min(i, 8) * 0.04, type: 'spring', stiffness: 400, damping: 26 }}
              className="flex w-16 shrink-0 flex-col items-center gap-1" aria-label={t('hm_story_open', { name: g.user.name || g.user.handle })}>
              {done
                ? <span className="grid place-items-center rounded-full border-2 border-sand-200 p-[3px] dark:border-white/15" style={{ width: 66, height: 66 }}><Avatar url={g.user.avatar_url} name={g.user.name || g.user.handle} size={56} /></span>
                : <Avatar url={g.user.avatar_url} name={g.user.name || g.user.handle} size={60} ring />}
              <span className={`w-full truncate text-center text-xs ${done ? 'muted' : 'font-semibold'}`}>{g.user.id === me?.profile.id ? t('your_story') : g.user.handle}</span>
            </motion.button>
          )
        })}
      </div>
      <AnimatePresence>{open !== null && groups?.[open] && <StoryViewer key="viewer" groups={groups} start={open} onClose={close} lang={lang} />}</AnimatePresence>
    </>
  )
}

/**
 * Full screen stories, like Instagram: progress bars fill as each story plays, hold to pause,
 * tap the left or right side to move, swipe sideways to jump to the next person, swipe down to close.
 */
function StoryViewer({ groups, start, onClose, lang }: { groups: Group[]; start: number; onClose: () => void; lang: 'en' | 'hi' }) {
  const { t } = useT(); const reduce = useReducedMotion()
  const [gi, setGi] = useState(start); const [ii, setIi] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [dir, setDir] = useState(1)
  const g = groups[gi]; const s = g?.items[ii]
  const videoRef = useRef<HTMLVideoElement>(null)
  const elapsed = useRef(0)
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const suppressClick = useRef(false)

  const nextGroup = useCallback(() => { if (gi < groups.length - 1) { setDir(1); setGi(gi + 1); setIi(0) } else onClose() }, [gi, groups.length, onClose])
  const prevGroup = useCallback(() => { if (gi > 0) { setDir(-1); setGi(gi - 1); setIi(0) } }, [gi])
  const next = useCallback(() => { if (g && ii < g.items.length - 1) setIi(ii + 1); else nextGroup() }, [g, ii, nextGroup])
  const prev = useCallback(() => { if (ii > 0) setIi(ii - 1); else prevGroup() }, [ii, prevGroup])
  const nextRef = useRef(next); nextRef.current = next

  // mark seen and reset the bar for each story
  useEffect(() => { if (s) markSeen(s.id); elapsed.current = 0; setProgress(0) }, [s?.id]) // eslint-disable-line

  // photos fill over five seconds; the bar keeps its place while paused
  useEffect(() => {
    if (!s || s.media_type === 'video' || paused) return
    let raf = 0; let last = performance.now()
    const step = (now: number) => {
      elapsed.current += now - last; last = now
      const p = Math.min(1, elapsed.current / PHOTO_MS)
      setProgress(p)
      if (p >= 1) { nextRef.current(); return }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [s?.id, paused]) // eslint-disable-line

  // videos follow their own clock
  useEffect(() => { const v = videoRef.current; if (!v) return; if (paused) v.pause(); else v.play().catch(() => { /* autoplay blocked */ }) }, [paused, s?.id])

  // preload the next photo so the swap is instant
  useEffect(() => {
    const n = g?.items[ii + 1] ?? groups[gi + 1]?.items[0]
    if (n && n.media_type !== 'video') { const im = new Image(); im.src = img(n.media_url, 1080) }
  }, [gi, ii]) // eslint-disable-line

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p) } }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [next, prev, onClose])
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [])
  useEffect(() => () => clearTimeout(holdTimer.current), [])

  const onDown = () => {
    suppressClick.current = false
    clearTimeout(holdTimer.current)
    holdTimer.current = setTimeout(() => { setPaused(true); suppressClick.current = true }, 180)
  }
  const onUp = () => { clearTimeout(holdTimer.current); setPaused(false) }
  const tap = (fn: () => void) => () => { if (suppressClick.current) { suppressClick.current = false; return } buzz(4); fn() }
  const onDragEnd = (_: unknown, info: PanInfo) => {
    onUp(); suppressClick.current = true
    if (info.offset.y > 110 || info.velocity.y > 700) { onClose(); return }
    if (info.offset.x < -80 || info.velocity.x < -600) nextGroup()
    else if (info.offset.x > 80 || info.velocity.x > 600) prevGroup()
  }
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation()

  if (!s) return null
  return (
    <motion.div className="fixed inset-0 z-[70] flex items-center justify-center overflow-hidden bg-black" data-no-ptr role="dialog" aria-modal
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }} transition={{ duration: 0.22 }}>
      <AnimatePresence initial={false} custom={dir} mode="popLayout">
        <motion.div key={g.user.id} className="relative h-full w-full max-w-md touch-none select-none overflow-hidden"
          initial={reduce ? { opacity: 0 } : { x: `${dir * 100}%`, opacity: 0.6 }} animate={{ x: 0, opacity: 1 }} exit={reduce ? { opacity: 0 } : { x: `${dir * -40}%`, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          drag={!reduce} dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={{ left: 0.4, right: 0.4, top: 0, bottom: 0.6 }} dragSnapToOrigin onDragEnd={onDragEnd}
          onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onUp}>
          {s.media_type === 'video'
            ? <video ref={videoRef} key={s.id} src={s.media_url} autoPlay playsInline muted className="size-full object-contain" onEnded={next}
                onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setProgress(v.currentTime / v.duration) }} />
            : <img key={s.id} src={img(s.media_url, 1080)} alt="" draggable={false} className="size-full object-cover" />}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/65 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent" />
          <div className="safe-t absolute inset-x-0 top-0 p-3 pt-4">
            <div className="flex gap-1">{g.items.map((x, k) => (
              <span key={x.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span className="block h-full origin-left rounded-full bg-white" style={{ transform: `scaleX(${k < ii ? 1 : k === ii ? progress : 0})` }} />
              </span>))}
            </div>
            <div className="mt-3 flex items-center gap-2 text-white">
              <Link to={`/app/u/${g.user.handle}`} onClick={onClose} onPointerDown={stop} className="flex items-center gap-2 text-sm font-semibold"><Avatar url={g.user.avatar_url} name={g.user.name || g.user.handle} size={32} />{g.user.handle}</Link>
              <span className="text-xs text-white/70">{ago(s.created_at, lang)}</span>
              {paused && <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold"><Pause className="size-3" />{t('hm_story_paused')}</span>}
              <button onClick={onClose} onPointerDown={stop} className="ml-auto grid size-10 place-items-center" aria-label={t('hm_story_close')}><X className="size-6" /></button>
            </div>
          </div>
          <button className="absolute bottom-24 left-0 top-24 w-1/3" onClick={tap(prev)} aria-label={t('hm_story_prev')} />
          <button className="absolute bottom-24 right-0 top-24 w-2/3" onClick={tap(next)} aria-label={t('hm_story_next')} />
          {s.place_slug && <Link to={`/app/place/${s.place_slug}`} onClick={onClose} onPointerDown={stop}
            className="absolute bottom-10 left-4 flex items-center gap-1.5 rounded-full bg-marigold-500 px-3.5 py-2 text-sm font-bold text-ink-900 shadow-lg"><MapPin className="size-4" />{(lang === 'hi' && s.place?.name_hi) || s.place?.name || s.place_slug}</Link>}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}
