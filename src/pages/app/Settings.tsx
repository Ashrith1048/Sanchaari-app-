import { useEffect, useState } from 'react'
import { AccountCard } from '../../components/AccountCard'
import { Link, useNavigate } from 'react-router-dom'
import { Camera, ChevronRight, ShieldCheck } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { applyTheme, getTheme, type ThemePref } from '../../lib/theme'
import { fmtDate, weekends } from '../../lib/format'
import { uploadMedia } from '../../lib/upload'
import { Avatar, Button, Field, Seg, Spinner, TopBar, useToast } from '../../components/ui'
import { VIBES } from './Explore'
import { CityInput } from '../../components/CityInput'
import { DISLIKES, LIKES, VIBE_QS, tasteLabel } from '../../lib/vibe'

export default function Settings() {
  const { t, lang, setLang } = useT(); const { me, refresh, signOut } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const [theme, setTheme] = useState<ThemePref>(getTheme())
  const [em, setEm] = useState({ name: '', phone: '' })
  const [gender, setGender] = useState('unsaid')
  const [free, setFree] = useState<string[]>([])
  const [blocked, setBlocked] = useState<Profile[]>([])
  useEffect(() => {
    if (!me) return
    setEm({ name: me.private.emergency_name, phone: me.private.emergency_phone }); setGender(me.private.gender); setFree(me.profile.free_weekends ?? [])
    sb.from('sn_blocks').select(`blocked, p:sn_profiles!sn_blocks_blocked_fkey(${PROFILE_COLS})`).eq('blocker', me.profile.id).then(({ data }) => setBlocked(((data ?? []) as unknown as { p: Profile }[]).map((x) => x.p)))
  }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => { if (location.hash === '#weekends') setTimeout(() => document.getElementById('weekends')?.scrollIntoView({ behavior: 'smooth' }), 300) }, [])
  if (!me) return <><TopBar title={t('settings')} /><Spinner /></>
  const p = me.profile
  const upd = async (patch: Record<string, unknown>) => { const { error } = await sb.from('sn_profiles').update(patch).eq('id', p.id); if (error) toast(t('something_wrong')); else { toast(t('saved_ok')); refresh() } }
  const snoozeFor = (days: number | null) => upd({ snoozed_until: days ? new Date(Date.now() + days * 86400000).toISOString() : null })
  const snoozed = p.snoozed_until && new Date(p.snoozed_until) > new Date()
  const savePrivate = async () => { const { error } = await sb.from('sn_private').update({ emergency_name: em.name, emergency_phone: em.phone, gender }).eq('id', p.id); if (error) toast(t('something_wrong')); else { toast(t('saved_ok')); refresh() } }
  const toggleFree = (s: string) => { const n = free.includes(s) ? free.filter((x) => x !== s) : [...free, s]; setFree(n); upd({ free_weekends: n }) }
  const sec = 'card p-5 space-y-4'
  return (
    <div className="mx-auto max-w-xl pb-12">
      <TopBar title={t('settings')} />
      <div className="space-y-4 p-5">
        <Link to="/app/settings/profile" className="card flex items-center gap-3 p-5"><Avatar url={p.avatar_url} name={p.name || p.handle} size={48} /><div className="flex-1"><div className="font-semibold">{p.name}</div><div className="muted text-sm">@{p.handle}</div></div><ChevronRight className="muted size-5" /></Link>
        <div className={sec}><div className="font-semibold">{t('language')}</div><Seg value={lang} onChange={(l) => { setLang(l); upd({ lang: l }) }} options={[{ v: 'en', l: 'English' }, { v: 'hi', l: 'हिन्दी' }]} /></div>
        <div className={sec}><div className="font-semibold">{t('theme')}</div><Seg value={theme} onChange={(v) => { setTheme(v); applyTheme(v) }} options={[{ v: 'light', l: t('light') }, { v: 'dark', l: t('dark') }, { v: 'system', l: t('system') }]} /></div>
        <div className={sec}>
          <div className="font-semibold">{t('privacy')}</div>
          <Seg value={p.visibility} onChange={(v) => (v === 'women_followers' && me.private.gender !== 'woman' ? toast(t('vis_note')) : upd({ visibility: v }))} options={[{ v: 'everyone', l: t('vis_everyone') }, { v: 'women_followers', l: t('vis_women') }]} />
          <p className="muted text-xs">{t('vis_note')}</p>
        </div>
        <div className={sec}>
          <div className="font-semibold">{t('snooze')}</div><p className="muted text-sm">{t('snooze_sub')}</p>
          {snoozed ? <div className="flex items-center justify-between"><span className="text-sm font-medium">{t('snoozed_until', { date: fmtDate(p.snoozed_until!, lang) })}</span><Button size="sm" variant="outline" onClick={() => snoozeFor(null)}>{t('unsnooze')}</Button></div>
            : <div className="flex gap-2">{[[7, 'snooze_1'], [14, 'snooze_2'], [30, 'snooze_4']].map(([d, k]) => <button key={k} className="chip" onClick={() => snoozeFor(d as number)}>{t(k as string)}</button>)}</div>}
        </div>
        <div id="weekends" className={sec}>
          <div className="font-semibold">{t('free_weekends')}</div><p className="muted text-sm">{t('free_weekends_sub')}</p>
          <div className="grid grid-cols-4 gap-2">{weekends(8).map((s) => <button key={s} onClick={() => toggleFree(s)} className={`chip justify-center ${free.includes(s) ? 'chip-on' : ''}`}>{fmtDate(s, lang)}</button>)}</div>
        </div>
        <div className={sec}>
          <div className="font-semibold">{t('emergency_contact')}</div>
          <Field label={t('em_name')}><input className="field" value={em.name} onChange={(e) => setEm({ ...em, name: e.target.value })} /></Field>
          <Field label={t('em_phone')}><input className="field" inputMode="tel" value={em.phone} onChange={(e) => setEm({ ...em, phone: e.target.value })} /></Field>
          <Field label={t('gender_label')} hint={t('gender_note')}><select className="field" value={gender} onChange={(e) => setGender(e.target.value)}><option value="woman">{t('g_woman')}</option><option value="man">{t('g_man')}</option><option value="nonbinary">{t('g_nonbinary')}</option><option value="unsaid">{t('g_unsaid')}</option></select></Field>
          <Button onClick={savePrivate}>{t('save')}</Button>
        </div>
        <div className="card flex items-center gap-3 p-5"><ShieldCheck className="size-6 text-teal-700 dark:text-marigold-400" /><div className="flex-1"><div className="font-semibold">{t('digilocker')}</div><div className="muted text-sm">{t('digilocker_sub')}</div></div><span className="rounded-full bg-marigold-100 px-2.5 py-1 text-xs font-bold text-marigold-600">{t('coming_soon')}</span></div>
        {blocked.length > 0 && <div className={sec}><div className="font-semibold">{t('blocked_people')}</div>{blocked.map((b) => <div key={b.id} className="flex items-center gap-3"><Avatar url={b.avatar_url} name={b.name} size={32} /><span className="flex-1">{b.name}</span><Button size="sm" variant="outline" onClick={async () => { await sb.from('sn_blocks').delete().match({ blocker: p.id, blocked: b.id }); setBlocked(blocked.filter((x) => x.id !== b.id)); toast(t('unblocked_ok')) }}>{t('unblock')}</Button></div>)}</div>}
        <AccountCard />
        <div className="card divide-y hairline">
          <Link to="/terms" className="flex items-center justify-between p-5">{t('legal')}<ChevronRight className="muted size-5" /></Link>
          <button onClick={async () => { await signOut(); nav('/') }} className="w-full p-5 text-left font-semibold text-red-600">{t('logout')}</button>
        </div>
      </div>
    </div>
  )
}

export function EditProfile({ after }: { after?: string }) {
  const { t, lang } = useT(); const { me, refresh } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const opts = t('prompt_options').split('|')
  const [f, setF] = useState(() => ({ name: me?.profile.name ?? '', handle: me?.profile.handle ?? '', bio: me?.profile.bio ?? '', home_city: me?.profile.home_city ?? '', styles: me?.profile.travel_styles ?? [], likes: me?.profile.likes ?? [], dislikes: me?.profile.dislikes ?? [], vibe: (me?.profile.vibe ?? {}) as Record<string, string>, prompts: me?.profile.prompts?.length ? me.profile.prompts : [{ q: opts[0], a: '' }] }))
  const [busy, setBusy] = useState(false); const [av, setAv] = useState(me?.profile.avatar_url ?? null)
  if (!me) return <Spinner />
  const save = async () => {
    if (!/^[a-z0-9_.]{3,24}$/.test(f.handle)) { toast(t('handle_bad')); return }
    setBusy(true)
    const { error } = await sb.from('sn_profiles').update({ name: f.name.trim(), handle: f.handle, bio: f.bio.trim(), home_city: f.home_city.trim(), travel_styles: f.styles, likes: f.likes, dislikes: f.dislikes, vibe: Object.fromEntries(Object.entries(f.vibe).filter(([, v]) => v)), prompts: f.prompts.filter((p) => p.a.trim()).slice(0, 3) }).eq('id', me.profile.id)
    setBusy(false)
    if (error) { toast(error.message.includes('duplicate') ? t('handle_taken') : t('something_wrong')); return }
    await refresh(); toast(t('saved_ok')); nav(after ?? `/app/u/${f.handle}`, { replace: true })
  }
  const photo = async (file?: File) => {
    if (!file) return
    try { const url = await uploadMedia(me.profile.id, file, 'avatar'); await sb.from('sn_profiles').update({ avatar_url: url }).eq('id', me.profile.id); setAv(url); refresh() } catch { toast(t('something_wrong')) }
  }
  return (
    <div className="mx-auto max-w-xl pb-12">
      <TopBar title={t('edit_profile')} right={<Button size="sm" busy={busy} onClick={save}>{t('save')}</Button>} />
      <div className="space-y-4 p-5">
        <label className="mx-auto flex w-fit cursor-pointer flex-col items-center gap-2"><input type="file" accept="image/*" hidden onChange={(e) => photo(e.target.files?.[0])} /><span className="relative"><Avatar url={av} name={f.name || f.handle} size={96} /><span className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full bg-teal-800 text-white"><Camera className="size-4" /></span></span><span className="text-sm font-semibold text-teal-800 dark:text-teal-500">{t('change_photo')}</span></label>
        <Field label={t('name')}><input className="field" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t('handle')} hint={t('handle_bad')}><input className="field" maxLength={24} value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '') })} /></Field>
        <Field label={t('home_city')}><CityInput id="home-city" value={f.home_city} onChange={(v) => setF({ ...f, home_city: v })} placeholder={t('city_hint')} /></Field>
        <Field label={t('bio')}><textarea className="field min-h-20" maxLength={300} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
        <div><span className="label">{t('travel_style')}</span><div className="flex flex-wrap gap-2">{VIBES.map((v) => <button key={v} type="button" className={`chip ${f.styles.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, styles: f.styles.includes(v) ? f.styles.filter((x) => x !== v) : [...f.styles, v] })}>{t('v_' + v)}</button>)}</div></div>
        <div><span className="label">{t('ob_likes')}</span><div className="flex flex-wrap gap-2">{LIKES.map((v) => <button key={v} type="button" aria-pressed={f.likes.includes(v)} className={`chip ${f.likes.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, likes: f.likes.includes(v) ? f.likes.filter((x) => x !== v) : f.likes.length < 6 ? [...f.likes, v] : f.likes })}>{tasteLabel(lang, 'l_' + v)}</button>)}</div></div>
        <div><span className="label">{t('ob_dislikes')}</span><div className="flex flex-wrap gap-2">{DISLIKES.map((v) => <button key={v} type="button" aria-pressed={f.dislikes.includes(v)} className={`chip ${f.dislikes.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, dislikes: f.dislikes.includes(v) ? f.dislikes.filter((x) => x !== v) : f.dislikes.length < 4 ? [...f.dislikes, v] : f.dislikes })}>{tasteLabel(lang, 'd_' + v)}</button>)}</div></div>
        <div className="space-y-2"><span className="label">{t('ob_vibe')}</span>{VIBE_QS.map((q) => <div key={q.k}><div className="muted mb-1 text-sm">{tasteLabel(lang, 'q_' + q.k)}</div><div className="flex flex-wrap gap-2">{q.a.map((a) => <button key={a} type="button" aria-pressed={f.vibe[q.k] === a} className={`chip ${f.vibe[q.k] === a ? 'chip-on' : ''}`} onClick={() => setF({ ...f, vibe: { ...f.vibe, [q.k]: f.vibe[q.k] === a ? '' : a } })}>{tasteLabel(lang, q.k + '_' + a)}</button>)}</div></div>)}</div>
        <div className="space-y-4"><span className="label">{t('prompts')}</span>
          {f.prompts.map((p, i) => <div key={i} className="card space-y-2 p-3">
            <select className="field" value={p.q} onChange={(e) => setF({ ...f, prompts: f.prompts.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })}>{[...new Set([p.q, ...opts])].map((o) => <option key={o}>{o}</option>)}</select>
            <textarea className="field min-h-16" maxLength={160} placeholder={t('prompt_a')} value={p.a} onChange={(e) => setF({ ...f, prompts: f.prompts.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)) })} />
          </div>)}
          {f.prompts.length < 3 && <button className="text-sm font-semibold text-teal-800 dark:text-teal-500" onClick={() => setF({ ...f, prompts: [...f.prompts, { q: opts[f.prompts.length] ?? opts[0], a: '' }] })}>+ {t('add')}</button>}
        </div>
        {after?.startsWith('/host') && <AccountCard after="/host/login" />}
      </div>
    </div>
  )
}
