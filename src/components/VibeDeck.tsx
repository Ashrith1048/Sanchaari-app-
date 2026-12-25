import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useMotionValue, useTransform, animate, useReducedMotion, type PanInfo } from 'motion/react'
import { MessageCircle, MapPin, RotateCcw, ArrowRight } from 'lucide-react'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { vibeMatch, tasteLabel, VIBE_QS, type Taste } from '../lib/vibe'
import { Avatar, Shimmer, useToast } from './ui'
import { buzz } from '../lib/sfx'

type Person = { id: string; handle: string; name: string; avatar_url: string | null; home_city: string; travel_styles?: string[]; likes?: string[]; dislikes?: string[]; vibe?: Taste['vibe'] }
type Card = Person & { pct: number; shared: string[]; agree: string[] }

/** A stack of travellers whose vibe matches yours. Swipe a card away to see the next one. */
export function VibeDeck() {
  const { me } = useAuth(); const { t, lang } = useT()
  const [cards, setCards] = useState<Card[] | null>(null)
  const [top, setTop] = useState(0)
  useEffect(() => {
    if (!me) return
    ;(async () => {
      // styles come from people search; likes and the vibe check from profiles
      const { data: ppl } = await sb.rpc('sn_discover_people', { p_q: '', p_city: '', p_limit: 40 })
      // the shared demo account only sees demo travellers, so real members stay out of the demo
      const base = ((ppl ?? []) as (Person & { account_type: string; is_sample: boolean })[]).filter((p) => p.account_type === 'traveller' && p.id !== me.profile.id && (!me.profile.is_sample || p.is_sample))
      if (!base.length) { setCards([]); return }
      const { data: tastes } = await sb.from('sn_profiles').select('id,likes,dislikes,vibe').in('id', base.map((p) => p.id))
      const tmap = new Map(((tastes ?? []) as { id: string; likes: string[]; dislikes: string[]; vibe: Taste['vibe'] }[]).map((x) => [x.id, x]))
      const mine = me.profile as Taste
      const list = base.map((b) => {
        const p: Person = { ...b, ...(tmap.get(b.id) ?? {}) }
        const pct = vibeMatch(mine, p as Taste)
        const shared = (p.likes ?? []).filter((x) => (mine.likes ?? []).includes(x))
        const agree = VIBE_QS.filter((q) => p.vibe?.[q.k] && p.vibe?.[q.k] === mine.vibe?.[q.k]).map((q) => `${q.k}_${p.vibe![q.k]}`)
        return pct == null ? null : { ...p, pct, shared, agree }
      }).filter(Boolean) as Card[]
      setCards(list.sort((a, b) => b.pct - a.pct).slice(0, 8))
    })()
  }, [me?.profile.id]) // eslint-disable-line
  if (!me || (cards && cards.length === 0)) return null
  if (!cards) return <section className="mt-10 px-5" aria-hidden><Shimmer className="h-6 w-48" /><Shimmer className="mt-2 h-4 w-64" /><Shimmer className="mt-5 h-[300px] rounded-[28px]" /></section>
  const left = cards.slice(top, top + 3)
  return (
    <section className="mt-10 px-5">
      <div className="flex items-end justify-between">
        <div><h2 className="font-display text-[22px] font-semibold leading-tight">{t('vd_title')}</h2><p className="muted text-sm">{t('vd_sub')}</p></div>
        <span className="muted font-mono text-xs tabular-nums">{Math.min(top + 1, cards.length)} / {cards.length}</span>
      </div>
      <div className="relative mt-5 h-[300px]">
        <AnimatePresence initial={false}>
          {left.length === 0 ? (
            <motion.div key="end" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card grid h-full place-items-center p-6 text-center">
              <div><p className="font-semibold">{t('vd_end')}</p><button onClick={() => setTop(0)} className="mt-3 inline-flex items-center gap-1.5 rounded-full border hairline px-4 py-2 text-sm font-bold"><RotateCcw className="size-4" />{t('vd_again')}</button></div>
            </motion.div>
          ) : left.map((c, k) => <VibeCard key={c.id} c={c} depth={k} lang={lang} t={t} onGone={() => setTop((x) => x + 1)} />).reverse()}
        </AnimatePresence>
      </div>
    </section>
  )
}

function VibeCard({ c, depth, onGone, t, lang }: { c: Card; depth: number; onGone: () => void; t: (k: string, v?: Record<string, string | number>) => string; lang: 'en' | 'hi' }) {
  const nav = useNavigate(); const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14])
  const glow = useTransform(x, [-160, 0, 160], [0.6, 0, 0.6])
  const front = depth === 0
  const dragged = useRef(0)
  const toast = useToast()
  const fling = (dir: number) => {
    buzz(8)
    if (reduce) { onGone(); return }
    animate(x, dir * 520, { duration: 0.32, ease: [0.4, 0, 1, 1] }).then(onGone)
  }
  const end = (_: unknown, info: PanInfo) => {
    dragged.current = Date.now()
    if (Math.abs(info.offset.x) > 110 || Math.abs(info.velocity.x) > 700) fling(Math.sign(info.offset.x || info.velocity.x) || 1)
    else animate(x, 0, { type: 'spring', stiffness: 420, damping: 30 })
  }
  const [busy, setBusy] = useState(false)
  const hi = async () => {
    if (busy) return
    setBusy(true)
    const { data, error } = await sb.rpc('sn_start_thread', { p_other: c.id })
    setBusy(false)
    if (data) nav(`/app/m/${data}`); else if (error) toast(t('something_wrong'))
  }
  return (
    <motion.div className="absolute inset-0" style={{ x: front ? x : 0, rotate: front ? rotate : 0, zIndex: 10 - depth }}
      initial={{ scale: 0.9, y: 30, opacity: 0 }}
      animate={{ scale: 1 - depth * 0.05, y: depth * 14, opacity: depth > 2 ? 0 : 1 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
      drag={front && !reduce ? 'x' : false} dragElastic={0.9} dragConstraints={{ left: 0, right: 0 }} onDragEnd={end}
      onClickCapture={(e) => { if (Date.now() - dragged.current < 250) { e.preventDefault(); e.stopPropagation() } }}
      aria-hidden={!front} inert={!front || undefined}>
      <div className="relative h-full touch-pan-y select-none overflow-hidden rounded-[28px] border border-white/10 bg-night-900 p-5 text-white shadow-[0_30px_60px_-30px_rgba(0,0,0,.9)]">
        <motion.div className="pointer-events-none absolute inset-0 rounded-[28px] ring-2 ring-marigold-500" style={{ opacity: front ? glow : 0 }} />
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-marigold-500/20 blur-3xl" />
        <div className="relative flex items-start gap-4">
          <Ring pct={c.pct} play={front} />
          <div className="min-w-0 flex-1 pt-1">
            <Link to={`/app/u/${c.handle}`} className="flex items-center gap-2"><Avatar url={c.avatar_url} name={c.name} size={30} /><span className="truncate text-[17px] font-bold">{c.name}</span></Link>
            {c.home_city && <div className="mt-1 flex items-center gap-1 text-[13px] text-white/60"><MapPin className="size-3.5" />{c.home_city}</div>}
          </div>
        </div>
        {c.agree.length > 0 && <div className="relative mt-4"><div className="eyebrow text-white/45">{t('vd_both')}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{c.agree.slice(0, 3).map((a) => <span key={a} className="rounded-full bg-marigold-500 px-2.5 py-1 text-[12px] font-bold text-ink-900">{tasteLabel(lang, a)}</span>)}</div></div>}
        {c.shared.length > 0 && <div className="relative mt-3"><div className="eyebrow text-white/45">{t('vd_likes')}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{c.shared.slice(0, 4).map((l) => <span key={l} className="rounded-full border border-white/15 px-2.5 py-1 text-[12px] font-semibold">{tasteLabel(lang, 'l_' + l)}</span>)}</div></div>}
        <div className="absolute inset-x-5 bottom-5 flex gap-2">
          <button onClick={hi} disabled={busy} className="plunk inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-marigold-500 text-sm font-extrabold text-ink-900"><MessageCircle className="size-4" />{t('vd_hi')}</button>
          <Link to={`/app/u/${c.handle}`} className="press inline-flex h-11 items-center rounded-2xl border border-white/15 px-4 text-sm font-bold">{t('vd_profile')}</Link>
          <button type="button" onClick={() => fling(1)} className="grid size-11 shrink-0 place-items-center rounded-2xl border border-white/15" aria-label={t('hm_vd_skip')}><ArrowRight className="size-4" /></button>
        </div>
      </div>
    </motion.div>
  )
}

/** A ring that fills to the match and counts up. */
function Ring({ pct, play }: { pct: number; play: boolean }) {
  const r = 30, C = 2 * Math.PI * r
  const [n, setN] = useState(play ? 0 : pct)
  useEffect(() => { if (!play) return; const a = animate(0, pct, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => setN(Math.round(v)) }); return () => a.stop() }, [play, pct])
  return (
    <div className="relative grid size-[76px] shrink-0 place-items-center">
      <svg viewBox="0 0 76 76" className="absolute inset-0 -rotate-90"><circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="7" />
        <circle cx="38" cy="38" r={r} fill="none" stroke="#FFC400" strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - n / 100)} /></svg>
      <div className="text-center leading-none"><div className="font-display text-[22px] font-semibold tabular-nums">{n}<span className="text-[13px]">%</span></div><div className="mt-0.5 text-[9px] font-bold uppercase tracking-wider text-white/50">vibe</div></div>
    </div>
  )
}
