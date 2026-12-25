import { useState } from 'react'
import { ThumbsUp, ThumbsDown, BadgeCheck, UserRound } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { loadCities, findCity } from '../lib/cities'
import { ALERT_COLOR, type MapAlert } from '../lib/mapdata'
import { ago, fmtDateTime, left } from '../lib/format'
import { sb } from '../lib/supabase'
import { Button, Field, Sheet, useToast } from './ui'
import { CityInput } from './CityInput'

/** Who reported this alert: an official source or a fellow traveller. Shown on every alert. */
export function CredBadge({ a, small }: { a: Pick<MapAlert, 'source' | 'source_name'>; small?: boolean }) {
  const { t } = useT()
  const off = a.source === 'official'
  const I = off ? BadgeCheck : UserRound
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${small ? 'px-1.5 py-0.5 text-[10.5px]' : 'px-2 py-1 text-[11.5px]'} ${off ? 'bg-sky-400/15 text-sky-300' : 'bg-white/10 text-white/75'}`}>
      <I className={small ? 'size-3' : 'size-3.5'} />{off ? t('alert_badge_official') : t('alert_badge_traveller')}
    </span>
  )
}

export function AlertBody({ a, onVoted, hideHead }: { a: MapAlert; onVoted?: (c: { confirms: number; denies: number }) => void; hideHead?: boolean }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [voted, setVoted] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const vote = async (yes: boolean) => {
    if (!me) { toast(t('guest_join')); return }
    if (busy) return
    setBusy(true)
    const { data, error } = await sb.rpc('sn_vote_alert', { p_alert: a.id, p_still_true: yes })
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    setVoted(yes); onVoted?.(data as { confirms: number; denies: number })
    toast(t('alert_thanks'))
    try { navigator.vibrate?.(10) } catch { /* ignore */ }
  }
  const color = ALERT_COLOR[a.kind]
  const yes = a.confirms ?? 0, no = a.denies ?? 0
  const total = yes + no
  const trust = total ? yes / total : null
  // how much of its life the alert has left, for the expiry bar
  const life = a.expires_at ? (() => {
    const s = new Date(a.created_at).getTime(), e = new Date(a.expires_at!).getTime(), n = Date.now()
    return e > s ? Math.min(1, Math.max(0, (e - n) / (e - s))) : 0
  })() : null
  return (
    <div>
      {!hideHead && <>
        <div className="flex flex-wrap items-center gap-2 pr-10"><span className="relative grid size-2.5 place-items-center"><span className="absolute size-2.5 animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: color }} /><span className="size-2.5 rounded-full" style={{ background: color }} /></span><span className="eyebrow" style={{ color }}>{t('alert_' + a.kind)}</span><span className="text-[11px] text-white/50">{ago(a.created_at, lang)}</span></div>
        <div className="mt-1.5 pr-8 text-[19px] font-bold leading-snug">{a.title}</div>
      </>}
      <p className={`${hideHead ? '' : 'mt-1.5 '}text-[14px] leading-relaxed text-white/75`}>{a.body}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-white/60">
        <CredBadge a={a} />
        <span>{a.source === 'official' ? t('alert_by_official', { src: a.source_name ?? '' }) : t('alert_by_traveller')}</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white/[.05] p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-white/45">{t('alert_trust')}</div>
          <div className="mt-1 text-[13px] font-semibold">{t('alert_confirms', { n: yes })}{no > 0 && <span className="text-white/50"> · {t('alert_denies', { n: no })}</span>}</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-marigold-500 transition-[width] duration-500" style={{ width: `${trust == null ? 0 : Math.max(6, trust * 100)}%` }} /></div>
        </div>
        <div className="rounded-2xl bg-white/[.05] p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-white/45">{t('alert_expiry')}</div>
          <div className="mt-1 text-[13px] font-semibold">{a.expires_at ? t('alert_left', { left: left(a.expires_at, lang) }) : t('alert_no_expiry')}</div>
          {life != null && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(4, life * 100)}%`, background: color }} /></div>}
        </div>
      </div>
      {a.expires_at && <p className="mt-2 text-[11.5px] text-white/45">{t('alert_expires', { when: fmtDateTime(a.expires_at, lang) })}</p>}
      <div className="mt-4 text-[13px] font-semibold">{t('alert_still')}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => vote(true)} aria-pressed={voted === true} className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition active:scale-95 disabled:opacity-60 ${voted === true ? 'bg-marigold-500 text-ink-900' : 'bg-white/10'}`}><ThumbsUp className="size-4" />{t('alert_yes')}</button>
        <button type="button" disabled={busy} onClick={() => vote(false)} aria-pressed={voted === false} className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition active:scale-95 disabled:opacity-60 ${voted === false ? 'bg-white text-ink-900' : 'bg-white/10'}`}><ThumbsDown className="size-4" />{t('alert_no')}</button>
      </div>
    </div>
  )
}

export function ReportAlert({ onClose, places, defaultPlace }: { onClose: () => void; places: { slug: string; name: string; lat: number; lng: number }[]; defaultPlace?: string }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [f, setF] = useState({ kind: 'scam' as 'scam' | 'road' | 'weather', place: defaultPlace ?? '', city: '', title: '', body: '', lat: null as number | null, lng: null as number | null })
  const [busy, setBusy] = useState(false)
  async function send() {
    if (!me) return
    const p = places.find((x) => x.slug === f.place)
    let lat = f.lat ?? p?.lat ?? null, lng = f.lng ?? p?.lng ?? null
    if (lat == null && f.city) { const c = findCity(await loadCities(), f.city); if (c) { lat = c.lat; lng = c.lng } }
    setBusy(true)
    const { error } = await sb.from('sn_alerts').insert({ user_id: me.profile.id, kind: f.kind, place_slug: f.place || null, lat, lng, title: f.title.trim(), body: f.body.trim() })
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    toast(t('alert_sent')); onClose()
  }
  return (
    <Sheet open onClose={onClose} title={t('alert_new')}>
      <div className="space-y-4">
        <Field label={t('alert_kind')}><div className="grid grid-cols-3 gap-2">{(['scam', 'road', 'weather'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setF({ ...f, kind: k })} aria-pressed={f.kind === k} className={`rounded-2xl border px-2 py-3 text-[13px] font-bold transition ${f.kind === k ? 'border-transparent text-white' : 'hairline'}`} style={f.kind === k ? { background: ALERT_COLOR[k] } : undefined}>{t('alert_' + k)}</button>))}</div></Field>
        <Field label={t('alert_where')}>
          <select className="field" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })}><option value="">{t('map_pick_place')}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
          {!f.place && <CityInput id="alert-city" className="mt-2" value={f.city} onChange={(v) => setF({ ...f, city: v })} placeholder={t('city_hint')} />}
          <button type="button" className="mt-2 text-sm font-semibold text-teal-800 underline dark:text-marigold-400" onClick={() => navigator.geolocation?.getCurrentPosition((p) => { setF((x) => ({ ...x, lat: p.coords.latitude, lng: p.coords.longitude })); toast(t('done')) })}>{f.lat != null ? '✓ ' : ''}{t('use_location')}</button>
        </Field>
        <Field label={t('alert_title')}><input className="field" maxLength={90} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('alert_body')}><textarea className="field min-h-24" maxLength={600} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        <p className="muted text-xs">{t('alert_review')}</p>
        <Button className="w-full" size="lg" busy={busy} disabled={f.title.trim().length < 6 || f.body.trim().length < 10 || (!f.place && !f.city && f.lat == null)} onClick={send}>{t('send')}</Button>
      </div>
    </Sheet>
  )
}
