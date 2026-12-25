import { useEffect, useState, type ReactNode } from 'react'
import { Plus, Trash2, ImagePlus, Eye, Check, CircleAlert, MapPin, CalendarDays, Users, Tag, Compass, ListChecks, Rocket, ArrowUp, ArrowDown } from 'lucide-react'
import { sb, type Place, type Trip } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { fmtDateTime, fmtRange, img, inr, nights, todayIST, addDays } from '../lib/format'

/** tomorrow at 6 PM in India, the starting suggestion for a scheduled release */
function defaultDrop() { return new Date(addDays(todayIST(), 1) + 'T18:00:00+05:30').toISOString() }
/** ISO time to the value a datetime-local field expects, in India time */
function toLocalInput(iso: string) { return new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 16) }
import { uploadMedia } from '../lib/upload'
import { Button, Field, Seg, Sheet, useToast } from './ui'
import { VIBES } from '../pages/app/Explore'
import { CityInput } from './CityInput'

/** One numbered part of the form, with an anchor the readiness chips scroll to. */
const Sec = ({ id, n, icon: I, title, children }: { id: string; n: number; icon: typeof Tag; title: string; children: ReactNode }) => (
  <section id={id} className="scroll-mt-32 space-y-4">
    <h2 className="flex items-center gap-2.5 border-b hairline pb-2 font-display text-lg font-semibold"><span className="grid size-7 place-items-center rounded-lg bg-marigold-500 text-xs font-bold text-ink-900">{n}</span><I className="muted size-4" />{title}</h2>
    {children}
  </section>
)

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

  const [errs, setErrs] = useState<Record<string, string>>({}); const [tried, setTried] = useState(false); const [preview, setPreview] = useState(false)
  /** every rule a trip must meet before it is saved, keyed by the field it belongs to */
  const validate = () => {
    const e: Record<string, string> = {}
    if (f.title.trim().length < 4) e.title = t('h_tf_err_title')
    if (!initial?.id && f.start_date < todayIST()) e.start_date = t('h_tf_err_past')
    if (f.end_date < f.start_date) e.end_date = t('h_tf_err_dates')
    if (!(f.seats_total >= 1 && f.seats_total <= 60)) e.seats_total = t('h_tf_err_seats')
    if (f.seats_women < 0 || f.seats_women > f.seats_total) e.seats_women = t('h_tf_err_women')
    if (f.kind === 'paid') {
      if (!(f.price_per_head > 0)) e.price_per_head = t('h_tf_err_price')
      if (f.early_bird_price != null && f.early_bird_price > 0 && f.early_bird_price >= f.price_per_head) e.early_bird_price = t('h_tf_err_eb')
      if (f.early_bird_seats < 0 || f.early_bird_seats > f.seats_total) e.early_bird_seats = t('h_tf_err_eb_seats')
    }
    return e
  }
  // once a save was tried, errors update as the host types
  useEffect(() => { if (tried) setErrs(validate()) }, [f, tried]) // eslint-disable-line
  const save = async (status: 'published' | 'draft') => {
    if (!me) return
    const e = validate()
    setErrs(e); setTried(true)
    const first = Object.keys(e)[0]
    if (first) { toast(e[first]); document.getElementById('tf-' + first)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return }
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

  const err = (k: string) => errs[k] ? <p className="mt-1 flex items-center gap-1 text-sm text-red-600 dark:text-red-400"><CircleAlert className="size-3.5 shrink-0" />{errs[k]}</p> : null
  const fc = (k: string, extra = '') => `field ${extra} ${errs[k] ? 'ring-2 ring-red-500/60' : ''}`
  const checks: { k: string; ok: boolean; to: string }[] = [
    { k: 'title', ok: f.title.trim().length >= 4, to: 'sec-basics' }, { k: 'place', ok: !!f.place_slug, to: 'sec-basics' },
    { k: 'cover', ok: !!coverShown, to: 'sec-story' }, { k: 'summary', ok: f.summary.trim().length >= 20, to: 'sec-story' },
    { k: 'days', ok: f.days.some((d) => d.details.trim()), to: 'sec-plan' }, { k: 'pickup', ok: f.pickup.some((p) => p.place.trim()), to: 'sec-plan' },
    { k: 'inc', ok: lines(f.inc).length > 0, to: 'sec-details' },
  ]
  const ready = checks.filter((c) => c.ok).length
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const moveDay = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= f.days.length) return; const n = [...f.days]; [n[i], n[j]] = [n[j], n[i]]; set('days', n) }
  let n = 0

  return (
    <div className="space-y-8">
      <div className="card p-4">
        <div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold">{t('h_tf_ready', { n: ready, total: checks.length })}</span><button type="button" onClick={() => setPreview(true)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 dark:text-marigold-400"><Eye className="size-4" />{t('h_tf_preview')}</button></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-white/10"><div className="h-full rounded-full bg-marigold-500 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(ready / checks.length) * 100}%` }} /></div>
        <div className="mt-3 flex flex-wrap gap-1.5">{checks.map((c) => <button type="button" key={c.k} onClick={() => go(c.to)} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${c.ok ? 'border-marigold-500/50 bg-marigold-100 text-ink-900' : 'hairline muted'}`}>{c.ok && <Check className="size-3" />}{t('h_tf_chk_' + c.k)}</button>)}</div>
      </div>

      <Sec id="sec-basics" n={++n} icon={Compass} title={t('h_tf_sec_basics')}>
        {canPaid ? <Seg value={f.kind} onChange={(v) => set('kind', v)} options={[{ v: 'paid', l: t('h_tf_paid') }, { v: 'free', l: t('h_tf_free') }]} />
          : <p className="rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900 dark:bg-night-800 dark:text-sand-100">{t('trip_free_note')}</p>}
        <Field label={t('t_title')}><input id="tf-title" className={fc('title')} aria-invalid={!!errs.title} placeholder={t('t_title_ph')} maxLength={90} value={f.title} onChange={(e) => set('title', e.target.value)} /><p className="muted mt-1 text-right text-xs">{f.title.length}/90</p>{err('title')}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('t_place')}><select className="field" value={f.place_slug} onChange={(e) => set('place_slug', e.target.value)}><option value="">{t('pick_place')}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{lang === 'hi' ? p.name_hi || p.name : p.name} · {p.state}</option>)}</select></Field>
          <Field label={t('t_from')}><CityInput id="trip-from" value={f.start_city} onChange={(v) => set('start_city', v)} placeholder={t('city_hint')} /></Field>
        </div>
        <div><span className="label">{t('t_vibes')}</span><div className="flex flex-wrap gap-2">{VIBES.map((v) => <button type="button" key={v} aria-pressed={f.vibes.includes(v)} className={`chip ${f.vibes.includes(v) ? 'chip-on' : ''}`} onClick={() => set('vibes', f.vibes.includes(v) ? f.vibes.filter((x) => x !== v) : [...f.vibes, v])}>{t('v_' + v)}</button>)}</div></div>
      </Sec>

      <Sec id="sec-when" n={++n} icon={CalendarDays} title={t('h_tf_sec_when')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('t_start')}><input id="tf-start_date" type="date" className={fc('start_date')} min={initial?.id ? undefined : todayIST()} value={f.start_date} onChange={(e) => { const v = e.target.value; setF((x) => ({ ...x, start_date: v, end_date: x.end_date < v ? v : x.end_date })) }} />{err('start_date')}</Field>
          <Field label={t('t_end')} hint={f.end_date >= f.start_date ? t('h_tf_nights', { n: nights(f.start_date, f.end_date) }) : undefined}><input id="tf-end_date" type="date" className={fc('end_date')} min={f.start_date} value={f.end_date} onChange={(e) => set('end_date', e.target.value)} />{err('end_date')}</Field>
          <Field label={t('t_seats')}><input id="tf-seats_total" type="number" inputMode="numeric" min={1} max={60} className={fc('seats_total')} value={f.seats_total} onChange={(e) => set('seats_total', Number(e.target.value))} />{err('seats_total')}</Field>
          <Field label={t('t_women')} hint={t('women_seats_note', { n: f.seats_women, total: f.seats_total })}><input id="tf-seats_women" type="number" inputMode="numeric" min={0} max={f.seats_total} className={fc('seats_women')} value={f.seats_women} onChange={(e) => set('seats_women', Number(e.target.value))} />{err('seats_women')}</Field>
        </div>
      </Sec>

      {f.kind === 'paid' && <Sec id="sec-price" n={++n} icon={Tag} title={t('h_tf_sec_price')}>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('t_price')}><input id="tf-price_per_head" type="number" inputMode="numeric" min={0} step={50} className={fc('price_per_head')} value={f.price_per_head} onChange={(e) => set('price_per_head', Number(e.target.value))} />{err('price_per_head')}</Field>
          <Field label={t('t_eb_price')} hint={t('optional')}><input id="tf-early_bird_price" type="number" inputMode="numeric" min={0} step={50} className={fc('early_bird_price')} value={f.early_bird_price ?? ''} onChange={(e) => set('early_bird_price', e.target.value ? Number(e.target.value) : null)} />{err('early_bird_price')}</Field>
          <Field label={t('t_eb_seats')}><input id="tf-early_bird_seats" type="number" inputMode="numeric" min={0} max={f.seats_total} className={fc('early_bird_seats')} value={f.early_bird_seats} onChange={(e) => set('early_bird_seats', Number(e.target.value))} />{err('early_bird_seats')}</Field>
        </div>
        <p className="muted text-sm">{t('h_tf_fee_note')}</p>
      </Sec>}

      <Sec id="sec-story" n={++n} icon={ImagePlus} title={t('h_tf_sec_story')}>
        <Field label={t('t_summary')}><textarea className="field min-h-24" placeholder={t('t_summary_ph')} maxLength={600} value={f.summary} onChange={(e) => set('summary', e.target.value)} /><p className="muted mt-1 text-right text-xs">{f.summary.length}/600</p></Field>
        <div>
          <span className="label">{t('t_cover')}</span>
          <div className="flex flex-wrap items-center gap-3">
            {coverShown ? <img src={img(coverShown, 300)} alt="" className="h-20 w-28 rounded-xl object-cover" /> : <div className="h-20 w-28 rounded-xl bg-sand-100 dark:bg-night-800" />}
            <label className="cursor-pointer"><input type="file" accept="image/*" hidden onChange={(e) => cover(e.target.files?.[0])} /><span className="inline-flex items-center gap-2 rounded-xl border hairline px-3 py-2 text-sm font-semibold"><ImagePlus className="size-4" />{up ? t('posting') : t('t_cover_upload')}</span></label>
            {f.cover_url && place?.photo_url && <button type="button" className="text-sm text-teal-800 underline dark:text-marigold-400" onClick={() => setF((x) => ({ ...x, cover_url: null }))}>{t('t_cover_place')}</button>}
          </div>
        </div>
      </Sec>

      <Sec id="sec-plan" n={++n} icon={MapPin} title={t('h_tf_sec_plan')}>
        <div>
          <span className="label">{t('t_pickup')}</span>
          <div className="space-y-2">{f.pickup.map((p, i) => (
            <div key={i} className="flex gap-2">
              <input className="field min-w-0 flex-1" placeholder={t('t_pickup_place')} value={p.place} onChange={(e) => set('pickup', f.pickup.map((x, k) => (k === i ? { ...x, place: e.target.value } : x)))} />
              <input className="field w-28 sm:w-40" placeholder={t('t_pickup_time')} value={p.time} onChange={(e) => set('pickup', f.pickup.map((x, k) => (k === i ? { ...x, time: e.target.value } : x)))} />
              <button type="button" onClick={() => set('pickup', f.pickup.filter((_, k) => k !== i))} className="muted px-2" aria-label={t('remove')}><Trash2 className="size-4" /></button>
            </div>
          ))}</div>
          <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 dark:text-marigold-400" onClick={() => set('pickup', [...f.pickup, { place: '', time: '' }])}><Plus className="size-4" />{t('add')}</button>
        </div>
        <div>
          <span className="label">{t('t_days')}</span>
          <ol className="relative space-y-3 border-l-2 border-dashed border-marigold-500/50 pl-4">{f.days.map((d, i) => (
            <li key={i} className="card relative p-3">
              <span className="absolute -left-[23px] top-4 size-3 rounded-full bg-marigold-500 ring-4 ring-sand-50 dark:ring-night-950" aria-hidden />
              <div className="mb-2 flex items-center justify-between text-sm font-semibold">{t('t_day', { n: i + 1 })}
                <span className="flex items-center gap-1">
                  <button type="button" disabled={i === 0} onClick={() => moveDay(i, -1)} className="muted rounded p-1 disabled:opacity-30" aria-label={t('h_tf_up')}><ArrowUp className="size-4" /></button>
                  <button type="button" disabled={i === f.days.length - 1} onClick={() => moveDay(i, 1)} className="muted rounded p-1 disabled:opacity-30" aria-label={t('h_tf_down')}><ArrowDown className="size-4" /></button>
                  <button type="button" onClick={() => set('days', f.days.filter((_, k) => k !== i))} className="muted rounded p-1" aria-label={t('remove')}><Trash2 className="size-4" /></button>
                </span>
              </div>
              <input className="field mb-2" placeholder={t('h_tf_day_title')} maxLength={80} value={d.title} onChange={(e) => set('days', f.days.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))} />
              <textarea className="field min-h-16" placeholder={t('t_day_details')} value={d.details} onChange={(e) => set('days', f.days.map((x, k) => (k === i ? { ...x, details: e.target.value } : x)))} />
            </li>
          ))}</ol>
          <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 dark:text-marigold-400" onClick={() => set('days', [...f.days, { title: '', details: '' }])}><Plus className="size-4" />{t('add')}</button>
        </div>
      </Sec>

      <Sec id="sec-details" n={++n} icon={ListChecks} title={t('h_tf_sec_details')}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('t_inc')} hint={t('t_one_per_line')}><textarea className="field min-h-24" value={f.inc} onChange={(e) => set('inc', e.target.value)} /></Field>
          <Field label={t('t_exc')} hint={t('t_one_per_line')}><textarea className="field min-h-24" value={f.exc} onChange={(e) => set('exc', e.target.value)} /></Field>
          <Field label={t('t_dos')} hint={t('t_one_per_line')}><textarea className="field min-h-20" value={f.dos} onChange={(e) => set('dos', e.target.value)} /></Field>
          <Field label={t('t_donts')} hint={t('t_one_per_line')}><textarea className="field min-h-20" value={f.donts} onChange={(e) => set('donts', e.target.value)} /></Field>
          <Field label={t('t_stay')}><input className="field" value={f.stay} onChange={(e) => set('stay', e.target.value)} /></Field>
          <Field label={t('t_transport')}><input className="field" placeholder="Bike, Hunter 350" value={f.transport} onChange={(e) => set('transport', e.target.value)} /></Field>
        </div>
        <Field label={t('t_policy')}><textarea className="field min-h-16" placeholder={t('cancel_refund_rule')} value={f.policy} onChange={(e) => set('policy', e.target.value)} /></Field>
      </Sec>

      {isHost && <Sec id="sec-release" n={++n} icon={Rocket} title={t('h_tf_sec_release')}>
        <div className="card space-y-3 p-4">
          <span className="label">{t('t_drop')}</span>
          <Seg value={f.drop} onChange={(v) => set('drop', v)} options={[{ v: 'now', l: t('t_drop_now') }, { v: 'later', l: t('t_drop_later') }]} />
          {f.drop === 'later' && <>
            <input type="datetime-local" className="field" aria-label={t('t_drop_when')} min={toLocalInput(new Date().toISOString())}
              value={toLocalInput(f.drop_at && new Date(f.drop_at) > new Date() ? f.drop_at : defaultDrop())}
              onChange={(e) => e.target.value && set('drop_at', new Date(e.target.value + ':00+05:30').toISOString())} />
            <p className="muted text-sm">{t('t_drop_note', { when: fmtDateTime(f.drop_at && new Date(f.drop_at) > new Date() ? f.drop_at : defaultDrop(), lang) })}</p>
            <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 accent-marigold-500" checked={f.followers_early} onChange={(e) => set('followers_early', e.target.checked)} />{t('t_followers_early')}</label>
          </>}
        </div>
      </Sec>}

      {tried && Object.keys(errs).length > 0 && <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"><CircleAlert className="size-4" />{t('h_tf_fix')}</p>}
      <div className={`flex gap-2 pt-2 ${isHost ? 'sticky bottom-0 z-20 -mx-4 border-t hairline bg-sand-50/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:bg-night-950/95 lg:mx-0 lg:rounded-2xl lg:border' : ''}`}>
        <Button variant="outline" size="lg" onClick={() => setPreview(true)} aria-label={t('h_tf_preview')}><Eye className="size-5" /><span className="hidden sm:inline">{t('h_tf_preview')}</span></Button>
        {isHost && <Button variant="outline" size="lg" busy={busy} onClick={() => save('draft')}>{t('t_draft')}</Button>}
        <Button className="flex-1" size="lg" busy={busy} onClick={() => save('published')}>{t('t_publish')}</Button>
      </div>

      <Sheet open={preview} onClose={() => setPreview(false)} title={t('h_tf_preview_h')}>
        <div className="overflow-hidden rounded-2xl border hairline">
          <div className="relative h-44 bg-sand-100 dark:bg-white/[.05]">
            {coverShown && <img src={img(coverShown, 800)} alt="" className="h-full w-full object-cover" />}
            <div className="absolute inset-0 bg-gradient-to-t from-night-950/85 to-transparent" />
            <div className="absolute inset-x-4 bottom-3 text-sand-50">
              <p className="text-xs font-semibold uppercase tracking-wide opacity-80">{place ? (lang === 'hi' ? place.name_hi || place.name : place.name) : ''}{place && f.start_city ? ' · ' : ''}{f.start_city}</p>
              <p className="font-display text-2xl font-semibold leading-tight">{f.title.trim() || t('h_tf_untitled')}</p>
            </div>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" />{f.end_date >= f.start_date ? fmtRange(f.start_date, f.end_date, lang) : f.start_date}</span>
              <span className="inline-flex items-center gap-1"><Users className="size-4" />{t('h_tf_seats', { n: f.seats_total })}</span>
              <span className="inline-flex items-center gap-1 font-semibold"><Tag className="size-4" />{f.kind === 'paid' ? `${inr(f.early_bird_price && f.early_bird_seats ? f.early_bird_price : f.price_per_head)} ${t('h_tf_per_person')}` : t('h_free')}</span>
            </div>
            {f.summary.trim() && <p className="text-[15px]">{f.summary.trim()}</p>}
            {f.vibes.length > 0 && <div className="flex flex-wrap gap-1.5">{f.vibes.map((v) => <span key={v} className="rounded-full border hairline px-2 py-0.5 text-xs">{t('v_' + v)}</span>)}</div>}
            {f.days.some((d) => d.details.trim() || d.title.trim())
              ? <ol className="space-y-2 border-l-2 border-marigold-500/60 pl-3">{f.days.filter((d) => d.details.trim() || d.title.trim()).map((d, i) => <li key={i}><p className="text-sm font-semibold">{t('t_day', { n: i + 1 })}{d.title.trim() ? `: ${d.title.trim()}` : ''}</p>{d.details.trim() && <p className="muted text-sm">{d.details.trim()}</p>}</li>)}</ol>
              : <p className="muted text-sm">{t('h_tf_no_days')}</p>}
            {lines(f.inc).length > 0 && <div><p className="label">{t('t_inc')}</p><ul className="space-y-1 text-sm">{lines(f.inc).map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-marigold-500" />{x}</li>)}</ul></div>}
          </div>
        </div>
        <Button variant="outline" className="mt-4 w-full" onClick={() => setPreview(false)}>{t('h_tf_close')}</Button>
      </Sheet>
    </div>
  )
}
