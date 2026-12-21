import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Share2, Map as MapIcon, Lightbulb, ShieldAlert, CheckCircle2, XCircle, Star, Phone, ThumbsUp, MapPin } from 'lucide-react'
import { motion } from 'motion/react'
import { EASE } from '../../components/fx'
import { AlertBody, ReportAlert } from '../../components/AlertKit'
import type { MapAlert } from '../../lib/mapdata'
import { sb, TRIP_SELECT, POST_SELECT, seatCounts, type Counts, type Place as P, type Post, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { ago, img, todayIST } from '../../lib/format'
import { TripCard } from '../../components/cards'
import { PostCard, loadPostStats, share, type PostStats } from '../../components/PostCard'
import { Avatar, Button, Empty, Field, Seg, Sheet, Spinner, useToast } from '../../components/ui'

type PlaceData = {
  photos: { post_id: string; url: string; type: string }[]
  tips: { id: string; kind: string; title: string; body: string; contact_name: string | null; has_contact: boolean; helpful: number; voted: boolean; created_at: string; author: { id: string; handle: string; name: string; avatar_url: string | null }; level: { level: number; points: number } }[]
  alerts: MapAlert[]
  travellers: number
}
const TIP_KINDS = ['tip', 'do', 'dont', 'recommend', 'contact'] as const

export default function Place() {
  const { slug } = useParams(); const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState<P | null>(null); const [trips, setTrips] = useState<Trip[] | null>(null); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [posts, setPosts] = useState<Post[]>([]); const [stats, setStats] = useState<Record<string, PostStats>>({})
  const [pd, setPd] = useState<PlaceData | null>(null)
  const [tab, setTab] = useState<'photos' | 'tips' | 'trips' | 'posts'>('photos')
  const [tipOpen, setTipOpen] = useState(false)
  const [alertOpen, setAlertOpen] = useState(false)
  const load = useCallback(() => sb.rpc('sn_place_page', { p_slug: slug! }).then(({ data }) => setPd(data as PlaceData)), [slug])
  useEffect(() => {
    sb.from('sn_places').select('*').eq('slug', slug!).maybeSingle().then(({ data }) => setP(data as P))
    sb.from('sn_trips').select(TRIP_SELECT).eq('place_slug', slug!).eq('status', 'published').gte('start_date', todayIST()).order('start_date').then(async ({ data }) => { const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) })
    sb.from('sn_posts').select(POST_SELECT).eq('place_slug', slug!).is('removed_at', null).order('created_at', { ascending: false }).limit(30).then(async ({ data }) => { const l = (data ?? []) as Post[]; setStats(await loadPostStats(l.map((x) => x.id), me?.profile.id)); setPosts(l) })
    load()
  }, [slug, me?.profile.id, load])
  if (!p) return <Spinner className="py-24" />
  const name = lang === 'hi' ? p.name_hi || p.name : p.name
  const tabs = [{ v: 'photos' as const, l: t('place_photos') }, { v: 'tips' as const, l: t('place_tips') }, { v: 'trips' as const, l: t('trips') }, { v: 'posts' as const, l: t('place_posts') }]
  return (
    <div className="mx-auto max-w-3xl pb-10">
      <div className="relative h-80 overflow-hidden bg-night-800 sm:rounded-b-3xl" style={{ viewTransitionName: 'place-hero' }}>
        {p.photo_url && <motion.img initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.4, ease: EASE }} src={img(p.photo_url, 1400)} alt="" className="size-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
        <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app/explore'))} className="safe-t glass absolute left-3 top-3 grid size-10 place-items-center rounded-full text-white" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <button onClick={() => share(`/app/place/${p.slug}`, name, undefined, undefined, { type: 'place', id: p.slug })} className="safe-t glass absolute right-3 top-3 grid size-10 place-items-center rounded-full text-white" aria-label={t('share')}><Share2 className="size-5" /></button>
        <div className="absolute inset-x-4 bottom-4 text-white">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <div className="eyebrow text-marigold-400">{p.state}</div>
            <h1 className="font-display text-[46px] leading-none">{name}</h1>
            <p className="mt-1.5 text-[13px] text-white/75">{p.vibes.map((v, i) => <span key={v}>{i > 0 && ' · '}<Link to={`/app/explore?tab=places&vibe=${v}`} className="underline-offset-2 hover:underline">{t('v_' + v)}</Link></span>)}{pd && pd.travellers > 1 ? ' · ' + t('place_travellers', { n: pd.travellers }) : ''}</p>
          </motion.div>
          <Link to={`/app/map?place=${p.slug}`} viewTransition className="glass mt-3 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-bold"><MapIcon className="size-4" />{t('place_on_map')}</Link>
        </div>
      </div>

      {pd && pd.alerts.length > 0 && <section className="mx-5 mt-4 space-y-2">
        <h2 className="eyebrow muted">{t('place_alerts')}</h2>
        {pd.alerts.map((a) => <div key={a.id} className="rounded-3xl bg-night-900 p-5 text-white"><AlertBody a={a} onVoted={() => load()} /></div>)}
      </section>}

      <div className="safe-t sticky top-0 z-20 mt-4 bg-sand-50/90 px-5 py-2 backdrop-blur dark:bg-night-950/90"><Seg value={tab} onChange={setTab} options={tabs} /></div>

      {tab === 'photos' && (!pd ? <Spinner /> : pd.photos.length === 0 && !p.photo_url ? <Empty text={t('no_posts')} /> : (
        <div className="grid grid-cols-3 gap-0.5 px-0.5 pt-2 sm:px-5">
          {p.photo_url && <div className="relative col-span-2 row-span-2 aspect-square overflow-hidden"><img src={img(p.photo_url, 800)} alt="" className="size-full object-cover" /></div>}
          {pd.photos.map((x, i) => <Link key={x.post_id + i} to={`/app/p/${x.post_id}`} className="relative aspect-square overflow-hidden bg-night-800">
            {x.type === 'video' ? <video src={x.url} muted playsInline className="size-full object-cover" /> : <img src={img(x.url, 400)} alt="" loading="lazy" className="size-full object-cover transition hover:scale-105" />}
          </Link>)}
        </div>))}

      {tab === 'tips' && <section className="px-5 pt-3">
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => (me ? setTipOpen(true) : nav('/app/login'))}><Lightbulb className="size-4" />{t('tip_new')}</Button>
          <Button variant="outline" onClick={() => (me ? setAlertOpen(true) : nav('/app/login'))}><ShieldAlert className="size-4" />{t('alert_new')}</Button>
        </div>
        {!pd ? <Spinner /> : pd.tips.length === 0 ? <Empty text={t('no_posts')} /> : <ul className="mt-4 space-y-4">{pd.tips.map((x) => <TipCard key={x.id} tip={x} onChange={load} />)}</ul>}
      </section>}

      {tab === 'trips' && <section className="pt-3">
        {!trips ? <Spinner /> : trips.length === 0 ? <Empty text={t('no_trips_here')} action={me?.profile.account_type === 'traveller' ? <Link to="/app/create?mode=trip"><Button>{t('new_trip')}</Button></Link> : undefined} /> : <div className="grid gap-4 px-5 sm:grid-cols-2">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} />)}</div>}
      </section>}

      {tab === 'posts' && <section className="pt-3 sm:px-5">{posts.length === 0 ? <p className="muted px-5">{t('no_posts')}</p> : posts.map((x) => <PostCard key={x.id} post={x} stats={stats[x.id]} onRemoved={(id) => setPosts((l) => l.filter((y) => y.id !== id))} />)}</section>}

      {tipOpen && <TipForm slug={p.slug} onClose={() => setTipOpen(false)} />}
      {alertOpen && <ReportAlert onClose={() => setAlertOpen(false)} places={p.lat != null ? [{ slug: p.slug, name: p.name, lat: p.lat as number, lng: p.lng as number }] : []} defaultPlace={p.slug} />}
    </div>
  )
}

const LEVEL_TONE = ['bg-white/10 text-ink-700 dark:text-white/70', 'bg-teal-100 text-teal-900 dark:bg-white/10 dark:text-white', 'bg-marigold-100 text-ink-900', 'bg-marigold-500 text-ink-900', 'bg-ink-900 text-marigold-400 dark:bg-white dark:text-ink-900']
function TipCard({ tip, onChange }: { tip: PlaceData['tips'][number]; onChange: () => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [phone, setPhone] = useState<string | null>(null)
  const KIcon = { tip: Lightbulb, do: CheckCircle2, dont: XCircle, recommend: Star, contact: Phone }[tip.kind as 'tip'] ?? Lightbulb
  const vote = async () => { if (!me) { toast(t('guest_join')); return } const { error } = await sb.rpc('sn_vote_tip', { p_tip: tip.id }); if (error) toast(error.message.includes('own_tip') ? t('something_wrong') : t('something_wrong')); else onChange() }
  const reveal = async () => { if (!me) { toast(t('tip_signin')); return } const { data } = await sb.rpc('sn_tip_contact', { p_tip: tip.id }); setPhone((data as string) || '—') }
  return (
    <li className="card p-5">
      <div className="flex items-center gap-2"><span className={`grid size-8 place-items-center rounded-full ${tip.kind === 'dont' ? 'bg-red-500/15 text-red-600' : 'bg-marigold-500/20 text-marigold-700 dark:text-marigold-400'}`}><KIcon className="size-4" /></span><span className="eyebrow muted">{t('tip_' + tip.kind)}</span><span className="muted ml-auto text-xs">{ago(tip.created_at, lang)}</span></div>
      <div className="mt-2 text-[16px] font-bold leading-snug">{tip.title}</div>
      <p className="mt-1 text-[14.5px] leading-relaxed text-ink-700 dark:text-white/75">{tip.body}</p>
      {tip.kind === 'contact' && tip.has_contact && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-sand-100 px-3 py-2.5 text-sm dark:bg-white/[.05]"><Phone className="size-4" /><span className="font-semibold">{tip.contact_name}</span>{phone ? <a href={`tel:${phone}`} className="ml-auto font-bold underline">{phone}</a> : <button onClick={reveal} className="ml-auto font-bold text-teal-800 dark:text-marigold-400">{t('tip_call')}</button>}</div>}
      {tip.kind === 'contact' && !tip.has_contact && tip.contact_name && <div className="mt-3 flex items-center gap-2 rounded-2xl bg-sand-100 px-3 py-2.5 text-sm dark:bg-white/[.05]"><MapPin className="size-4" /><span className="font-semibold">{tip.contact_name}</span></div>}
      <div className="mt-3 flex items-center gap-2">
        <Link to={`/app/u/${tip.author.handle}`} className="flex min-w-0 items-center gap-2"><Avatar url={tip.author.avatar_url} name={tip.author.name} size={26} /><span className="truncate text-sm font-semibold">{tip.author.name}</span></Link>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${LEVEL_TONE[tip.level.level] ?? LEVEL_TONE[0]}`}>{t('level_' + tip.level.level)}</span>
        <button onClick={vote} aria-pressed={tip.voted} className={`ml-auto inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-bold transition active:scale-95 ${tip.voted ? 'bg-marigold-500 text-ink-900' : 'border hairline'}`}><ThumbsUp className="size-3.5" />{t('tip_helpful')} · {tip.helpful}</button>
      </div>
    </li>
  )
}

function TipForm({ slug, onClose }: { slug: string; onClose: () => void }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [f, setF] = useState({ kind: 'tip' as (typeof TIP_KINDS)[number], title: '', body: '', contact_name: '', contact_phone: '', consent: false })
  const [busy, setBusy] = useState(false)
  const ok = f.title.trim().length >= 6 && f.body.trim().length >= 10 && (f.kind !== 'contact' || (f.contact_name.trim() && (!f.contact_phone || f.consent)))
  async function send() {
    if (!me) return
    setBusy(true)
    const row: Record<string, unknown> = { user_id: me.profile.id, place_slug: slug, kind: f.kind, title: f.title.trim(), body: f.body.trim() }
    if (f.kind === 'contact') { row.contact_name = f.contact_name.trim(); if (f.contact_phone) { row.contact_phone = f.contact_phone.trim(); row.contact_consent = f.consent } else row.contact_consent = true }
    const { error } = await sb.from('sn_tips').insert(row)
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    toast(t('tip_review')); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('tip_new')}>
      <div className="space-y-4">
        <Field label={t('tip_kind')}><div className="flex flex-wrap gap-2">{TIP_KINDS.map((k) => <button key={k} type="button" onClick={() => setF({ ...f, kind: k })} aria-pressed={f.kind === k} className={`chip ${f.kind === k ? 'chip-on' : ''}`}>{t('tip_' + k)}</button>)}</div></Field>
        <Field label={t('tip_title')}><input className="field" maxLength={90} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('tip_body')}><textarea className="field min-h-24" maxLength={800} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        {f.kind === 'contact' && <>
          <Field label={t('tip_contact_name')}><input className="field" maxLength={60} value={f.contact_name} onChange={(e) => setF({ ...f, contact_name: e.target.value })} /></Field>
          <Field label={t('tip_contact_phone')}><input className="field" inputMode="tel" maxLength={15} value={f.contact_phone} onChange={(e) => setF({ ...f, contact_phone: e.target.value.replace(/[^0-9+ ]/g, '') })} /></Field>
          {f.contact_phone && <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5 size-5" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />{t('tip_consent')}</label>}
        </>}
        <p className="muted text-xs">{t('tip_review')}</p>
        <Button className="w-full" size="lg" busy={busy} disabled={!ok} onClick={send}>{t('send')}</Button>
      </div>
    </Sheet>
  )
}

export function PostView() {
  const { id } = useParams(); const { t } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [p, setP] = useState<Post | null | undefined>(undefined); const [s, setS] = useState<Record<string, PostStats>>({})
  useEffect(() => { sb.from('sn_posts').select(POST_SELECT).eq('id', id!).maybeSingle().then(async ({ data }) => { setP(data as Post); if (data) setS(await loadPostStats([data.id], me?.profile.id)) }) }, [id, me?.profile.id])
  return <div className="mx-auto max-w-xl"><div className="safe-t sticky top-0 z-30 flex h-14 items-center border-b hairline bg-sand-50/90 px-2 backdrop-blur dark:bg-night-950/90"><button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center" aria-label={t('back')}><ArrowLeft className="size-5" /></button><span className="font-semibold">{t('posts')}</span></div>
    {p === undefined ? <Spinner /> : p === null ? <p className="muted p-8 text-center">This post is not available.</p> : <div className="sm:p-4"><PostCard post={p} stats={s[p.id]} onRemoved={() => nav('/app')} /></div>}</div>
}
