import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MailFold } from './MailFold'
import { motion } from 'motion/react'
import { img } from '../lib/format'
import { WordReveal } from './fx'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button, Field, Seg } from './ui'
import { Logo } from './Logo'
import { LangSwitch } from './LangSwitch'
import { CityInput } from './CityInput'

export type Portal = 'traveller' | 'host' | 'admin'
type Mode = 'login' | 'signup' | 'code' | 'reset' | 'finish'
const home: Record<Portal, string> = { traveller: '/app', host: '/host', admin: '/admin' }
// Real, credited Pexels photos (see /credits).
const BG: Record<Portal, string | null> = {
  traveller: 'https://images.pexels.com/photos/30121290/pexels-photo-30121290.jpeg',
  host: 'https://images.pexels.com/photos/28656073/pexels-photo-28656073.jpeg',
  admin: null,
}

function friendly(msg: string, t: (k: string) => string) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return 'That email and password do not match.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'This email already has an account. Please log in instead.'
  if (m.includes('rate limit') || m.includes('security purposes')) return 'Please wait a minute before asking for another email.'
  if (m.includes('expired') || m.includes('invalid') && m.includes('token')) return 'That code did not work. Check it or ask for a new one.'
  if (m.includes('not authorized') || m.includes('email address not')) return 'We could not send email to this address yet. Try password login.'
  if (m.includes('signups not allowed') || m.includes('user not found')) return 'This email isn’t registered. Please create an account.'
  return msg || t('something_wrong')
}

export function AuthScreen({ portal }: { portal: Portal }) {
  const { t } = useT()
  const nav = useNavigate()
  const { refresh, session, me } = useAuth()
  const [qs] = useSearchParams()
  const [mode, setMode] = useState<Mode>(qs.get('signup') === '1' && portal !== 'admin' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [mail, setMail] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [gender, setGender] = useState('unsaid')
  const [adult, setAdult] = useState(false)
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [codeType, setCodeType] = useState<'email' | 'signup'>('email')
  const [loginWith, setLoginWith] = useState<'password' | 'code'>('password')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [wrong, setWrong] = useState<'' | 'host' | 'traveller' | 'admin'>('')
  const [demo, setDemo] = useState(false)
  const target = useRef<string | null>(null)
  const [notReg, setNotReg] = useState(false)

  useEffect(() => {
    if (portal === 'admin') return
    sb.from('sn_settings').select('demo_logins').eq('id', 1).maybeSingle().then(({ data }) => setDemo(!!data?.demo_logins))
  }, [portal])

  // already signed in with the right kind of account: go straight in
  useEffect(() => {
    if (!session || !me) return
    if (check(me.profile.account_type, me.is_admin)) nav(target.current ?? home[portal], { replace: true })
  }, [session, me]) // eslint-disable-line

  function check(type: string, isAdmin: boolean) {
    if (portal === 'admin') return isAdmin
    return type === portal
  }

  async function after() {
    const m = await refresh()
    // signed in, but no Sanchaari account yet (a login left from the older app): finish registering first
    if (!m) { setMode('finish'); return }
    if (!check(m.profile.account_type, m.is_admin)) {
      setWrong(m.profile.account_type === 'host' ? 'host' : m.profile.account_type === 'traveller' ? 'traveller' : 'admin')
      await sb.auth.signOut()
      return
    }
    if (portal === 'host' && !m.host) nav('/host/apply', { replace: true })
    else nav(target.current ?? home[portal], { replace: true })
  }

  async function run(fn: () => Promise<void>) {
    setErr(''); setInfo(''); setWrong(''); setNotReg(false); setBusy(true)
    try { await fn() } catch (e) { setErr(friendly((e as Error).message ?? '', t)) } finally { setBusy(false) }
  }

  async function free() {
    const { data } = await sb.rpc('sn_email_status', { p_email: email.trim() })
    if (data && data !== 'none') { setErr(t('already_registered')); return false }
    return true
  }

  async function registered() {
    const { data } = await sb.rpc('sn_email_status', { p_email: email.trim() })
    if (data === 'none') { setNotReg(true); return false }
    return true
  }

  const finish = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!adult) { setErr(t('need_adult')); return }
    if (portal === 'admin') { await sb.auth.signOut(); setErr(t('something_wrong')); return }
    const { error } = await sb.rpc('sn_ensure_profile', { p_name: name.trim() })
    if (error) throw error
    await sb.rpc('sn_confirm_adult')
    await after()
  }) }

  const onLogin = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!(await registered())) return
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    await after()
  }) }

  const onSignup = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!adult) { setErr(t('need_adult')); return }
    if (password.length < 8) { setErr(t('pw_hint')); return }
    if (!(await free())) return
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: {
      data: { sn_account: portal, name: name.trim(), home_city: city.trim(), gender: portal === 'traveller' ? gender : 'unsaid', adult: 'yes', lang: localStorage.getItem('sn-lang') ?? 'en' },
    } })
    if (error) throw error
    if (data.session) { await after(); return }
    setCodeType('signup'); setCode(''); setCodeSent(true); setMode('code'); setMail(email.trim()); setInfo('')
  }) }

  const sendCode = (e?: FormEvent) => { e?.preventDefault(); run(async () => {
    if (codeType === 'signup' && codeSent) {
      const { error } = await sb.auth.resend({ type: 'signup', email: email.trim() })
      if (error) throw error
      setInfo(t('code_sent', { email: email.trim() })); return
    }
    if (!(await registered())) return
    // a 6-digit code only, never a link: the same code signs in and lets you set a new password
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } })
    if (error) throw error
    setCodeType('email'); setCode(''); setCodeSent(true); setMail(email.trim()); setInfo('')
  }) }

  const verify = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (mode === 'reset' && password.length < 8) { setErr(t('pw_hint')); return }
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: codeType })
    if (error) throw error
    if (mode === 'reset') {
      const { error: e2 } = await sb.auth.updateUser({ password })
      if (e2) throw e2
    }
    await after()
  }) }

  const tryDemo = (role: 'traveller' | 'host') => run(async () => {
    const { data, error } = await sb.functions.invoke('sn-demo-login', { body: { role } })
    if (error || !data?.token_hash) throw new Error(t('something_wrong'))
    // the demo traveller sees the passport onboarding first, in preview mode so the shared account is not changed
    if (role === 'traveller' && !localStorage.getItem('sn-demo-passport')) { localStorage.setItem('sn-demo-passport', '1'); target.current = '/app/passport?preview=1' }
    const { error: e2 } = await sb.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' })
    if (e2) throw e2
    await after()
  })

  const title = t(`auth_title_${portal}`)
  const canSignup = portal !== 'admin'

  return (
    <div className="flex min-h-dvh flex-col bg-night-950 lg:flex-row">
      <div className="relative h-[36dvh] min-h-[260px] shrink-0 overflow-hidden text-white lg:h-auto lg:min-h-dvh lg:flex-1">
        {BG[portal] ? <motion.img initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }} src={img(BG[portal]!, 1400)} alt="" className="absolute inset-0 size-full object-cover" />
          : <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_30%_20%,#0d7680_0%,#04272a_55%,#050a0a_100%)]" />}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-night-950 lg:bg-gradient-to-r lg:from-black/30 lg:via-black/20 lg:to-black/60" />
        <div className="safe-t relative flex items-center justify-between p-4"><Logo light to="/" /><LangSwitch className="border-white/30 text-white" /></div>
        <div className="absolute inset-x-0 bottom-10 px-6 lg:bottom-16 lg:px-12">
          <h1 className="max-w-lg font-display text-[44px] leading-[1] lg:text-[72px]"><WordReveal text={title} /></h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="mt-3 max-w-md text-[15px] text-white/75">{t(`auth_sub_${portal}`)}</motion.p>
        </div>
      </div>
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-[32px] bg-sand-50 dark:bg-night-950 lg:mt-0 lg:max-w-[520px] lg:rounded-none lg:justify-center">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-12 pt-7 lg:flex-none">

        {canSignup && (mode === 'login' || mode === 'signup') && (
          <div className="mt-6"><Seg value={mode} onChange={(v) => { setMode(v); setErr(''); setInfo('') }} options={[{ v: 'login', l: t('tab_login') }, { v: 'signup', l: t('tab_signup') }]} /></div>
        )}

        {wrong && (
          <div className="mt-5 rounded-2xl border border-marigold-500/40 bg-marigold-100 p-4 text-sm text-ink-900">
            <p>{t(`wrong_portal_${wrong === 'admin' ? 'admin' : wrong}`)}</p>
            {wrong === 'host' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline dark:text-marigold-400" to="/host/login">{t('go_host')}</Link>}
            {wrong === 'traveller' && portal !== 'traveller' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline dark:text-marigold-400" to="/app/login">{t('go_app')}</Link>}
          </div>
        )}
        {notReg && (
          <div role="alert" className="mt-5 rounded-2xl border border-white/10 bg-white/[.05] p-4 text-[14px]">
            <p className="font-semibold">{t('not_registered')}</p>
            {portal !== 'admin' && <button type="button" className="mt-2 font-bold text-marigold-500 underline underline-offset-4" onClick={() => { setMode('signup'); setNotReg(false) }}>{t('tab_signup')}</button>}
          </div>
        )}
        {mode === 'finish' && (
          <form onSubmit={finish} className="mt-5 space-y-4">
            <p className="text-[15px]">{t('finish_account')}</p>
            <Field label={t('name')}><input className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 accent-teal-800" checked={adult} onChange={(e) => setAdult(e.target.checked)} />{t('adult_check')}</label>
            <Button variant="accent" className="w-full" busy={busy}>{t('signup_btn')}</Button>
            <button type="button" className="muted text-sm" onClick={async () => { await sb.auth.signOut(); setMode('login') }}>{t('back')}</button>
          </form>
        )}
        {err && <p role="alert" className="mt-5 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{err}</p>}
        {info && <p className="mt-5 rounded-xl bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900 dark:bg-teal-950 dark:text-teal-100">{info}</p>}

        {qs.get('mailfold') && <Replay hold={qs.get('mailfold')!} />}
        {mode === 'login' && (
          <div className="mt-5 space-y-4">
            <Seg value={loginWith} onChange={(v) => { setLoginWith(v); setCodeSent(false); setCode(''); setErr(''); setInfo('') }} options={[{ v: 'password', l: t('with_password') }, { v: 'code', l: t('with_code') }]} />
            {loginWith === 'password' ? (
              <form onSubmit={onLogin} className="space-y-4">
                <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                <Field label={t('password')}><input className="field" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
                <Button className="w-full" busy={busy}>{t('login_btn')}</Button>
              </form>
            ) : !codeSent ? (
              <form onSubmit={sendCode} className="space-y-4">
                <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                <Button className="w-full" busy={busy}>{t('send_code')}</Button>
              </form>
            ) : mail ? <MailFold email={mail} label={t('code_sent_short')} onDone={() => { setMail(null); setInfo(t('code_sent', { email: email.trim() })) }} /> : (
              <form onSubmit={verify} className="space-y-4">
                <Field label={t('enter_code')}><input className="field text-center text-xl tracking-[.4em]" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
                <Button className="w-full" busy={busy}>{t('login_btn')}</Button>
                <div className="flex justify-between text-sm"><button type="button" className="muted" onClick={() => sendCode()}>{t('resend_code')}</button><button type="button" className="muted" onClick={() => { setCodeSent(false); setCode('') }}>{t('change_email')}</button></div>
              </form>
            )}
            <div className="text-right text-sm"><button type="button" className="font-medium text-teal-800 dark:text-teal-500" onClick={() => { setMode('reset'); setCodeSent(false); setCode(''); setPassword(''); setErr(''); setInfo('') }}>{t('forgot')}</button></div>
          </div>
        )}

        {mode === 'signup' && (
          <form onSubmit={onSignup} className="mt-5 space-y-4">
            <Field label={portal === 'host' ? 'Your name or brand' : t('name')}><input className="field" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
            <Field label={t('password')} hint={t('pw_hint')}><input className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Field label={t('home_city')}><CityInput id="auth-city" value={city} onChange={setCity} placeholder={t('city_hint')} /></Field>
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
            {mode === 'code' && codeType === 'signup' && <><h2 className="text-lg font-semibold">{t('confirm_email_title')}</h2><p className="muted mb-4 text-sm">{t('confirm_email_sub', { email: email.trim() })}</p></>}
            {!codeSent ? (
              <form onSubmit={sendCode} className="space-y-4">
                <Field label={t('email')}><input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
                <Button className="w-full" busy={busy}>{t('send_code')}</Button>
              </form>
            ) : mail ? <MailFold email={mail} label={t('code_sent_short')} onDone={() => { setMail(null); setInfo(t('code_sent', { email: email.trim() })) }} /> : (
              <form onSubmit={verify} className="space-y-4">
                <Field label={t('enter_code')}><input className="field text-center text-xl tracking-[.4em]" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
                {mode === 'reset' && <Field label={t('new_password')} hint={t('pw_hint')}><input className="field" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
                <Button className="w-full" busy={busy}>{mode === 'reset' ? t('set_password') : t('verify')}</Button>
                <button type="button" className="muted text-sm" onClick={() => sendCode()}>{t('resend_code')}</button>
              </form>
            )}
            <button type="button" className="mt-4 text-sm font-medium text-teal-800 dark:text-teal-500" onClick={() => { setMode('login'); setCodeSent(false); setCodeType('email'); setErr(''); setInfo('') }}>{t('back_to_login')}</button>
          </div>
        )}

        {demo && portal !== 'admin' && (mode === 'login' || mode === 'signup') && (
          <div className="mt-8 rounded-3xl border border-dashed border-marigold-500/40 bg-marigold-500/[.06] p-4">
            <Button variant="accent" className="w-full" busy={busy} onClick={() => tryDemo(portal === 'host' ? 'host' : 'traveller')}>{portal === 'host' ? t('demo_host') : t('demo_traveller')}</Button>
            <p className="muted mt-2 text-center text-xs">{t('demo_note')}</p>
          </div>
        )}
        {portal === 'traveller' && <Link to="/app" className="mt-6 text-center text-sm font-medium text-teal-800 dark:text-teal-500">{t('land_look')}</Link>}
        {portal === 'traveller' && <Link to="/host/login" className="muted mt-3 text-center text-sm">{t('land_host')}</Link>}
      </div>
      </motion.div>
    </div>
  )
}

/** ?mailfold=1 plays the code envelope on a loop without sending anything, for checking the look. */
function Replay({ hold }: { hold: string }) {
  const [n, setN] = useState(0)
  return <div className="mt-5"><MailFold key={n} hold={hold === '1' ? undefined : hold} email="you@example.com" onDone={() => setTimeout(() => setN((x) => x + 1), 1200)} /></div>
}
