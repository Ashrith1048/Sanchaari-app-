import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Share2, Lock, Sparkles, BarChart3 } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, img, initials, todayIST } from '../../lib/format'
import { Button, Sheet, Spinner, useToast } from '../../components/ui'
import { FlipBook } from '../../components/FlipBook'
import { LogoMark } from '../../components/Logo'
import { BADGES, badgeCard } from '../../lib/badges'
import { BadgeShelf } from '../../components/profile/BadgeShelf'
import { TicketStubs } from '../../components/profile/TicketStubs'
import { uploadMedia } from '../../lib/upload'
import { openShare } from '../../components/ShareSheet'
import { motion, useReducedMotion } from 'motion/react'
import { buzz } from '../../lib/sfx'

/** A city stamp that slams onto the page each time its page is opened (no sound: sound is kept for the passport stamp moments). */
function StampSeal({ tone, rot, delay, rect, children }: { tone: string; rot: number; delay: number; rect?: boolean; children: React.ReactNode }) {
  const shape = rect ? 'h-28 w-36 rounded-2xl' : 'size-32 rounded-full'
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const t = window.setTimeout(() => buzz(16), (delay + 0.2) * 1000)
    return () => clearTimeout(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`relative shrink-0 ${rect ? 'h-28 w-36' : 'size-32'}`}>
      {!reduce && <motion.span className={`absolute inset-0 border-2 ${rect ? 'rounded-2xl' : 'rounded-full'}`} style={{ borderColor: tone }}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: [0.9, 1.6], opacity: [0, 0.5, 0] }} transition={{ delay: delay + 0.2, duration: 0.6, ease: 'easeOut' }} />}
      <motion.div className={`relative grid place-items-center border-[4px] border-double text-center mix-blend-multiply ${shape}`} style={{ borderColor: tone, color: tone }}
        initial={reduce ? false : { scale: 2.3, opacity: 0, rotate: rot - 24, y: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: rot, y: 0 }}
        transition={{ delay, type: 'spring', stiffness: 700, damping: 24, mass: 1.1 }}>
        <div className={`absolute inset-2 border-2 ${rect ? 'rounded-xl' : 'rounded-full'}`} style={{ borderColor: tone }} />
        {children}
      </motion.div>
    </div>
  )
}

export type PassportData = {
  member_no: number; issued_at: string | null; home_city: string
  trips: { trip_id: string; title: string; start_city: string; start_date: string; end_date: string; place_slug: string | null; place: string | null; place_hi: string | null; state: string | null; lat: number | null; lng: number | null; vibes: string[]; photos: string[] }[]
  journeys: { mode: string; from_city: string; to_city: string; travel_date: string; train_no: string | null }[]
  places: { slug: string; name: string; name_hi: string; state: string; lat: number; lng: number; first: string; photos: string[] }[]
  badges: { badge: string; earned_at: string }[]
  reviewer: { level: number; points: number; next: number | null }
  tips: number; alerts: number; co_travellers: number; posts: number
}
type Prof = { id: string; handle: string; name: string; avatar_url: string | null }

const STAMP_TONES = ['#b4231f', '#1f5fb4', '#2f7a3d', '#7a2fb4', '#b46d1f']
export default function PassportBook() {
  const { handle } = useParams(); const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [p, setP] = useState<Prof | null>(null)
  const [d, setD] = useState<PassportData | null | undefined>(undefined)
  const [share, setShare] = useState<ShareItem | null>(null)
  const [jump, setJumpState] = useState({ to: 0, n: 0 })
  const setJump = (to: number) => setJumpState((x) => ({ to, n: x.n + 1 }))
  const [cur, setCur] = useState(0)
  const [info, setInfo] = useState<string | null>(null)
  useEffect(() => {
    sb.from('sn_profiles').select('id,handle,name,avatar_url').eq('handle', handle!).maybeSingle().then(async ({ data }) => {
      if (!data) { setD(null); return }
      setP(data as Prof)
      const r = await sb.rpc('sn_passport', { p_user: data.id }); setD((r.data as PassportData) ?? null)
    })
  }, [handle])
  if (d === undefined) return <div className="grid min-h-dvh place-items-center bg-night-950"><Spinner /></div>
  if (!d || !p) return <div className="grid min-h-dvh place-items-center bg-night-950 p-8 text-center text-white"><div><Lock className="mx-auto size-8 opacity-60" /><p className="mt-3 text-white/70">{t('private_profile')}</p></div></div>
  const mine = me?.profile.id === p.id
  // stamps: every completed trip place, plus places they have posted from
  const stamps: { key: string; slug: string | null; name: string; state: string | null; date: string; photos: string[]; via: string; trip?: string; end?: string }[] = []
  for (const x of d.trips) stamps.push({ key: 'trip' + x.trip_id, slug: x.place_slug, name: (lang === 'hi' && x.place_hi) || x.place || x.title, state: x.state, date: x.start_date, photos: x.photos, via: x.title, trip: x.trip_id, end: x.end_date })
  for (const x of d.places) if (!stamps.some((s) => s.slug === x.slug)) stamps.push({ key: 'post' + x.slug, slug: x.slug, name: (lang === 'hi' && x.name_hi) || x.name, state: x.state, date: x.first, photos: x.photos.filter(Boolean), via: '' })
  const earned = new Map(d.badges.map((b) => [b.badge, b.earned_at] as const))
  const stampPages = Math.max(1, Math.ceil(stamps.length / 2))

  const pages = [
    // cover
    <div key="cover" className="-m-6 flex min-h-[520px] flex-col items-center justify-between rounded-[22px] bg-night-950 p-8 text-center text-marigold-400">
      <div className="text-[10px] font-extrabold uppercase tracking-[.4em] text-marigold-400/70">{t('pp_cover_sub')}</div>
      <div>
        <div className="mx-auto grid size-28 place-items-center rounded-full border-[3px] border-double border-marigold-500/70"><LogoMark size={64} tone="light" /></div>
        <div className="mt-6 font-display text-[34px] uppercase leading-none tracking-[.12em]">Sanchaari</div>
        <div className="mt-2 text-[13px] font-extrabold uppercase tracking-[.5em]">{t('pp_cover_word')}</div>
      </div>
      <div className="space-y-1">
        <div className="font-mono text-[12px] tracking-[.2em] text-marigold-400/80">№ {String(d.member_no).padStart(6, '0')}</div>
        <div className="text-[11px] text-white/45">{t('pp_cover_hint')}</div>
      </div>
    </div>,
    // identity page
    <div key="id">
      <div className="flex items-center justify-between"><span className="eyebrow text-ink-700">{t('pp_title')}</span><LogoMark size={28} tone="dark" /></div>
      <div className="mt-5 flex gap-4">
        {p.avatar_url ? <img src={img(p.avatar_url, 300)} alt="" className="h-32 w-24 shrink-0 rounded-xl object-cover grayscale-[.2]" /> : <div className="grid h-32 w-24 shrink-0 place-items-center rounded-xl bg-ink-900 font-display text-[40px] text-marigold-400">{initials(p.name)}</div>}
        <div className="min-w-0 space-y-2">
          <Row k={t('pp_name')} v={p.name} big />
          <Row k={t('pp_member')} v={'№ ' + d.member_no} />
          <Row k={t('pp_home')} v={d.home_city || '—'} />
          {d.issued_at && <Row k={t('pp_issued')} v={fmtDate(d.issued_at, lang, { day: 'numeric', month: 'short', year: 'numeric' })} />}
        </div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2 text-center">
        <Stat n={stamps.length} l={t('pp_stamps')} onClick={() => setJump(2)} /><Stat n={d.badges.length} l={t('pp_badges')} onClick={() => setJump(-1)} /><Stat n={d.co_travellers} l={t('rc_people')} onClick={mine ? () => nav('/app/trips?tab=past') : undefined} />
      </div>
      <div className="mt-4 rounded-2xl border border-ink-900/10 bg-white/50 p-3 text-[13px]"><b>{t('pp_reviewer')}:</b> {t('level_' + d.reviewer.level)} · {d.reviewer.points} pts</div>
      <p className="mt-5 text-[11px] font-semibold text-ink-500">{t('pp_readonly')}</p>
      <div className="mt-4 break-all font-mono text-[11px] tracking-[.12em] text-ink-700/60">{`SNCHR<<${p.name.toUpperCase().replace(/[^A-Z]/g, '<').padEnd(24, '<').slice(0, 24)}`}<br />{String(d.member_no).padStart(9, '0')}{'<IND<<TRAVEL'}</div>
    </div>,
    // stamp pages, two per page
    ...(stamps.length === 0 ? [<div key="none" className="grid min-h-[470px] place-items-center text-center"><div><div className="mx-auto grid size-32 place-items-center rounded-full border-[3px] border-dashed border-ink-900/20 text-ink-500">{t('pp_stamps')}</div><p className="mt-5 text-sm text-ink-700">{t('pp_no_stamps')}</p></div></div>]
      : chunk(stamps, 2).map((pair, i) => (
        <div key={'s' + i} className="space-y-5">
          <div className="eyebrow text-ink-500">{t('pp_stamps')} · {String(i + 1).padStart(2, '0')}</div>
          {pair.map((s, k) => { const tone = STAMP_TONES[(i * 2 + k) % STAMP_TONES.length]; return (
            <StampRow key={s.key} to={s.slug ? `/app/place/${s.slug}` : null}>
              <StampSeal tone={tone} rot={k ? 8 : -10} delay={0.5 + k * 0.55} rect={(i * 2 + k) % 3 === 1}>
                <div className="px-3"><div className="text-[8px] font-extrabold uppercase tracking-[.25em]">Sanchaari</div><div className="font-display text-[19px] leading-none">{s.name}</div><div className="mt-1 text-[8.5px] font-extrabold uppercase tracking-[.14em]">{fmtDate(s.date, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>
              </StampSeal>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{s.name}</div><div className="truncate text-xs text-ink-500">{s.state}{s.via ? ' · ' + s.via : ''}</div>
                {mine && s.trip && <button type="button" onPointerDownCapture={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShare({ key: 'trip-' + s.trip, title: s.name, sub: t('pp_stamp_sub', { date: fmtDate(s.end || s.date, lang, { day: 'numeric', month: 'short', year: 'numeric' }) }), tone, photo: s.photos[0] ?? p.avatar_url, ref: { type: 'trip', id: s.trip! } }) }}
                  className="press mt-1.5 inline-flex h-7 items-center gap-1 rounded-full border border-ink-900/15 px-2.5 text-[11px] font-bold text-ink-700"><Share2 className="size-3" />{t('pp_share_stamp')}</button>}
                {s.photos.length > 0 && <div className="mt-2 flex -space-x-3">{s.photos.slice(0, 4).map((u, j) => <img key={j} src={img(u, 160)} alt="" className="size-12 rounded-lg border-2 border-[#f4f1ea] object-cover shadow" style={{ transform: `rotate(${(j % 2 ? 1 : -1) * (4 + j)}deg)` }} />)}</div>}
              </div>
            </StampRow>) })}
        </div>))),
    // train and bus journeys, as ticket stubs
    ...chunk((d.journeys ?? []).filter((j) => j.travel_date <= todayIST()).sort((a, b) => b.travel_date.localeCompare(a.travel_date)), 4).map((list, k) => <TicketStubs key={'j' + k} list={list} page={k + 1} />),
    // badges page
    <div key="badges"><BadgeShelf earned={earned} tips={d.tips} alerts={d.alerts} onPick={setInfo} />
      {mine && earned.size > 0 && <p className="mt-3 text-center text-[12px] font-semibold text-ink-500">{t('pp_share_hint')}</p>}
    </div>,
  ]

  return (
    <div className="relative min-h-dvh overflow-hidden bg-night-950 px-4 pb-10 text-white">
      <div className="glow pointer-events-none absolute -top-40 left-1/2 size-[560px] -translate-x-1/2 rounded-full bg-marigold-500/10 blur-[120px]" />
      <div className="safe-t relative flex h-14 items-center gap-2">
        <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <div className="flex-1 font-display text-[22px]">{t('pp_title')}</div>
        {mine && <Link to="/app/recap" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-marigold-500 px-4 text-sm font-bold text-ink-900"><BarChart3 className="size-4" />{new Date().getFullYear()}</Link>}
      </div>
      <div className="relative mb-4 flex items-center justify-center gap-2">
        {[{ k: 'pp_jump_stamps', to: 2, on: cur >= 2 && cur < 2 + stampPages }, { k: 'pp_jump_badges', to: -1, on: cur === pages.length - 1 }].map((c) => (
          <button key={c.k} type="button" onClick={() => setJump(c.to)} className={`press h-8 rounded-full px-3.5 text-[12px] font-bold transition-colors ${c.on ? 'bg-marigold-500 text-ink-900' : 'border border-white/15 bg-white/5 text-white/75'}`}>{t(c.k)}</button>
        ))}
        <span className="text-[11.5px] text-white/45">{t('pp_swipe')}</span>
      </div>
      <div className="relative"><FlipBook key={jump.n} label={t('pp_title')} pages={pages} start={jump.to < 0 ? pages.length - 1 : jump.to} onPage={setCur} /></div>
      {info && <BadgeInfo badge={info} at={earned.get(info) ?? null} canShare={mine} onClose={() => setInfo(null)} onShare={() => { setShare({ key: info, title: t('badge_' + info), sub: t('badge_d_' + info), tone: BADGES[info].tone, photo: d.trips.flatMap((x) => x.photos).at(-1) ?? p.avatar_url, ref: { type: 'badge', id: info } }); setInfo(null) }} />}
      {share && <BadgeShare item={share} prof={p} member={d.member_no} onClose={() => setShare(null)} onPosted={() => { setShare(null); toast(t('share_sent')) }} />}
    </div>
  )
}

type ShareItem = { key: string; title: string; sub: string; tone: string; photo: string | null; ref?: { type: 'badge' | 'trip'; id: string } }
/** Shares an earned badge, or the stamp of a completed trip, as a picture card. */
function BadgeShare({ item, prof, member, onClose, onPosted }: { item: ShareItem; prof: Prof; member: number; onClose: () => void; onPosted: () => void }) {
  const badge = item.key
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [url, setUrl] = useState<string | null>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    badgeCard({ badge, title: item.title, sub: item.sub, name: prof.name, handle: prof.handle, member, photo: item.photo, tone: item.tone }).then((b) => { setBlob(b); setUrl(URL.createObjectURL(b)) })
  }, [badge]) // eslint-disable-line
  const file = () => new File([blob!], `sanchaari-${badge}.png`, { type: 'image/png' })
  async function toFeed() {
    if (!me || !blob) return
    setBusy(true)
    try {
      const u = await uploadMedia(me.profile.id, file(), 'badges')
      const { data, error } = await sb.from('sn_posts').insert({ user_id: me.profile.id, caption: `${item.title}. ${item.sub}.`, media: [{ url: u, type: 'image' }] }).select('id').single()
      if (error) throw error
      onPosted(); return data
    } catch { toast(t('something_wrong')) } finally { setBusy(false) }
  }
  async function outside() {
    if (!blob) return
    const f = file()
    if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f], title: item.title }).catch(() => {})
    else openShare(item.ref?.type === 'trip' ? `/app/trip/${item.ref.id}` : `/app/u/${prof.handle}/passport`, `${item.title} · Sanchaari`, item.ref)
  }
  return (
    <Sheet open onClose={onClose} title={t('pp_share')}>
      {!url ? <Spinner /> : <img src={url} alt={item.title} className="mx-auto w-full max-w-[300px] rounded-2xl" />}
      <div className="mt-4 grid gap-2">
        <Button size="lg" busy={busy} onClick={toFeed} disabled={!blob}><Sparkles className="size-4" />{t('share_inside')}</Button>
        <Button size="lg" variant="outline" onClick={outside} disabled={!blob}><Share2 className="size-4" />{t('share_outside')}</Button>
        {url && <a href={url} download={`sanchaari-${badge}.png`} className="text-center text-sm font-semibold underline">PNG</a>}
      </div>
    </Sheet>
  )
}

function chunk<T>(a: T[], n: number) { const out: T[][] = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out }
function Row({ k, v, big }: { k: string; v: string; big?: boolean }) {
  return <div><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{k}</div><div className={`truncate ${big ? 'font-display text-[24px] leading-tight' : 'text-[14px] font-bold'}`}>{v}</div></div>
}
function Stat({ n, l, onClick }: { n: number; l: string; onClick?: () => void }) { return <div role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onClick={onClick} onKeyDown={(e) => e.key === 'Enter' && onClick?.()} onPointerDownCapture={(e) => onClick && e.stopPropagation()} className={`rounded-2xl bg-ink-900 py-3 text-sand-50 ${onClick ? 'press cursor-pointer' : ''}`}><div className="font-display text-[28px] leading-none">{n}</div><div className="mt-1 text-[10px] font-bold uppercase tracking-wider opacity-70">{l}</div></div> }

function StampRow({ to, children }: { to: string | null; children: React.ReactNode }) {
  return to ? <Link to={to} viewTransition className="flex items-center gap-4">{children}</Link> : <div className="flex items-center gap-4">{children}</div>
}

/** What a badge means, when it was earned, or how to earn it. The owner can share an earned badge from here. */
function BadgeInfo({ badge, at, canShare, onClose, onShare }: { badge: string; at: string | null; canShare: boolean; onClose: () => void; onShare: () => void }) {
  const { t, lang } = useT(); const B = BADGES[badge]; const reduce = useReducedMotion()
  if (!B) return null
  return (
    <Sheet open onClose={onClose}>
      <div className="flex flex-col items-center pb-2 pt-2 text-center">
        <motion.span initial={reduce ? false : { scale: 0.4, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 16 }}
          className={`grid size-24 place-items-center rounded-full border-[6px] border-double ${at ? '' : 'opacity-50 grayscale'}`} style={{ borderColor: B.tone, color: B.tone }}><B.icon className="size-10" /></motion.span>
        <div className="mt-4 font-display text-[24px] leading-tight">{t('badge_' + badge)}</div>
        <div className="eyebrow mt-1">{at ? t('pp_badge_earned', { date: fmtDate(at, lang, { day: 'numeric', month: 'short', year: 'numeric' }) }) : t('pp_badge_locked')}</div>
        <p className="muted mt-3 max-w-xs text-[14px]">{at ? t('badge_d_' + badge) + '.' : `${t('pp_badge_how')}: ${t('badge_d_' + badge)}.`}</p>
        <div className="mt-5 grid w-full gap-2">
          {at && canShare && <Button size="lg" onClick={onShare}><Share2 className="size-4" />{t('pp_share')}</Button>}
          <Button size="lg" variant="outline" onClick={onClose}>{t('pp_badge_close')}</Button>
        </div>
      </div>
    </Sheet>
  )
}
