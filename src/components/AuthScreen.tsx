import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button, Field, Seg } from './ui'
import { Logo } from './Logo'
import { LangSwitch } from './LangSwitch'

export type Portal = 'traveller' | 'host' | 'admin'
type Mode = 'login' | 'signup' | 'code' | 'reset'
const home: Record<Portal, string> = { traveller: '/app', host: '/host', admin: '/admin' }

function friendly(msg: string, t: (k: string) => string) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return 'That email and password do not match.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'This email already has an account. Log in instead.'
  if (m.includes('rate limit') || m.includes('security purposes')) return 'Please wait a minute before asking for another email.'
  if (m.includes('expired') || m.includes('invalid') && m.includes('token')) return 'That code did not work. Check it or ask for a new one.'
  if (m.includes('not authorized') || m.includes('email address not')) return 'We could not send email to this address yet. Try password login.'
  if (m.includes('signups not allowed') || m.includes('user not found')) return 'No account with this email yet.'
  return msg || t('something_wrong')
}

export function AuthScreen({ portal }: { portal: Portal }) {
  const { t } = useT()
  const nav = useNavigate()
  const { refresh, session, me } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [gender, setGender] = useState('unsaid')
  const [adult, setAdult] = useState(false)
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [codeType, setCodeType] = useState<'email' | 'signup' | 'recovery'>('email')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [wrong, setWrong] = useState<'' | 'host' | 'traveller' | 'admin'>('')
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    if (portal === 'admin') return
    sb.from('sn_settings').select('demo_logins').eq('id', 1).maybeSingle().then(({ data }) => setDemo(!!data?.demo_logins))
  }, [portal])

  // already signed in with the right kind of account: go straight in
  useEffect(() => {
    if (!session || !me) return
    if (check(me.profile.account_type, me.is_admin)) nav(home[portal], { replace: true })
  }, [session, me]) // eslint-disable-line

  function check(type: string, isAdmin: boolean) {
    if (portal === 'admin') return isAdmin
    return type === portal
  }

  async function after() {
    const m = await refresh()
    if (!m) { setErr(t('something_wrong')); return }
    if (!check(m.profile.account_type, m.is_admin)) {
      setWrong(m.profile.account_type === 'host' ? 'host' : m.profile.account_type === 'traveller' ? 'traveller' : 'admin')
      await sb.auth.signOut()
      return
    }
    if (portal === 'host' && !m.host) nav('/host/apply', { replace: true })
    else nav(home[portal], { replace: true })
  }

  async function run(fn: () => Promise<void>) {
    setErr(''); setInfo(''); setWrong(''); setBusy(true)
    try { await fn() } catch (e) { setErr(friendly((e as Error).message ?? '', t)) } finally { setBusy(false) }
  }

  const onLogin = (e: FormEvent) => { e.preventDefault(); run(async () => {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    await after()
  }) }

  const onSignup = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!adult) { setErr(t('need_adult')); return }
    if (password.length < 8) { setErr(t('pw_hint')); return }
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: {
      emailRedirectTo: location.origin + home[portal],
      data: { sn_account: portal, name: name.trim(), home_city: city.trim(), gender: portal === 'traveller' ? gender : 'unsaid', adult: 'yes', lang: localStorage.getItem('sn-lang') ?? 'en' },
    } })
    if (error) throw error
    if (data.session) { await after(); return }
    setCodeType('signup'); setCodeSent(true); setMode('code'); setInfo(t('check_email'))
  }) }

  const sendCode = (e?: FormEvent) => { e?.preventDefault(); run(async () => {
    if (mode === 'reset') {
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + home[portal] })
      if (error) throw error
      setCodeType('recovery')
    } else {
      const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: location.origin + home[portal] } })
      if (error) throw error
      setCodeType('email')
    }
    setCodeSent(true); setInfo(t('code_sent', { email: email.trim() }))
  }) }

  const verify = (e: FormEvent) => { e.preventDefault(); run(async () => {
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: codeType })
    if (error) throw error
    if (codeType === 'recovery') {
      if (password.length < 8) { setErr(t('pw_hint')); return }
      const { error: e2 } = await sb.auth.updateUser({ password })
      if (e2) throw e2
    }
    await after()
  }) }

  const tryDemo = (role: 'traveller' | 'host') => run(async () => {
    const { data, error } = await sb.functions.invoke('sn-demo-login', { body: { role } })
    if (error || !data?.token_hash) throw new Error(t('something_wrong'))
    const { error: e2 } = await sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' })
    if (e2) throw e2
    await after()
  })

  const title = t(`auth_title_${portal}`)
  const canSignup = portal !== 'admin'

  return (
    <div className="flex min-h-dvh flex-col bg-sand-50 dark:bg-night-950">
      <div className="flex items-center justify-between p-4"><Link to="/"><Logo /></Link><LangSwitch /></div>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-12">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="muted mt-1.5">{t(`auth_sub_${portal}`)}</p>

        {canSignup && (mode === 'login' || mode === 'signup') && (
          <div className="mt-6"><Seg value={mode} onChange={(v) => { setMode(v); setErr(''); setInfo('') }} options={[{ v: 'login', l: t('tab_login') }, { v: 'signup', l: t('tab_signup') }]} /></div>
        )}

        {wrong && (
          <div className="mt-5 rounded-2xl border border-marigold-500/40 bg-marigold-100 p-4 text-sm text-ink-900">
            <p>{t(`wrong_portal_${wrong === 'admin' ? 'admin' : wrong}`)}</p>
            {wrong === 'host' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline" to="/host/login">{t('go_host')}</Link>}
            {wrong === 'traveller' && portal !== 'traveller' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline" to="/app/login">{t('go_app')}</Link>}
          </div>
        )}
        {err && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{err}</p>}
        {info && <p className="mt-5 rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">{info}</p>}

        {mode === 'login' && (
          <form onSubmit={onLogin} className="mt-5 space-y-4">
            <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label={t('password')}><input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Button className="w-full" busy={busy}>{t('login_btn')}</Button>
            <div className="flex justify-between text-sm">
              <button type="button" className="font-medium text-teal-800 dark:text-teal-500" onClick={() => { setMode('code'); setCodeSent(false); setErr('') }}>{t('email_code')}</button>
              <button type="button" className="muted" onClick={() => { setMode('reset'); setCodeSent(false); setErr('') }}>{t('forgot')}</button>
            </div>
          </form>
        )}

        {mode === 'signup' && (
          <form onSubmit={onSignup} className="mt-5 space-y-4">
            <Field label={portal === 'host' ? 'Your name or brand' : t('name')}><input className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label={t('password')} hint={t('pw_hint')}><input className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Field label={t('home_city')}><input className="field" list="sn-cities" value={city} onChange={(e) => setCity(e.target.value)} /></Field>
            <datalist id="sn-cities">{['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai', 'Pune', 'Delhi', 'Kolkata', 'Kochi', 'Ahmedabad', 'Jaipur'].map((c) => <option key={c} value={c} />)}</datalist>
            {portal === 'traveller' && (
              <Field label={t('gender_label')} hint={t('gender_note')}>
                <select className="field" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="woman">{t('g_woman')}</option><option value="man">{t('g_man')}</option><option value="nonbinary">{t('g_nonbinary')}</option><option value="unsaid">{t('g_unsaid')}</option>
                </select>
              </Field>
            )}
            <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 accent-teal-800" checked={adult} onChange={(e) => setAdult(e.target.checked)} />{t('adult_check')}</label>
            <Button className="w-full" busy={busy}>{t('signup_btn')}</Button>
            <p className="muted text-xs">By joining you agree to the <Link className="underline" to="/terms">community rules and terms</Link> and the <Link className="underline" to="/privacy">privacy notice</Link>.</p>
          </form>
        )}

        {(mode === 'code' || mode === 'reset') && (
          <div className="mt-6">
            {mode === 'reset' && <><h2 className="text-lg font-semibold">{t('reset_title')}</h2><p className="muted mb-4 text-sm">{t('reset_sub')}</p></>}
            {!codeSent ? (
              <form onSubmit={sendCode} className="space-y-4">
                <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                <Button className="w-full" busy={busy}>{t('send_code')}</Button>
              </form>
            ) : (
              <form onSubmit={verify} className="space-y-4">
                <Field label={t('enter_code')}><input className="field tracking-[.3em]" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))} /></Field>
                {mode === 'reset' && <Field label={t('new_password')} hint={t('pw_hint')}><input className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
                <Button className="w-full" busy={busy}>{mode === 'reset' ? t('set_password') : t('verify')}</Button>
                <button type="button" className="muted text-sm" onClick={() => sendCode()}>{t('send_code')}</button>
              </form>
            )}
            <button type="button" className="mt-4 text-sm font-medium text-teal-800 dark:text-teal-500" onClick={() => { setMode('login'); setErr(''); setInfo('') }}>{t('use_password')}</button>
          </div>
        )}

        {demo && portal !== 'admin' && (mode === 'login' || mode === 'signup') && (
          <div className="mt-8 rounded-2xl border border-dashed hairline p-4">
            <Button variant="outline" className="w-full" busy={busy} onClick={() => tryDemo(portal === 'host' ? 'host' : 'traveller')}>{portal === 'host' ? t('demo_host') : t('demo_traveller')}</Button>
            <p className="muted mt-2 text-center text-xs">{t('demo_note')}</p>
          </div>
        )}
        {portal === 'traveller' && <Link to="/app" className="mt-6 text-center text-sm font-medium text-teal-800 dark:text-teal-500">{t('land_look')}</Link>}
        {portal === 'traveller' && <Link to="/host/login" className="muted mt-3 text-center text-sm">{t('land_host')}</Link>}
      </div>
    </div>
  )
}
