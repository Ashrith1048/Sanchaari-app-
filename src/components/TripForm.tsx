import { useEffect, useState } from 'react'
import { Plus, Trash2, ImagePlus } from 'lucide-react'
import { sb, type Place, type Trip } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { fmtDateTime, img, todayIST, addDays } from '../lib/format'

/** tomorrow at 6 PM in India, the starting suggestion for a scheduled release */
function defaultDrop() { return new Date(addDays(todayIST(), 1) + 'T18:00:00+05:30').toISOString() }
/** ISO time to the value a datetime-local field expects, in India time */
function toLocalInput(iso: string) { return new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16) }
import { uploadMedia } from '../lib/upload'
import { Button, Field, Seg, useToast } from './ui'
import { VIBES } from '../pages/app/Explore'
import { CityInput } from './CityInput'

type Day = { title: string; details: string }
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

export function TripForm({ initial, onSaved, canPaid }: { initial?: Trip & { days?: Day[] }; onSaved: (id: string) => void; canPaid: boolean }) {
  const { t, lang } = useT(); const { me } = useAuth(); const toast = useToast()
  const [places, setPlaces] = useState<Place[]>([])
  const [f, setF] = useState(() => ({
    kind: initial?.kind ?? (canPaid ? 'paid' : 'free'),
    title: initial?.title ?? '', summary: initial?.summary ?? '', place_slug: initial?.place_slug ?? '', start_city: initial?.start_city ?? me?.profile.home_city ?? '',
    start_date: initial?.start_date ?? addDays(todayIST(), 7), end_date: initial?.end_date ?? addDays(todayIST(), 8),
    seats_total: initial?.seats_total ?? 10, seats_women: initial?.seats_women ?? 0,
    price_per_head: initial?.price_per_head ?? 0, early_bird_price: initial?.early_bird_price ?? null as number | null, early_bird_seats: initial?.early_bird_seats ?? 0,
    pickup: initial?.pickup_points ?? [{ place: '', time: '' }],
    inc: (initial?.inclusions ?? []).join('\n'), exc: (initial?.exclusions ?? []).join('\n'), dos: (initial?.dos ?? []).join('\n'), donts: (initial?.donts ?? []).join('\n'),
    stay: initial?.stay ?? '', transport: initial?.transport ?? '', vibes: initial?.vibes ?? [] as string[], policy: initial?.cancel_policy ?? '',
    cover_url: initial?.cover_url ?? null as string | null, cover_credit: initial?.cover_credit ?? null as string | null, cover_link: initial?.cover_link ?? null as string | null,
    drop: initial?.drop_at ? 'later' : 'now', drop_at: initial?.drop_at ?? null as string | null, followers_early: initial?.followers_early ?? false,
    days: initial?.days?.length ? initial.days : [{ title: '', details: '' }] as Day[],
  }))
  const [busy, setBusy] = useState(false); const [up, setUp] = useState(false)
  useEffect(() => { sb.from('sn_places').select('*').order('sort').then(({ data }) => setPlaces((data ?? []) as Place[])) }, [])
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }))
  const place = places.find((p) => p.slug === f.place_slug)
  const isHost = me?.profile.account_type === 'host'

  const save = async (status: 'published' | 'draft') => {
    if (!me) return
    if (f.end_date < f.start_date) { toast(t('dates_bad')); return }
    if (f.seats_women > f.seats_total) { toast(t('seats_bad')); return }
    if (f.title.trim().length < 4) { toast(t('t_title')); return }
    setBusy(true)
    const row = {
      host_id: me.profile.id, kind: f.kind, title: f.title.trim(), summary: f.summary.trim(), place_slug: f.place_slug || null, start_city: f.start_city.trim(),
      start_date: f.start_date, end_date: f.end_date, seats_total: Number(f.seats_total), seats_women: Number(f.seats_women),
      price_per_head: f.kind === 'paid' ? Number(f.price_per_head) : 0,
      early_bird_price: f.kind === 'paid' && f.early_bird_price ? Number(f.early_bird_price) : null,
      early_bird_seats: f.kind === 'paid' && f.early_bird_price ? Number(f.early_bird_seats) : 0,
      pickup_points: f.pickup.filter((p) => p.place.trim()), inclusions: lines(f.inc), exclusions: lines(f.exc), dos: lines(f.dos), donts: lines(f.donts),
      stay: f.stay.trim(), transport: f.transport.trim(), vibes: f.vibes, cancel_policy: f.policy.trim(),
      cover_url: f.cover_url ?? place?.photo_url ?? null, cover_credit: f.cover_url ? f.cover_credit : place?.photo_credit ?? null, cover_link: f.cover_url ? f.cover_link : place?.photo_link ?? null,
      status, drop_at: isHost && f.drop === 'later' ? (f.drop_at && new Date(f.drop_at) > new Date() ? f.drop_at : defaultDrop()) : null,
      followers_early: isHost && f.drop === 'later' ? f.followers_early : false,
    }
    const q = initial?.id ? sb.from('sn_trips').update(row).eq('id', initial.id).select('id').single() : sb.from('sn_trips').insert(row).select('id').single()
    const { data, error } = await q
    if (error) { setBusy(false); toast(error.message.includes('paid_needs_approved_host') ? 'Paid trips go live once Sanchaari approves your host account. Save it as a draft for now.' : error.message.includes('seats_below_taken') ? 'You already have more travellers than that.' : t('something_wrong')); return }
    const id = data.id as string
    await sb.from('sn_trip_days').delete().eq('trip_id', id)
    const days = f.days.filter((d) => d.details.trim() || d.title.trim()).map((d, i) => ({ trip_id: id, day_no: i + 1, title: d.title.trim(), details: d.details.trim() }))
    if (days.length) await sb.from('sn_trip_days').insert(days)
    setBusy(false); toast(status === 'published' ? t('t_created') : t('saved_ok')); onSaved(id)
  }
  const cover = async (file?: File) => {
    if (!file || !me) return
    setUp(true)
    try { const url = await uploadMedia(me.profile.id, file, 'covers'); setF((x) => ({ ...x, cover_url: url, cover_credit: null, cover_link: null })) } catch { toast(t('something_wrong')) }
    setUp(false)
  }
  const coverShown = f.cover_url ?? place?.photo_url

  return (
    <div className="space-y-5">
      {canPaid ? <Seg value={f.kind} onChange={(v) => set('kind', v)} options={[{ v: 'paid', l: 'Paid trip' }, { v: 'free', l: 'Free, costs shared' }]} />
        : <p className="rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900 dark:bg-night-800 dark:text-teal-100">{t('trip_free_note')}</p>}
      <Field label={t('t_title')}><input className="field" placeholder={t('t_title_ph')} maxLength={90} value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('t_place')}><select className="field" value={f.place_slug} onChange={(e) => set('place_slug', e.target.value)}><option value="">{t('pick_place')}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{lang === 'hi' ? p.name_hi || p.name : p.name} · {p.state}</option>)}</select></Field>
        <Field label={t('t_from')}><CityInput id="trip-from" value={f.start_city} onChange={(v) => set('start_city', v)} placeholder={t('city_hint')} /></Field>
        <Field label={t('t_start')}><input type="date" className="field" min={todayIST()} value={f.start_date} onChange={(e) => set('start_date', e.target.value)} /></Field>
        <Field label={t('t_end')}><input type="date" className="field" min={f.start_date} value={f.end_date} onChange={(e) => set('end_date', e.target.value)} /></Field>
        <Field label={t('t_seats')}><input type="number" min={1} max={60} className="field" value={f.seats_total} onChange={(e) => set('seats_total', Number(e.target.value))} /></Field>
        <Field label={t('t_women')} hint={t('women_seats_note', { n: f.seats_women, total: f.seats_total })}><input type="number" min={0} max={f.seats_total} className="field" value={f.seats_women} onChange={(e) => set('seats_women', Number(e.target.value))} /></Field>
      </div>
      {f.kind === 'paid' && <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t('t_price')}><input type="number" min={0} step={50} className="field" value={f.price_per_head} onChange={(e) => set('price_per_head', Number(e.target.value))} /></Field>
        <Field label={t('t_eb_price')} hint={t('optional')}><input type="number" min={0} step={50} className="field" value={f.early_bird_price ?? ''} onChange={(e) => set('early_bird_price', e.target.value ? Number(e.target.value) : null)} /></Field>
        <Field label={t('t_eb_seats')}><input type="number" min={0} max={f.seats_total} className="field" value={f.early_bird_seats} onChange={(e) => set('early_bird_seats', Number(e.target.value))} /></Field>
      </div>}
      <Field label={t('t_summary')}><textarea className="field min-h-24" placeholder={t('t_summary_ph')} maxLength={600} value={f.summary} onChange={(e) => set('summary', e.target.value)} /></Field>

      <div>
        <span className="label">{t('t_cover')}</span>
        <div className="flex items-center gap-3">
          {coverShown ? <img src={img(coverShown, 300)} alt="" className="h-20 w-28 rounded-xl object-cover" /> : <div className="h-20 w-28 rounded-xl bg-sand-100 dark:bg-night-800" />}
          <label className="cursor-pointer"><input type="file" accept="image/*" hidden onChange={(e) => cover(e.target.files?.[0])} /><span className="inline-flex items-center gap-2 rounded-xl border hairline px-3 py-2 text-sm font-semibold"><ImagePlus className="size-4" />{up ? t('posting') : t('t_cover_upload')}</span></label>
          {f.cover_url && place?.photo_url && <button className="text-sm text-teal-800 underline dark:text-marigold-400" onClick={() => setF((x) => ({ ...x, cover_url: null }))}>{t('t_cover_place')}</button>}
        </div>
      </div>

      <div><span className="label">{t('t_vibes')}</span><div className="flex flex-wrap gap-2">{VIBES.map((v) => <button type="button" key={v} className={`chip ${f.vibes.includes(v) ? 'chip-on' : ''}`} onClick={() => set('vibes', f.vibes.includes(v) ? f.vibes.filter((x) => x !== v) : [...f.vibes, v])}>{t('v_' + v)}</button>)}</div></div>

      <div>
        <span className="label">{t('t_pickup')}</span>
        <div className="space-y-2">{f.pickup.map((p, i) => (
          <div key={i} className="flex gap-2">
            <input className="field" placeholder={t('t_pickup_place')} value={p.place} onChange={(e) => set('pickup', f.pickup.map((x, k) => (k === i ? { ...x, place: e.target.value } : x)))} />
            <input className="field w-40" placeholder={t('t_pickup_time')} value={p.time} onChange={(e) => set('pickup', f.pickup.map((x, k) => (k === i ? { ...x, time: e.target.value } : x)))} />
            <button type="button" onClick={() => set('pickup', f.pickup.filter((_, k) => k !== i))} className="muted px-2" aria-label={t('remove')}><Trash2 className="size-4" /></button>
          </div>
        ))}</div>
        <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 dark:text-teal-500" onClick={() => set('pickup', [...f.pickup, { place: '', time: '' }])}><Plus className="size-4" />{t('add')}</button>
      </div>

      <div>
        <span className="label">{t('t_days')}</span>
        <div className="space-y-3">{f.days.map((d, i) => (
          <div key={i} className="card p-3">
            <div className="mb-2 flex items-center justify-between text-sm font-semibold text-teal-800 dark:text-teal-500">{t('t_day', { n: i + 1 })}<button type="button" onClick={() => set('days', f.days.filter((_, k) => k !== i))} className="muted" aria-label={t('remove')}><Trash2 className="size-4" /></button></div>
            <textarea className="field min-h-16" placeholder={t('t_day_details')} value={d.details} onChange={(e) => set('days', f.days.map((x, k) => (k === i ? { ...x, details: e.target.value } : x)))} />
          </div>
        ))}</div>
        <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 dark:text-teal-500" onClick={() => set('days', [...f.days, { title: '', details: '' }])}><Plus className="size-4" />{t('add')}</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('t_inc')} hint={t('t_one_per_line')}><textarea className="field min-h-24" value={f.inc} onChange={(e) => set('inc', e.target.value)} /></Field>
        <Field label={t('t_exc')} hint={t('t_one_per_line')}><textarea className="field min-h-24" value={f.exc} onChange={(e) => set('exc', e.target.value)} /></Field>
        <Field label={t('t_dos')} hint={t('t_one_per_line')}><textarea className="field min-h-20" value={f.dos} onChange={(e) => set('dos', e.target.value)} /></Field>
        <Field label={t('t_donts')} hint={t('t_one_per_line')}><textarea className="field min-h-20" value={f.donts} onChange={(e) => set('donts', e.target.value)} /></Field>
        <Field label={t('t_stay')}><input className="field" value={f.stay} onChange={(e) => set('stay', e.target.value)} /></Field>
        <Field label={t('t_transport')}><input className="field" placeholder="Bike, Hunter 350" value={f.transport} onChange={(e) => set('transport', e.target.value)} /></Field>
      </div>
      <Field label={t('t_policy')}><textarea className="field min-h-16" placeholder={t('cancel_refund_rule')} value={f.policy} onChange={(e) => set('policy', e.target.value)} /></Field>

      {isHost && <div className="card space-y-3 p-4">
        <span className="label">{t('t_drop')}</span>
        <Seg value={f.drop} onChange={(v) => set('drop', v)} options={[{ v: 'now', l: t('t_drop_now') }, { v: 'later', l: t('t_drop_later') }]} />
        {f.drop === 'later' && <>
          <input type="datetime-local" className="field" aria-label={t('t_drop_when')} min={toLocalInput(new Date().toISOString())}
            value={toLocalInput(f.drop_at && new Date(f.drop_at) > new Date() ? f.drop_at : defaultDrop())}
            onChange={(e) => e.target.value && set('drop_at', new Date(e.target.value + ':00+05:30').toISOString())} />
          <p className="muted text-sm">{t('t_drop_note', { when: fmtDateTime(f.drop_at && new Date(f.drop_at) > new Date() ? f.drop_at : defaultDrop(), lang) })}</p>
          <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 accent-teal-800" checked={f.followers_early} onChange={(e) => set('followers_early', e.target.checked)} />{t('t_followers_early')}</label>
        </>}
      </div>}

      <div className="flex gap-2 pt-2">
        <Button className="flex-1" size="lg" busy={busy} onClick={() => save('published')}>{t('t_publish')}</Button>
        {isHost && <Button variant="outline" size="lg" busy={busy} onClick={() => save('draft')}>{t('t_draft')}</Button>}
      </div>
    </div>
  )
}
