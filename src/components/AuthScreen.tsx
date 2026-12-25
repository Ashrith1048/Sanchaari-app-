import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { MailFold } from './MailFold'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, CircleAlert, Mail } from 'lucide-react'
import { OtpInput } from './admin/OtpInput'
import { PasswordInput, PwMeter } from './admin/PasswordInput'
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
const BG: Record<Portal, string | null> = {
  traveller: 'https://images.pexels.com/photos/30121290/pexels-photo-30121290.jpeg',
  host: 'https://images.pexels.com/photos/28656073/pexels-photo-28656073.jpeg',
  admin: null,
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const RESEND_S = 60

function friendly(msg: string, t: (k: string) => string) {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return t('au_err_pw')
  if (m.includes('already registered') || m.includes('already been registered')) return t('au_err_taken')
  if (m.includes('rate limit') || m.includes('security purposes')) return t('au_err_wait')
  if (m.includes('expired') || (m.includes('invalid') && m.includes('token'))) return t('au_err_code')
  if (m.includes('not authorized') || m.includes('email address not')) return t('au_err_send')
  if (m.includes('signups not allowed') || m.includes('user not found')) return t('not_registered')
  if (m.includes('failed to fetch') || m.includes('network')) return t('au_err_net')
  return msg || t('something_wrong')
}
const isCodeErr = (msg: string) => { const m = msg.toLowerCase(); return m.includes('expired') || (m.includes('invalid') && m.includes('token')) }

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
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [codeBad, setCodeBad] = useState(0)
  const [wait, setWait] = useState(0)
  const [caps, setCaps] = useState(false)
  const reduce = useReducedMotion()
  useEffect(() => { if (wait <= 0) return; const h = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(h) }, [wait])
  const emailBad = touched.email && email.trim() !== '' && !EMAIL.test(email.trim())
  const go = (m: Mode) => { setMode(m); setErr(''); setInfo(''); setNotReg(false); setWrong(''); setTouched({}) }
  const capsKey = (e: KeyboardEvent) => setCaps(!!e.getModifierState?.('CapsLock'))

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
    try { await fn() } catch (e) {
      const m = (e as Error).message ?? ''
      setErr(friendly(m, t))
      if (isCodeErr(m)) { setCodeBad((n) => n + 1); setCode('') }
    } finally { setBusy(false) }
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
    if (!name.trim()) { setErr(t('au_err_name')); return }
    if (!adult) { setErr(t('need_adult')); return }
    if (portal === 'admin') { await sb.auth.signOut(); setErr(t('something_wrong')); return }
    const { error } = await sb.rpc('sn_ensure_profile', { p_name: name.trim() })
    if (error) throw error
    await sb.rpc('sn_confirm_adult')
    await after()
  }) }

  const emailOk = () => { if (EMAIL.test(email.trim())) return true; setTouched((x) => ({ ...x, email: true })); setErr(t('au_err_email')); return false }

  const onLogin = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!emailOk()) return
    if (!password) { setErr(t('au_err_pw_empty')); return }
    if (!(await registered())) return
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw error
    await after()
  }) }

  const onSignup = (e: FormEvent) => { e.preventDefault(); run(async () => {
    if (!name.trim()) { setErr(t('au_err_name')); return }
    if (!emailOk()) return
    if (password.length < 8) { setTouched((x) => ({ ...x, pw: true })); setErr(t('pw_hint')); return }
    if (!adult) { setErr(t('need_adult')); return }
    if (!(await free())) return
    const { data, error } = await sb.auth.signUp({ email: email.trim(), password, options: {
      data: { sn_account: portal, name: name.trim(), home_city: city.trim(), gender: portal === 'traveller' ? gender : 'unsaid', adult: 'yes', lang: localStorage.getItem('sn-lang') ?? 'en' },
    } })
    if (error) throw error
    if (data.session) { await after(); return }
    setCodeType('signup'); setCode(''); setCodeSent(true); setMode('code'); setMail(email.trim()); setInfo(''); setWait(RESEND_S)
  }) }

  const sendCode = (e?: FormEvent) => { e?.preventDefault(); run(async () => {
    if (codeType === 'signup' && codeSent) {
      const { error } = await sb.auth.resend({ type: 'signup', email: email.trim() })
      if (error) throw error
      setWait(RESEND_S); setInfo(t('code_sent', { email: email.trim() })); return
    }
    if (!emailOk()) return
    if (!(await registered())) return
    // a 6-digit code only, never a link: the same code signs in and lets you set a new password
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } })
    if (error) throw error
    setCodeType('email'); setCode(''); setCodeSent(true); setMail(email.trim()); setInfo(''); setWait(RESEND_S)
  }) }

  const verify = (e?: FormEvent, token = code) => { e?.preventDefault(); if (busy) return; run(async () => {
    if (token.trim().length < 6) { setErr(t('au_err_code_short')); setCodeBad((n) => n + 1); return }
    if (mode === 'reset' && password.length < 8) { setTouched((x) => ({ ...x, pw: true })); setErr(t('pw_hint')); return }
    const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: codeType })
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

  const emailField = (id: string) => (
    <Field label={t('email')}>
      <div className="relative">
        <Mail className="muted pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2" />
        <input id={id} className={`field pl-11 ${emailBad ? '!border-red-500' : ''}`} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required
          aria-invalid={emailBad || undefined} aria-describedby={emailBad ? `${id}-err` : undefined}
          value={email} onChange={(e) => { setEmail(e.target.value); if (notReg) setNotReg(false) }} onBlur={() => setTouched((x) => ({ ...x, email: true }))} placeholder="you@example.com" />
      </div>
      {emailBad && <span id={`${id}-err`} className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400"><CircleAlert className="size-3.5" />{t('au_err_email')}</span>}
    </Field>
  )
  const pwField = (label: string, auto: 'current-password' | 'new-password', meter: boolean) => (
    <Field label={label}>
      <PasswordInput showLabel={t('au_show_pw')} hideLabel={t('au_hide_pw')} autoComplete={auto} required minLength={auto === 'new-password' ? 8 : undefined}
        invalid={touched.pw && auto === 'new-password' && password.length < 8} value={password}
        onChange={(e) => setPassword(e.target.value)} onKeyUp={capsKey} onBlur={() => setTouched((x) => ({ ...x, pw: true }))} />
      {caps && <span className="mt-1.5 block text-xs font-medium text-marigold-600 dark:text-marigold-400">{t('au_caps')}</span>}
      {meter && <PwMeter pw={password} labels={[t('pw_hint'), t('au_pw_0'), t('au_pw_1'), t('au_pw_2'), t('au_pw_3')]} />}
      {meter && !password && <span className="muted mt-1 block text-xs">{t('pw_hint')}</span>}
    </Field>
  )
  const codeForm = (reset: boolean) => (
    <form onSubmit={verify} className="space-y-4">
      <div>
        <span className="label">{t('enter_code')}</span>
        <OtpInput key={codeBad} label={t('enter_code')} value={code} error={codeBad > 0 && !!err} onChange={(v) => { setCode(v); if (err) setErr('') }} onComplete={reset ? undefined : (v) => verify(undefined, v)} />
        <p className="muted mt-2 text-xs">{t('au_code_to', { email: email.trim() })}</p>
      </div>
      {reset && pwField(t('new_password'), 'new-password', true)}
      <Button className="w-full" busy={busy}>{reset ? t('set_password') : codeType === 'signup' ? t('verify') : t('login_btn')}</Button>
      <div className="flex items-center justify-between text-sm">
        <button type="button" disabled={wait > 0 || busy} className="font-semibold text-teal-800 disabled:text-ink-500 disabled:opacity-70 dark:text-marigold-400 dark:disabled:text-sand-100/40" onClick={() => sendCode()}>
          {wait > 0 ? t('au_resend_in', { s: `0:${String(wait).padStart(2, '0')}` }) : t('resend_code')}
        </button>
        {codeType === 'email' && <button type="button" className="muted" onClick={() => { setCodeSent(false); setCode(''); setErr(''); setInfo('') }}>{t('change_email')}</button>}
      </div>
    </form>
  )
  const slide = reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 }, transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const } }

  return (
    <div className="flex min-h-dvh flex-col bg-night-950 lg:flex-row">
      <div className="relative h-[36dvh] min-h-[260px] shrink-0 overflow-hidden text-white lg:h-auto lg:min-h-dvh lg:flex-1">
        {BG[portal] ? <motion.img initial={reduce ? false : { scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 2.4, ease: [0.16, 1, 0.3, 1] }} src={img(BG[portal]!, 1400)} alt="" className="absolute inset-0 size-full object-cover" />
          : <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_30%_20%,#3a3220_0%,#17150F_55%,#0b0a07_100%)]"><div className="absolute inset-0 opacity-[.06] [background-image:repeating-linear-gradient(90deg,#FFC400_0_2px,transparent_2px_80px)]" /></div>}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-night-950 lg:bg-gradient-to-r lg:from-black/30 lg:via-black/20 lg:to-black/60" />
        <div className="safe-t relative flex items-center justify-between p-4"><Logo light to="/" /><LangSwitch className="border-white/30 text-white" /></div>
        <div className="absolute inset-x-0 bottom-10 px-6 lg:bottom-16 lg:px-12">
          {portal === 'admin' && <span className="eyebrow mb-3 inline-block rounded-full bg-marigold-500 px-2.5 py-1 text-ink-900">{t('au_admin_tag')}</span>}
          <h1 className="max-w-lg font-display text-[44px] leading-[1] lg:text-[72px]"><WordReveal text={title} /></h1>
          <motion.p initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }} className="mt-3 max-w-md text-[15px] text-white/75">{t(`auth_sub_${portal}`)}</motion.p>
        </div>
      </div>
      <motion.div initial={reduce ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
        className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-[32px] bg-sand-50 dark:bg-night-950 lg:mt-0 lg:max-w-[520px] lg:rounded-none lg:justify-center">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-12 pt-7 lg:flex-none">

        {canSignup && (mode === 'login' || mode === 'signup') && (
          <div className="mt-2">
            <p className="font-display text-[26px] leading-tight">{mode === 'login' ? t('au_welcome_back') : t('au_join')}</p>
            <p className="muted mb-4 mt-1 text-sm">{mode === 'login' ? t('au_welcome_sub') : t('au_join_sub')}</p>
            <Seg value={mode} onChange={(v) => go(v)} options={[{ v: 'login', l: t('tab_login') }, { v: 'signup', l: t('tab_signup') }]} />
          </div>
        )}
        {portal === 'admin' && mode === 'login' && <div className="mt-2"><p className="font-display text-[26px] leading-tight">{t('au_admin_title')}</p><p className="muted mt-1 text-sm">{t('au_admin_sub')}</p></div>}

        {wrong && (
          <div role="alert" className="mt-5 rounded-2xl border border-marigold-500/40 bg-marigold-100 p-4 text-sm text-ink-900">
            <p>{t(`wrong_portal_${wrong === 'admin' ? 'admin' : wrong}`)}</p>
            {wrong === 'host' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline" to="/host/login">{t('go_host')}</Link>}
            {wrong === 'traveller' && portal !== 'traveller' && <Link className="mt-2 inline-block font-semibold text-teal-800 underline" to="/app/login">{t('go_app')}</Link>}
          </div>
        )}
        {notReg && (
          <div role="alert" className="mt-5 flex gap-3 rounded-2xl border border-marigold-500/40 bg-marigold-500/[.08] p-4 text-[14px]">
            <CircleAlert className="mt-0.5 size-5 shrink-0 text-marigold-600 dark:text-marigold-400" />
            <div><p className="font-semibold">{t('not_registered')}</p>
              {portal !== 'admin' && <button type="button" className="mt-2 font-bold text-teal-800 underline underline-offset-4 dark:text-marigold-400" onClick={() => { go('signup') }}>{t('au_create_now')}</button>}</div>
          </div>
        )}
        {err && <motion.p key={err + codeBad} initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className="mt-5 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"><CircleAlert className="mt-0.5 size-4 shrink-0" />{err}</motion.p>}
        {info && <p role="status" className="mt-5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200">{info}</p>}

        {qs.get('mailfold') && <Replay hold={qs.get('mailfold')!} />}

        <AnimatePresence mode="wait" initial={false}>
        {mode === 'finish' && (
          <motion.form key="finish" {...slide} onSubmit={finish} className="mt-5 space-y-4">
            <p className="text-[15px]">{t('finish_account')}</p>
            <Field label={t('name')}><input className="field" required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 accent-marigold-500" checked={adult} onChange={(e) => setAdult(e.target.checked)} />{t('adult_check')}</label>
            <Button variant="accent" className="w-full" busy={busy}>{t('signup_btn')}</Button>
            <button type="button" className="muted text-sm" onClick={async () => { await sb.auth.signOut(); go('login') }}>{t('back')}</button>
          </motion.form>
        )}

        {mode === 'login' && (
          <motion.div key="login" {...slide} className="mt-5 space-y-4">
            <Seg value={loginWith} onChange={(v) => { setLoginWith(v); setCodeSent(false); setCode(''); setErr(''); setInfo(''); setNotReg(false) }} options={[{ v: 'password', l: t('with_password') }, { v: 'code', l: t('with_code') }]} />
            {loginWith === 'password' ? (
              <form onSubmit={onLogin} className="space-y-4" noValidate>
                {emailField('login-email')}
                {pwField(t('password'), 'current-password', false)}
                <div className="-mt-1 text-right text-sm"><button type="button" className="font-semibold text-teal-800 dark:text-marigold-400" onClick={() => { go('reset'); setCodeSent(false); setCode(''); setPassword('') }}>{t('forgot')}</button></div>
                <Button className="w-full" busy={busy}>{t('login_btn')}</Button>
              </form>
            ) : !codeSent ? (
              <form onSubmit={sendCode} className="space-y-4" noValidate>
                {emailField('code-email')}
                <p className="muted -mt-1 text-xs">{t('au_code_note')}</p>
                <Button className="w-full" busy={busy}>{t('send_code')}</Button>
              </form>
            ) : mail ? <MailFold email={mail} label={t('code_sent_short')} onDone={() => setMail(null)} /> : codeForm(false)}
          </motion.div>
        )}

        {mode === 'signup' && (
          <motion.form key="signup" {...slide} onSubmit={onSignup} className="mt-5 space-y-4" noValidate>
            <Field label={portal === 'host' ? t('au_name_brand') : t('name')}><input className="field" required maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            {emailField('signup-email')}
            {pwField(t('password'), 'new-password', true)}
            <Field label={t('home_city')}><CityInput id="auth-city" value={city} onChange={setCity} placeholder={t('city_hint')} /></Field>
            {portal === 'traveller' && (
              <Field label={t('gender_label')} hint={t('gender_note')}>
                <select className="field" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="woman">{t('g_woman')}</option><option value="man">{t('g_man')}</option><option value="nonbinary">{t('g_nonbinary')}</option><option value="unsaid">{t('g_unsaid')}</option>
                </select>
              </Field>
            )}
            <label className="flex items-center gap-3 rounded-2xl border hairline bg-white px-4 py-3 text-[15px] dark:bg-white/[.03]"><input type="checkbox" className="size-5 accent-marigold-500" checked={adult} onChange={(e) => setAdult(e.target.checked)} />{t('adult_check')}</label>
            <Button className="w-full" busy={busy}>{t('signup_btn')}</Button>
            <p className="muted text-xs">{t('au_terms_a')} <Link className="underline" to="/terms">{t('au_terms_b')}</Link> {t('au_terms_c')} <Link className="underline" to="/privacy">{t('au_terms_d')}</Link>{t('au_terms_e')}</p>
          </motion.form>
        )}

        {(mode === 'code' || mode === 'reset') && (
          <motion.div key={mode} {...slide} className="mt-6">
            <button type="button" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 dark:text-marigold-400" onClick={() => { go('login'); setCodeSent(false); setCodeType('email') }}><ArrowLeft className="size-4" />{t('back_to_login')}</button>
            {mode === 'reset' && <><h2 className="font-display text-[24px] leading-tight">{t('reset_title')}</h2><p className="muted mb-4 mt-1 text-sm">{t('reset_sub')}</p></>}
            {mode === 'code' && codeType === 'signup' && <><h2 className="font-display text-[24px] leading-tight">{t('confirm_email_title')}</h2><p className="muted mb-4 mt-1 text-sm">{t('confirm_email_sub', { email: email.trim() })}</p></>}
            {!codeSent ? (
              <form onSubmit={sendCode} className="space-y-4" noValidate>
                {emailField('reset-email')}
                <Button className="w-full" busy={busy}>{t('send_code')}</Button>
              </form>
            ) : mail ? <MailFold email={mail} label={t('code_sent_short')} onDone={() => setMail(null)} /> : codeForm(mode === 'reset')}
          </motion.div>
        )}
        </AnimatePresence>

        {demo && portal !== 'admin' && (mode === 'login' || mode === 'signup') && (
          <div className="mt-8 rounded-3xl border border-dashed border-marigold-500/40 bg-marigold-500/[.06] p-4">
            <Button variant="accent" className="w-full" busy={busy} onClick={() => tryDemo(portal === 'host' ? 'host' : 'traveller')}>{portal === 'host' ? t('demo_host') : t('demo_traveller')}</Button>
            <p className="muted mt-2 text-center text-xs">{t('demo_note')}</p>
          </div>
        )}
        {portal === 'traveller' && <Link to="/app" className="mt-6 text-center text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('land_look')}</Link>}
        {portal === 'traveller' && <Link to="/host/login" className="muted mt-3 text-center text-sm">{t('land_host')}</Link>}
        {portal === 'host' && <Link to="/app/login" className="muted mt-6 text-center text-sm">{t('au_traveller_link')}</Link>}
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
