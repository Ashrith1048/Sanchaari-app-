import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import { SharedCard } from '../../components/SharedCard'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Phone, Link2, Siren, ImagePlus, Camera, ShieldAlert, Copy, Loader2 } from 'lucide-react'
import { sb, TRIP_SELECT, type Profile, type Trip } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { PillTabs } from '../../components/social/PillTabs'
import { useT } from '../../lib/i18n'
import { fmtRange, fmtTime, img } from '../../lib/format'
import { uploadMedia } from '../../lib/upload'
import { Avatar, Button, Spinner, TopBar, useToast } from '../../components/ui'
import { List } from './TripDetail'
import { Composer, DaySep, RichText, MsgIn, NewBelow, Stamp, TypingDots, bubbleClass, groupPositions, useStickToBottom, useVisualHeight } from '../../components/social/chat'

type Msg = { id: number; trip_id: string; user_id: string; kind: string; body: string; lat: number | null; lng: number | null; created_at: string; ref_type?: string | null; ref_id?: string | null }
type Photo = { id: string; url: string; user_id: string; is_group_photo: boolean; created_at: string }

function getPos(): Promise<GeolocationPosition | null> {
  return new Promise((res) => {
    if (!navigator.geolocation) return res(null)
    navigator.geolocation.getCurrentPosition(res, () => res(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 })
  })
}
const mapUrl = (lat: number, lng: number) => `https://maps.google.com/?q=${lat},${lng}`

function SosButton({ tripId }: { tripId: string }) {
  const { t } = useT(); const toast = useToast()
  const [holding, setHolding] = useState(false); const [sent, setSent] = useState(false); const [noLoc, setNoLoc] = useState(false)
  const timer = useRef<number>(0)
  const start = () => { clearTimeout(timer.current); setHolding(true); try { navigator.vibrate?.(15) } catch { /* ignore */ } timer.current = window.setTimeout(fire, 2000) }
  const stop = () => { setHolding(false); clearTimeout(timer.current) }
  const fire = async () => {
    setHolding(false)
    navigator.vibrate?.(200)
    setSent(true) // show Call 112 immediately, do not wait for location
    const pos = await getPos()
    if (!pos) setNoLoc(true)
    const { error } = await sb.rpc('sn_send_sos', { p_trip: tripId, p_lat: pos?.coords.latitude ?? null, p_lng: pos?.coords.longitude ?? null })
    if (error) toast(t('something_wrong'))
  }
  return (
    <div className="card p-5 text-center">
      <h3 className="flex items-center justify-center gap-2 font-semibold"><ShieldAlert className="size-5 text-red-600" />{t('sos_title')}</h3>
      <p className="muted mx-auto mt-1 max-w-xs text-sm">{t('sos_sub')}</p>
      <button
        onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !holding) { e.preventDefault(); start() } }} onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop() }}
        className="relative mx-auto mt-5 grid size-36 select-none place-items-center rounded-full bg-red-600 text-white shadow-lg shadow-red-900/30 active:scale-95"
        aria-label={t('sos_hold')}>
        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="5" />
          {holding && <circle cx="50" cy="50" r="45" fill="none" stroke="white" strokeWidth="5" strokeDasharray="283" style={{ animation: 'sosfill 2s linear forwards' }} />}</svg>
        <span className="flex flex-col items-center"><Siren className="size-9" /><span className="mt-1 text-sm font-bold">{t('sos_hold')}</span></span>
      </button>
      {sent && <div className="fadeup mt-5 space-y-4">
        <p className="font-medium text-teal-800 dark:text-teal-500">{noLoc ? t('loc_denied') : t('sos_sent')}</p>
        <a href="tel:112" className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-red-600 text-lg font-bold text-white"><Phone className="size-5" />{t('call_112')}</a>
      </div>}
    </div>
  )
}

function Family({ trip, uid }: { trip: Trip; uid: string }) {
  const { t } = useT(); const toast = useToast()
  const [link, setLink] = useState<{ token: string; revoked: boolean } | null>(null)
  useEffect(() => { sb.from('sn_family_links').select('token,revoked').eq('trip_id', trip.id).eq('user_id', uid).maybeSingle().then(({ data }) => setLink(data)) }, [trip.id, uid])
  const url = link ? `${location.origin}/f/${link.token}` : ''
  const make = async () => {
    const { data, error } = link
      ? await sb.from('sn_family_links').update({ revoked: false }).eq('token', link.token).select('token,revoked').single()
      : await sb.from('sn_family_links').insert({ trip_id: trip.id, user_id: uid }).select('token,revoked').single()
    if (error) toast(t('something_wrong')); else setLink(data)
  }
  const revoke = async () => { if (!link) return; await sb.from('sn_family_links').update({ revoked: true }).eq('token', link.token); setLink({ ...link, revoked: true }); toast(t('family_off')) }
  const wa = `https://wa.me/?text=${encodeURIComponent(t('family_msg', { title: trip.title, url }))}`
  return (
    <div className="card p-5">
      <h3 className="flex items-center gap-2 font-semibold"><Link2 className="size-5 text-teal-700 dark:text-marigold-400" />{t('family_link')}</h3>
      <p className="muted mt-1 text-sm">{t('family_sub')}</p>
      {!link || link.revoked ? <Button className="mt-4" onClick={make}>{t('family_make')}</Button> : <div className="mt-4 space-y-2">
        <div className="flex items-center gap-2 rounded-xl bg-sand-100 px-3 py-2 text-sm dark:bg-night-800"><span className="truncate">{url}</span><button onClick={() => navigator.clipboard.writeText(url).then(() => toast(t('copied')))} aria-label="Copy"><Copy className="size-4" /></button></div>
        <div className="flex gap-2"><a href={wa} target="_blank" rel="noopener noreferrer" className="flex-1"><Button className="w-full bg-[#1f9d55] hover:bg-[#178a49]">{t('family_wa')}</Button></a><Button variant="outline" onClick={revoke}>{t('family_revoke')}</Button></div>
      </div>}
    </div>
  )
}

export default function Room() {
  const { id } = useParams(); const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [trip, setTrip] = useState<Trip | null>(null)
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [tab, setTab] = useState<'chat' | 'plan' | 'safety' | 'album'>('chat')
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [people, setPeople] = useState<Record<string, Profile>>({})
  const [days, setDays] = useState<{ day_no: number; title: string; details: string }[]>([])
  const [body, setBody] = useState('')
  const [photos, setPhotos] = useState<Photo[]>([])
  const [up, setUp] = useState(false)
  const [sending, setSending] = useState(false); const [locBusy, setLocBusy] = useState(false)
  const [typer, setTyper] = useState<string | null>(null)
  const initial = useRef<Set<number> | null>(null)
  const chRef = useRef<ReturnType<typeof sb.channel> | null>(null)
  const lastPing = useRef(0); const typingOff = useRef<number>(0)
  const vh = useVisualHeight()
  const { box, onScroll, unseen, jump } = useStickToBottom(`${tab}:${msgs.length}:${typer ? 1 : 0}`, tab === 'chat')
  const pos = useMemo(() => groupPositions(msgs, (m) => m.user_id, (m) => m.created_at, (m) => m.kind === 'system' || m.kind === 'sos'), [msgs])

  useEffect(() => {
    if (!me || !id) return
    (async () => {
      const { data: tr } = await sb.from('sn_trips').select(TRIP_SELECT).eq('id', id).maybeSingle()
      setTrip(tr as Trip)
      const { data: ok } = await sb.rpc('sn_is_trip_member', { t: id })
      setAllowed(!!ok || me.is_admin)
      if (!ok && !me.is_admin) return
      const [m, d, ph, mem] = await Promise.all([
        sb.from('sn_trip_messages').select('*').eq('trip_id', id).order('created_at').limit(300),
        sb.from('sn_trip_days').select('day_no,title,details').eq('trip_id', id).order('day_no'),
        sb.from('sn_album').select('*').eq('trip_id', id).order('created_at', { ascending: false }),
        sb.rpc('sn_room_people', { p_trip: id }),
      ])
      const list = (m.data ?? []) as Msg[]
      initial.current = new Set(list.map((x) => x.id))
      setMsgs(list); setDays(d.data ?? []); setPhotos((ph.data ?? []) as Photo[])
      const map: Record<string, Profile> = {}
      for (const r of (mem.data ?? []) as Profile[]) map[r.id] = r
      if (tr?.host) map[(tr as Trip).host!.id] = (tr as Trip).host!
      setPeople(map)
    })()
  }, [id, me?.profile.id]) // eslint-disable-line

  useEffect(() => {
    if (!allowed || !id) return
    const ch = sb.channel('room-' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sn_trip_messages', filter: `trip_id=eq.${id}` }, (p) => {
      const n = p.new as Msg
      setMsgs((x) => (x.some((m) => m.id === n.id) ? x : [...x, n]))
      setTyper((u) => (u === n.user_id ? null : u))
    }).on('broadcast', { event: 'typing' }, ({ payload }) => {
      const u = (payload as { u?: string })?.u
      if (!u || u === me?.profile.id) return
      setTyper(u); clearTimeout(typingOff.current); typingOff.current = window.setTimeout(() => setTyper(null), 3500)
    }).subscribe()
    chRef.current = ch
    return () => { clearTimeout(typingOff.current); sb.removeChannel(ch); chRef.current = null }
  }, [allowed, id]) // eslint-disable-line

  if (!me) return <div className="p-8 text-center"><Link className="font-semibold text-teal-800 dark:text-marigold-400" to="/app/login">{t('land_login')}</Link></div>
  if (allowed === null || !trip) return <><TopBar title="…" /><Spinner /></>
  if (!allowed) return <><TopBar title={trip.title} /><p className="muted p-8 text-center">{t('not_member')}</p></>

  const ping = () => {
    const now = Date.now(); if (now - lastPing.current < 2500 || !chRef.current) return
    lastPing.current = now
    chRef.current.send({ type: 'broadcast', event: 'typing', payload: { u: me.profile.id } }).catch(() => {})
  }
  const send = async () => {
    const b = body.trim(); if (!b || sending) return
    setBody(''); setSending(true)
    const { data, error } = await sb.from('sn_trip_messages').insert({ trip_id: trip.id, user_id: me.profile.id, body: b }).select().single()
    setSending(false)
    if (error) { toast(t('something_wrong')); setBody(b); return }
    setMsgs((x) => (x.some((m) => m.id === data.id) ? x : [...x, data as Msg]))
  }
  const shareLoc = async () => {
    if (locBusy) return
    setLocBusy(true); toast(t('so_sending_loc'))
    const pos = await getPos()
    if (!pos) { setLocBusy(false); toast(t('loc_denied')); return }
    const { latitude: lat, longitude: lng } = pos.coords
    await sb.from('sn_locations').upsert({ user_id: me.profile.id, lat, lng, updated_at: new Date().toISOString() })
    const { data } = await sb.from('sn_trip_messages').insert({ trip_id: trip.id, user_id: me.profile.id, kind: 'location', body: 'location', lat, lng }).select().single()
    if (data) setMsgs((x) => (x.some((m) => m.id === (data as Msg).id) ? x : [...x, data as Msg]))
    setLocBusy(false); toast(t('location_shared'))
  }
  const addPhotos = async (files: FileList | null, group = false) => {
    if (!files?.length) return
    setUp(true)
    try {
      for (const f of Array.from(files).slice(0, 10)) {
        const url = await uploadMedia(me.profile.id, f, 'album')
        const { data } = await sb.from('sn_album').insert({ trip_id: trip.id, user_id: me.profile.id, url, is_group_photo: group }).select().single()
        if (data) setPhotos((x) => [data as Photo, ...x])
        if (group) await sb.from('sn_posts').insert({ user_id: me.profile.id, caption: t('group_photo_cap', { title: trip.title }), place_slug: trip.place_slug, trip_id: trip.id, media: [{ url, type: 'image' }] })
      }
      toast(group ? t('posted') : t('saved_ok'))
    } catch { toast(t('something_wrong')) } finally { setUp(false) }
  }
  const name = (uid: string) => people[uid]?.name?.split(' ')[0] ?? '…'

  return (
    <div className="mx-auto flex max-w-2xl flex-col" style={{ height: vh ? vh + 'px' : '100dvh' }}>
      <TopBar title={<Link to={`/app/trip/${trip.id}`} className="block leading-tight"><div className="truncate">{trip.title}</div><div className="muted text-xs font-normal">{fmtRange(trip.start_date, trip.end_date, lang)} · {t('room_members', { n: Object.keys(people).length })}</div></Link>}
        right={<Link to={`/app/trip/${trip.id}`} className="press flex -space-x-2.5 pr-1" aria-label={trip.title}>{Object.values(people).slice(0, 3).map((p) => <span key={p.id} className="rounded-full ring-2 ring-sand-50 dark:ring-night-950"><Avatar url={p.avatar_url} name={p.name} size={28} /></span>)}{Object.keys(people).length > 3 && <span className="grid size-7 place-items-center rounded-full bg-marigold-500 text-[10px] font-bold text-ink-900 ring-2 ring-sand-50 dark:ring-night-950">+{Object.keys(people).length - 3}</span>}</Link>} />
      <div className="border-b hairline p-2"><PillTabs id="room" value={tab} onChange={setTab} options={[{ v: 'chat', l: t('room_chat') }, { v: 'plan', l: t('room_plan') }, { v: 'safety', l: t('room_safety') }, { v: 'album', l: t('room_album') }]} /></div>

      {tab === 'chat' && <>
        <div className="relative min-h-0 flex-1">
          <div ref={box} onScroll={onScroll} className="h-full overflow-y-auto overscroll-contain px-4 pb-3 pt-2">
            {msgs.length === 0 && (
              <div className="mx-auto mt-16 max-w-xs text-center">
                <div className="mx-auto mb-4 flex justify-center -space-x-3">{Object.values(people).slice(0, 5).map((p) => <span key={p.id} className="rounded-full ring-2 ring-sand-50 dark:ring-night-950"><Avatar url={p.avatar_url} name={p.name} size={44} /></span>)}</div>
                <div className="font-display text-[34px] leading-none">{t('so_room_hello')}</div>
                <p className="muted mt-3 text-[14px]">{t('so_room_hello_sub')}</p>
              </div>
            )}
            {msgs.map((m, i) => {
              const mine = m.user_id === me.profile.id; const p = pos[i]
              const fresh = !!initial.current && !initial.current.has(m.id)
              const person = people[m.user_id]
              const sep = p.newDay ? <DaySep iso={m.created_at} /> : null
              if (m.kind === 'system') return <div key={m.id}>{sep}<p className="muted my-3 text-center text-xs">{m.body === 'trip_cancelled' ? t('sys_trip_cancelled') : m.body}</p></div>
              if (m.kind === 'sos') return (
                <div key={m.id}>{sep}<MsgIn fresh={fresh} mine={false} className="my-3">
                  <div className="rounded-2xl border-2 border-red-500 bg-red-50 p-3.5 text-red-800 dark:bg-red-950/50 dark:text-red-200" role="alert">
                    <div className="eyebrow text-[10px] text-red-600 dark:text-red-300">{t('so_sos_badge')}</div>
                    <div className="mt-1 flex items-center gap-2 font-bold"><Siren className="size-5 shrink-0" />{t('sos_msg', { name: name(m.user_id) })} · {fmtTime(m.created_at, lang)}</div>
                    <div className="mt-3 flex flex-wrap gap-2">{m.lat != null && <a className="rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-red-700" href={mapUrl(m.lat, m.lng!)} target="_blank" rel="noopener noreferrer">{t('sos_view_map')}</a>}<a className="rounded-xl bg-red-600 px-3.5 py-2 text-sm font-semibold text-white" href="tel:112">{t('call_112')}</a></div>
                  </div>
                </MsgIn></div>
              )
              const prof = person?.handle ? `/app/u/${person.handle}` : null
              return (
                <div key={m.id}>{sep}
                  <MsgIn fresh={fresh} mine={mine} className={`flex items-end gap-2 ${mine ? 'justify-end' : ''} ${p.first ? 'mt-3' : 'mt-0.5'}`}>
                    {!mine && (p.last ? (prof ? <Link to={prof} className="press shrink-0"><Avatar url={person?.avatar_url} name={person?.name ?? '?'} size={28} /></Link> : <Avatar url={person?.avatar_url} name={person?.name ?? '?'} size={28} />) : <span className="w-7 shrink-0" />)}
                    <div className={bubbleClass(mine, p)}>
                      {!mine && p.first && (prof ? <Link to={prof} className="mb-0.5 block text-xs font-bold text-teal-700 hover:underline dark:text-marigold-400">{name(m.user_id)}{m.user_id === trip.host_id && <span className="ml-1 rounded bg-marigold-500 px-1 text-[9px] font-bold uppercase text-ink-900">{t('so_host')}</span>}</Link> : <span className="mb-0.5 block text-xs font-bold">{name(m.user_id)}</span>)}
                      {m.kind === 'location' && m.lat != null ? (
                        <a href={mapUrl(m.lat, m.lng!)} target="_blank" rel="noopener noreferrer" className="press -mx-1.5 my-0.5 flex w-60 max-w-full items-center gap-3 rounded-2xl bg-black/[.06] p-2.5 dark:bg-white/[.06]">
                          <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-ink-900 text-marigold-400"><MapPin className="size-5" /><span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-marigold-400 motion-safe:animate-ping" /></span>
                          <span className="min-w-0"><span className="block text-[14px] font-bold">{t('so_loc_card')}</span><span className="block text-[12px] underline opacity-70">{t('so_loc_open')}</span></span>
                        </a>
                      ) : m.ref_type && m.ref_id ? <div className="-mx-1.5 my-1"><SharedCard type={m.ref_type} id={m.ref_id} body={m.body} mine={mine} /></div> : <RichText text={m.body} mine={mine} />}
                      {p.last && <Stamp iso={m.created_at} mine={mine} />}
                    </div>
                  </MsgIn>
                </div>
              )
            })}
            <AnimatePresence>{typer && <TypingDots key="typing" name={name(typer)} />}</AnimatePresence>
          </div>
          <NewBelow show={unseen} onClick={jump} />
        </div>
        <div className="safe-b border-t hairline bg-sand-50/90 p-3 backdrop-blur dark:bg-night-950/90">
          {!body && <div className="no-scrollbar -mx-3 mb-2 flex gap-2 overflow-x-auto px-3">{['so_quick_1', 'so_quick_2', 'so_quick_3'].map((k) => <button key={k} onClick={() => setBody(t(k))} className="press shrink-0 rounded-full border hairline px-3 py-1.5 text-[12.5px] font-semibold">{t(k)}</button>)}</div>}
          <Composer value={body} onChange={setBody} onSend={send} onTyping={ping} busy={sending} placeholder={t('room_ph')}
            left={<button onClick={shareLoc} disabled={locBusy} className="press grid size-11 shrink-0 place-items-center rounded-full border hairline" aria-label={t('share_location')}>{locBusy ? <Loader2 className="size-5 animate-spin" /> : <MapPin className="size-5" />}</button>} />
        </div>
      </>}

      {tab === 'plan' && <div className="flex-1 overflow-y-auto p-5">
        {trip.pickup_points?.length > 0 && <section><h3 className="mb-2 font-semibold">{t('pickup')}</h3><ul className="space-y-2">{trip.pickup_points.map((p, i) => <li key={i} className="flex justify-between rounded-xl bg-white px-3.5 py-2.5 dark:bg-night-800"><span>{p.place}</span><span className="muted">{p.time}</span></li>)}</ul></section>}
        {days.length > 0 && <section className="mt-6"><h3 className="mb-3 font-semibold">{t('trip_plan')}</h3><ol className="space-y-4">{days.map((d) => <li key={d.day_no} className="card p-3.5"><div className="text-sm font-semibold text-teal-800 dark:text-teal-500">{t('t_day', { n: d.day_no })}</div><p className="text-[15px]">{d.details}</p></li>)}</ol></section>}
        {trip.stay && <p className="mt-6"><b>{t('stay')}:</b> {trip.stay}</p>}
        {trip.transport && <p className="mt-1"><b>{t('transport')}:</b> {trip.transport}</p>}
        <List title={t('included')} items={trip.inclusions} /><List title={t('excluded')} items={trip.exclusions} icon="x" />
        <List title={t('dos')} items={trip.dos} /><List title={t('donts')} items={trip.donts} icon="x" />
      </div>}

      {tab === 'safety' && <div className="flex-1 space-y-4 overflow-y-auto p-5">
        <SosButton tripId={trip.id} />
        <div className="card p-5">
          <h3 className="flex items-center gap-2 font-semibold"><MapPin className="size-5 text-teal-700 dark:text-marigold-400" />{t('share_location')}</h3>
          <Button variant="outline" className="mt-3" onClick={shareLoc}>{t('share_location')}</Button>
        </div>
        <Family trip={trip} uid={me.profile.id} />
        <div className="card p-5">
          <h3 className="font-semibold">{t('emergency_contact')}</h3>
          {me.private.emergency_phone ? <p className="mt-1 text-[15px]">{me.private.emergency_name} · {me.private.emergency_phone}</p> : <p className="muted mt-1 text-sm">{t('emergency_set')} <Link to="/app/settings" className="font-semibold text-teal-800 underline dark:text-teal-500">{t('settings')}</Link></p>}
        </div>
      </div>}

      {tab === 'album' && <div className="flex-1 overflow-y-auto p-5">
        <div className="flex gap-2">
          <label className="flex-1"><input type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} /><span className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border hairline font-semibold"><ImagePlus className="size-5" />{up ? t('posting') : t('add_photos')}</span></label>
          <label className="flex-1"><input type="file" accept="image/*" hidden onChange={(e) => addPhotos(e.target.files, true)} /><span className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-marigold-500 font-semibold text-ink-900"><Camera className="size-5" />{t('group_photo')}</span></label>
        </div>
        <p className="muted mt-2 text-xs">{t('group_photo_cap', { title: trip.title })}</p>
        {photos.length === 0 ? <p className="muted py-10 text-center text-sm">{t('album_empty')}</p> : <div className="mt-4 grid grid-cols-3 gap-1">{photos.map((p) => <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="relative aspect-square overflow-hidden rounded-lg"><img src={img(p.url, 400)} alt="" className="size-full object-cover" />{p.is_group_photo && <span className="absolute bottom-1 left-1 rounded bg-marigold-500 px-1 text-[10px] font-bold text-ink-900">{t('group_photo')}</span>}</a>)}</div>}
      </div>}
    </div>
  )
}
