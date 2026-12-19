import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button, Field, useToast } from './ui'

// Account management: email shown, password change by emailed code, and permanent deletion.
export function AccountCard({ after = '/' }: { after?: string }) {
  const { t } = useT(); const { session, me, signOut } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const email = session?.user?.email ?? ''
  const demo = !!me?.profile.is_sample
  const [pw, setPw] = useState<'idle' | 'sent'>('idle'); const [code, setCode] = useState(''); const [np, setNp] = useState('')
  const [del, setDel] = useState(false); const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')

  const sendCode = async () => {
    setErr(''); setBusy(true)
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
    setBusy(false)
    if (error) { setErr(error.message.toLowerCase().includes('security purposes') ? 'Please wait a minute before asking for another code.' : t('something_wrong')); return }
    setPw('sent'); toast(t('code_sent', { email }))
  }
  const changePw = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    if (np.length < 8) { setErr(t('pw_hint')); return }
    setBusy(true)
    const v = await sb.auth.verifyOtp({ email, token: code.trim(), type: 'email' })
    if (v.error) { setBusy(false); setErr('That code did not work. Check it or ask for a new one.'); return }
    const u = await sb.auth.updateUser({ password: np })
    setBusy(false)
    if (u.error) { setErr(u.error.message.toLowerCase().includes('different') ? 'Choose a password different from your current one.' : t('something_wrong')); return }
    setPw('idle'); setCode(''); setNp(''); toast(t('pw_changed'))
  }
  const remove = async () => {
    setErr(''); setBusy(true)
    const { error } = await sb.rpc('sn_delete_my_account', { p_confirm: word })
    if (error) {
      setBusy(false)
      const m = error.message
      setErr(m.includes('has_payments') ? t('del_has_payments') : m.includes('has_upcoming_trips') ? t('del_has_trips') : m.includes('admin_account') ? t('del_admin') : m.includes('demo_account') ? t('del_demo') : t('something_wrong'))
      return
    }
    await signOut().catch(() => {})
    toast(t('deleted_ok')); nav(after, { replace: true })
  }

  return (
    <div className="card space-y-4 p-4">
      <div className="font-semibold">{t('account')}</div>
      <div className="flex items-center justify-between text-sm"><span className="muted">{t('acc_email')}</span><span className="font-medium">{email}</span></div>
      {demo && <p className="muted text-sm">{t('acc_demo')}</p>}
      {err && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{err}</p>}
      {!demo && <>
      <div className="space-y-3 border-t border-black/5 pt-3 dark:border-white/10">
        <div className="font-medium">{t('change_pw')}</div>
        <p className="muted text-sm">{t('change_pw_sub')}</p>
        {pw === 'idle' ? <Button variant="outline" busy={busy} onClick={sendCode}>{t('send_code')}</Button> : (
          <form onSubmit={changePw} className="space-y-3">
            <Field label={t('enter_code')}><input className="field text-center text-xl tracking-[.4em]" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} /></Field>
            <Field label={t('new_password')} hint={t('pw_hint')}><input className="field" type="password" autoComplete="new-password" minLength={8} required value={np} onChange={(e) => setNp(e.target.value)} /></Field>
            <div className="flex gap-2"><Button busy={busy}>{t('set_password')}</Button><Button type="button" variant="ghost" onClick={sendCode}>{t('resend_code')}</Button></div>
          </form>
        )}
      </div>
      <div className="space-y-3 border-t border-black/5 pt-3 dark:border-white/10">
        <div className="font-medium text-red-600">{t('delete_acc')}</div>
        <p className="muted text-sm">{t('delete_acc_sub')}</p>
        {!del ? <Button variant="outline" className="border-red-500/40 text-red-600" onClick={() => setDel(true)}>{t('delete_acc')}</Button> : (
          <div className="space-y-3">
            <Field label={t('delete_type')}><input className="field" autoCapitalize="characters" value={word} onChange={(e) => setWord(e.target.value)} /></Field>
            <div className="flex gap-2">
              <Button busy={busy} disabled={word.trim().toUpperCase() !== 'DELETE'} variant="danger" onClick={remove}>{t('delete_btn')}</Button>
              <Button type="button" variant="ghost" onClick={() => { setDel(false); setWord('') }}>{t('cancel')}</Button>
            </div>
          </div>
        )}
      </div>
      </>}
    </div>
  )
}
