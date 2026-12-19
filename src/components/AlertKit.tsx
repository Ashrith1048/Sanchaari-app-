import { useState } from 'react'
import { ThumbsUp, ThumbsDown } from 'lucide-react'
import { useT } from '../lib/i18n'
import { useAuth } from '../lib/auth'
import { loadCities, findCity } from '../lib/cities'
import { ALERT_COLOR, type MapAlert } from '../lib/mapdata'
import { ago, fmtDateTime } from '../lib/format'
import { sb } from '../lib/supabase'
import { Button, Field, Sheet, useToast } from './ui'
import { CityInput } from './CityInput'

export function AlertBody({ a, onVoted }: { a: MapAlert; onVoted?: (c: { confirms: number; denies: number }) => void }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [voted, setVoted] = useState<boolean | null>(null)
  const vote = async (yes: boolean) => {
    if (!me) { toast(t('guest_join')); return }
    const { data, error } = await sb.rpc('sn_vote_alert', { p_alert: a.id, p_still_true: yes })
    if (error) { toast(t('something_wrong')); return }
    setVoted(yes); onVoted?.(data as { confirms: number; denies: number })
    try { navigator.vibrate?.(10) } catch { /* ignore */ }
  }
  return (
    <div>
      <div className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: ALERT_COLOR[a.kind] }} /><span className="eyebrow" style={{ color: ALERT_COLOR[a.kind] }}>{t('alert_' + a.kind)}</span><span className="text-[11px] text-white/50">· {ago(a.created_at, lang)}</span></div>
      <div className="mt-1.5 pr-8 text-[18px] font-bold leading-snug">{a.title}</div>
      <p className="mt-1.5 text-[14px] leading-relaxed text-white/75">{a.body}</p>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-white/55">
        <span>{a.source === 'official' ? t('alert_by_official', { src: a.source_name ?? '' }) : t('alert_by_traveller')}</span>
        <span>{t('alert_confirms', { n: a.confirms })}</span>
        {a.expires_at && <span>{t('alert_expires', { when: fmtDateTime(a.expires_at, lang) })}</span>}
      </div>
      <div className="mt-4 text-[13px] font-semibold">{t('alert_still')}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button onClick={() => vote(true)} className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition active:scale-95 ${voted === true ? 'bg-marigold-500 text-ink-900' : 'bg-white/10'}`}><ThumbsUp className="size-4" />{t('alert_yes')}</button>
        <button onClick={() => vote(false)} className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition active:scale-95 ${voted === false ? 'bg-white text-ink-900' : 'bg-white/10'}`}><ThumbsDown className="size-4" />{t('alert_no')}</button>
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
          <select className="field" value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })}><option value="">{'—'}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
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
