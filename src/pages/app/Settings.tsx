import { useEffect, useState } from 'react'
import { AccountCard } from '../../components/AccountCard'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Camera, ChevronRight, Loader2, Eye, FileText, Languages, Lock, LogOut, Moon, ShieldCheck, Siren, SunMoon, UserX } from 'lucide-react'
import { Block, Group, Row } from '../../components/admin/SettingsList'
import { sb, PROFILE_COLS, type Profile } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { applyTheme, getTheme, type ThemePref } from '../../lib/theme'
import { fmtDate, weekends } from '../../lib/format'
import { uploadMedia } from '../../lib/upload'
import { Avatar, Button, Field, Seg, Sheet, Spinner, TopBar, useToast } from '../../components/ui'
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
  const [sheet, setSheet] = useState<'' | 'em' | 'snooze' | 'blocked' | 'out'>('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!me) return
    setEm({ name: me.private.emergency_name, phone: me.private.emergency_phone }); setGender(me.private.gender); setFree(me.profile.free_weekends ?? [])
    sb.from('sn_blocks').select(`blocked, p:sn_profiles!sn_blocks_blocked_fkey(${PROFILE_COLS})`).eq('blocker', me.profile.id).then(({ data }) => setBlocked(((data ?? []) as unknown as { p: Profile }[]).map((x) => x.p).filter(Boolean)))
  }, [me?.profile.id]) // eslint-disable-line
  useEffect(() => { if (location.hash === '#weekends') setTimeout(() => document.getElementById('weekends')?.scrollIntoView({ behavior: 'smooth' }), 300) }, [])
  if (!me) return <><TopBar title={t('settings')} /><Spinner /></>
  const p = me.profile
  const upd = async (patch: Record<string, unknown>) => { const { error } = await sb.from('sn_profiles').update(patch).eq('id', p.id); if (error) toast(t('something_wrong')); else { toast(t('saved_ok')); refresh() } }
  const snoozeFor = async (days: number | null) => { await upd({ snoozed_until: days ? new Date(Date.now() + days * 86400000).toISOString() : null }); setSheet('') }
  const snoozed = p.snoozed_until && new Date(p.snoozed_until) > new Date()
  const phoneDigits = em.phone.replace(/\D/g, '')
  const phoneBad = em.phone.trim() !== '' && (phoneDigits.length < 10 || phoneDigits.length > 13)
  const savePrivate = async () => {
    if (phoneBad) { toast(t('st_phone_bad')); return }
    setBusy(true)
    const { error } = await sb.from('sn_private').update({ emergency_name: em.name, emergency_phone: em.phone, gender }).eq('id', p.id)
    setBusy(false)
    if (error) toast(t('something_wrong')); else { toast(t('saved_ok')); refresh(); setSheet('') }
  }
  const toggleFree = (s: string) => { const n = free.includes(s) ? free.filter((x) => x !== s) : [...free, s]; setFree(n); upd({ free_weekends: n }) }
  const emSub = me.private.emergency_name || me.private.emergency_phone ? [me.private.emergency_name, me.private.emergency_phone].filter(Boolean).join(' · ') : t('st_em_none')
  const ic = 'size-[18px]'
  return (
    <div className="mx-auto max-w-xl pb-16">
      <TopBar title={t('settings')} />
      <div className="space-y-7 p-5">
        <Link to="/app/settings/profile" className="card flex items-center gap-4 p-4 transition hover:-translate-y-0.5">
          <Avatar url={p.avatar_url} name={p.name || p.handle} size={56} />
          <div className="min-w-0 flex-1"><div className="truncate font-display text-[20px] leading-tight">{p.name || p.handle}</div><div className="muted truncate text-sm">@{p.handle}{p.home_city ? ` · ${p.home_city}` : ''}</div><div className="mt-1 text-[13px] font-semibold text-teal-800 dark:text-marigold-400">{t('edit_profile')}</div></div>
          <ChevronRight className="muted size-5" />
        </Link>

        <Group title={t('st_g_prefs')}>
          <Block icon={<Languages className={ic} />} label={t('language')}><Seg value={lang} onChange={(l) => { setLang(l); upd({ lang: l }) }} options={[{ v: 'en', l: 'English' }, { v: 'hi', l: 'हिन्दी' }]} /></Block>
          <Block icon={<SunMoon className={ic} />} label={t('theme')}><Seg value={theme} onChange={(v) => { setTheme(v); applyTheme(v) }} options={[{ v: 'light', l: t('light') }, { v: 'dark', l: t('dark') }, { v: 'system', l: t('system') }]} /></Block>
        </Group>

        <Group title={t('st_g_privacy')} foot={t('st_privacy_foot')}>
          <Block icon={<Eye className={ic} />} label={t('privacy')} sub={t('vis_note')}>
            <Seg value={p.visibility} onChange={(v) => (v === 'women_followers' && me.private.gender !== 'woman' ? toast(t('vis_note')) : upd({ visibility: v }))} options={[{ v: 'everyone', l: t('vis_everyone') }, { v: 'women_followers', l: t('vis_women') }]} />
          </Block>
          <Row icon={<Moon className={ic} />} label={t('snooze')} sub={snoozed ? t('snoozed_until', { date: fmtDate(p.snoozed_until!, lang) }) : t('snooze_sub')} onClick={() => setSheet('snooze')}
            right={snoozed ? <span className="rounded-full bg-marigold-500/15 px-2 py-0.5 text-[11px] font-bold text-marigold-700 dark:text-marigold-300">{t('st_on')}</span> : undefined} />
          <Row icon={<Siren className={ic} />} label={t('emergency_contact')} sub={emSub} onClick={() => setSheet('em')} />
          <Row icon={<UserX className={ic} />} label={t('blocked_people')} sub={blocked.length ? t('st_blocked_n', { n: blocked.length }) : t('st_blocked_none')} onClick={() => setSheet('blocked')} />
          <Row icon={<ShieldCheck className={ic} />} label={t('digilocker')} sub={t('digilocker_sub')} right={<span className="rounded-full bg-marigold-100 px-2.5 py-1 text-[11px] font-bold text-ink-900">{t('coming_soon')}</span>} />
        </Group>

        <Group id="weekends" title={t('st_g_travel')}>
          <Block icon={<CalendarDays className={ic} />} label={t('free_weekends')} sub={t('free_weekends_sub')}>
            <div className="grid grid-cols-4 gap-2">{weekends(8).map((s) => <button key={s} type="button" aria-pressed={free.includes(s)} onClick={() => toggleFree(s)} className={`chip justify-center ${free.includes(s) ? 'chip-on' : ''}`}>{fmtDate(s, lang)}</button>)}</div>
          </Block>
        </Group>

        <Group title={t('st_g_account')}><AccountCard part="security" /></Group>

        <Group title={t('st_g_about')}>
          <Row icon={<FileText className={ic} />} label={t('st_terms')} to="/terms" />
          <Row icon={<Lock className={ic} />} label={t('st_privacy_notice')} to="/privacy" />
          <Row icon={<LogOut className={ic} />} label={t('logout')} onClick={() => setSheet('out')} />
        </Group>

        {!p.is_sample && <Group title={t('st_danger')} tone="danger" foot={t('st_danger_foot')}><AccountCard part="danger" /></Group>}
      </div>

      <Sheet open={sheet === 'em'} onClose={() => setSheet('')} title={t('emergency_contact')}>
        <div className="space-y-4">
          <p className="muted text-sm">{t('st_em_sub')}</p>
          <Field label={t('em_name')}><input className="field" autoComplete="off" maxLength={60} value={em.name} onChange={(e) => setEm({ ...em, name: e.target.value })} /></Field>
          <Field label={t('em_phone')} hint={phoneBad ? t('st_phone_bad') : undefined}><input className={`field ${phoneBad ? '!border-red-500' : ''}`} inputMode="tel" autoComplete="off" maxLength={18} placeholder="+91 98765 43210" value={em.phone} onChange={(e) => setEm({ ...em, phone: e.target.value.replace(/[^\d+\s-]/g, '') })} /></Field>
          <Field label={t('gender_label')} hint={t('gender_note')}><select className="field" value={gender} onChange={(e) => setGender(e.target.value)}><option value="woman">{t('g_woman')}</option><option value="man">{t('g_man')}</option><option value="nonbinary">{t('g_nonbinary')}</option><option value="unsaid">{t('g_unsaid')}</option></select></Field>
          <Button className="w-full" busy={busy} onClick={savePrivate}>{t('save')}</Button>
        </div>
      </Sheet>
      <Sheet open={sheet === 'snooze'} onClose={() => setSheet('')} title={t('snooze')}>
        <p className="muted mb-4 text-sm">{t('snooze_sub')}</p>
        {snoozed && <div className="mb-4 flex items-center justify-between rounded-2xl bg-marigold-500/10 p-3"><span className="text-sm font-medium">{t('snoozed_until', { date: fmtDate(p.snoozed_until!, lang) })}</span><Button size="sm" variant="outline" onClick={() => snoozeFor(null)}>{t('unsnooze')}</Button></div>}
        <div className="grid gap-2">{([[7, 'snooze_1'], [14, 'snooze_2'], [30, 'snooze_4']] as [number, string][]).map(([d, k]) => <Button key={k} variant="outline" className="w-full" onClick={() => snoozeFor(d)}>{t(k)}</Button>)}</div>
      </Sheet>
      <Sheet open={sheet === 'blocked'} onClose={() => setSheet('')} title={t('blocked_people')}>
        {blocked.length === 0 ? <p className="muted py-6 text-center text-sm">{t('st_blocked_none')}</p> : <div className="divide-y hairline">{blocked.map((b) => <div key={b.id} className="flex items-center gap-3 py-3"><Avatar url={b.avatar_url} name={b.name} size={36} /><span className="min-w-0 flex-1 truncate font-medium">{b.name}<span className="muted block text-xs">@{b.handle}</span></span><Button size="sm" variant="outline" onClick={async () => { const { error } = await sb.from('sn_blocks').delete().match({ blocker: p.id, blocked: b.id }); if (error) { toast(t('something_wrong')); return } setBlocked(blocked.filter((x) => x.id !== b.id)); toast(t('unblocked_ok')) }}>{t('unblock')}</Button></div>)}</div>}
      </Sheet>
      <Sheet open={sheet === 'out'} onClose={() => setSheet('')} title={t('logout')}>
        <p className="muted mb-5 text-sm">{t('st_logout_sub')}</p>
        <div className="grid gap-2"><Button variant="danger" className="w-full" onClick={async () => { await signOut(); nav('/') }}>{t('logout')}</Button><Button variant="ghost" className="w-full" onClick={() => setSheet('')}>{t('cancel')}</Button></div>
      </Sheet>
    </div>
  )
}

export function EditProfile({ after }: { after?: string }) {
  const { t, lang } = useT(); const { me, refresh } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const opts = t('prompt_options').split('|')
  const [f, setF] = useState(() => ({ name: me?.profile.name ?? '', handle: me?.profile.handle ?? '', bio: me?.profile.bio ?? '', home_city: me?.profile.home_city ?? '', styles: me?.profile.travel_styles ?? [], likes: me?.profile.likes ?? [], dislikes: me?.profile.dislikes ?? [], vibe: (me?.profile.vibe ?? {}) as Record<string, string>, prompts: me?.profile.prompts?.length ? me.profile.prompts : [{ q: opts[0], a: '' }] }))
  const [busy, setBusy] = useState(false); const [up, setUp] = useState(false); const [av, setAv] = useState(me?.profile.avatar_url ?? null)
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
    setUp(true)
    try { const url = await uploadMedia(me.profile.id, file, 'avatar'); const { error } = await sb.from('sn_profiles').update({ avatar_url: url }).eq('id', me.profile.id); if (error) throw error; setAv(url); refresh(); toast(t('saved_ok')) } catch { toast(t('something_wrong')) } finally { setUp(false) }
  }
  const handleBad = f.handle !== '' && !/^[a-z0-9_.]{3,24}$/.test(f.handle)
  return (
    <div className="mx-auto max-w-xl pb-12">
      <TopBar title={t('edit_profile')} right={<Button size="sm" busy={busy} onClick={save}>{t('save')}</Button>} />
      <div className="space-y-4 p-5">
        <label className="mx-auto flex w-fit cursor-pointer flex-col items-center gap-2"><input type="file" accept="image/*" hidden onChange={(e) => photo(e.target.files?.[0])} /><span className="relative"><Avatar url={av} name={f.name || f.handle} size={96} /><span className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full bg-marigold-500 text-ink-900 ring-4 ring-sand-50 dark:ring-night-950">{up ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}</span></span><span className="text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('change_photo')}</span></label>
        <Field label={t('name')}><input className="field" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t('handle')} hint={t('handle_bad')}><input className={`field ${handleBad ? '!border-red-500' : ''}`} aria-invalid={handleBad || undefined} autoCapitalize="none" spellCheck={false} maxLength={24} value={f.handle} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '') })} /></Field>
        <Field label={t('home_city')}><CityInput id="home-city" value={f.home_city} onChange={(v) => setF({ ...f, home_city: v })} placeholder={t('city_hint')} /></Field>
        <Field label={t('bio')}><textarea className="field min-h-20" maxLength={300} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /><span className="muted mt-1 block text-right text-xs tabular-nums">{f.bio.length}/300</span></Field>
        <div><span className="label">{t('travel_style')}</span><div className="flex flex-wrap gap-2">{VIBES.map((v) => <button key={v} type="button" className={`chip ${f.styles.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, styles: f.styles.includes(v) ? f.styles.filter((x) => x !== v) : [...f.styles, v] })}>{t('v_' + v)}</button>)}</div></div>
        <div><span className="label">{t('ob_likes')}</span><div className="flex flex-wrap gap-2">{LIKES.map((v) => <button key={v} type="button" aria-pressed={f.likes.includes(v)} className={`chip ${f.likes.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, likes: f.likes.includes(v) ? f.likes.filter((x) => x !== v) : f.likes.length < 6 ? [...f.likes, v] : f.likes })}>{tasteLabel(lang, 'l_' + v)}</button>)}</div></div>
        <div><span className="label">{t('ob_dislikes')}</span><div className="flex flex-wrap gap-2">{DISLIKES.map((v) => <button key={v} type="button" aria-pressed={f.dislikes.includes(v)} className={`chip ${f.dislikes.includes(v) ? 'chip-on' : ''}`} onClick={() => setF({ ...f, dislikes: f.dislikes.includes(v) ? f.dislikes.filter((x) => x !== v) : f.dislikes.length < 4 ? [...f.dislikes, v] : f.dislikes })}>{tasteLabel(lang, 'd_' + v)}</button>)}</div></div>
        <div className="space-y-2"><span className="label">{t('ob_vibe')}</span>{VIBE_QS.map((q) => <div key={q.k}><div className="muted mb-1 text-sm">{tasteLabel(lang, 'q_' + q.k)}</div><div className="flex flex-wrap gap-2">{q.a.map((a) => <button key={a} type="button" aria-pressed={f.vibe[q.k] === a} className={`chip ${f.vibe[q.k] === a ? 'chip-on' : ''}`} onClick={() => setF({ ...f, vibe: { ...f.vibe, [q.k]: f.vibe[q.k] === a ? '' : a } })}>{tasteLabel(lang, q.k + '_' + a)}</button>)}</div></div>)}</div>
        <div className="space-y-4"><span className="label">{t('prompts')}</span>
          {f.prompts.map((p, i) => <div key={i} className="card space-y-2 p-3">
            <select className="field" value={p.q} onChange={(e) => setF({ ...f, prompts: f.prompts.map((x, k) => (k === i ? { ...x, q: e.target.value } : x)) })}>{[...new Set([p.q, ...opts])].map((o) => <option key={o}>{o}</option>)}</select>
            <textarea className="field min-h-16" maxLength={160} placeholder={t('prompt_a')} value={p.a} onChange={(e) => setF({ ...f, prompts: f.prompts.map((x, k) => (k === i ? { ...x, a: e.target.value } : x)) })} />
          </div>)}
          {f.prompts.length < 3 && <button type="button" className="text-sm font-semibold text-teal-800 dark:text-marigold-400" onClick={() => setF({ ...f, prompts: [...f.prompts, { q: opts[f.prompts.length] ?? opts[0], a: '' }] })}>+ {t('add')}</button>}
        </div>
        {after?.startsWith('/host') && <AccountCard after="/host/login" />}
      </div>
    </div>
  )
}
