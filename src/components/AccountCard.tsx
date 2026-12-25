import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { CircleAlert, KeyRound, Mail, Trash2 } from 'lucide-react'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button, Field, useToast } from './ui'
import { OtpInput } from './admin/OtpInput'
import { PasswordInput, PwMeter } from './admin/PasswordInput'
import { Row } from './admin/SettingsList'

/**
 * Account management: the email on file, a password change by emailed code, and permanent deletion.
 * part="security" shows the email and password rows, part="danger" shows only deletion, and the default shows both in one card.
 */
export function AccountCard({ after = '/', part = 'all' }: { after?: string; part?: 'all' | 'security' | 'danger' }) {
  const { t } = useT(); const { session, me, signOut } = useAuth(); const toast = useToast(); const nav = useNavigate(); const reduce = useReducedMotion()
  const email = session?.user?.email ?? ''
  const demo = !!me?.profile.is_sample
  const [open, setOpen] = useState<'' | 'pw' | 'del'>('')
  const [pw, setPw] = useState<'idle' | 'sent'>('idle'); const [code, setCode] = useState(''); const [np, setNp] = useState('')
  const [word, setWord] = useState('')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const [wait, setWait] = useState(0)
  useEffect(() => { if (wait <= 0) return; const h = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(h) }, [wait])

  const sendCode = async () => {
    setErr(''); setBusy(true)
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })
    setBusy(false)
    if (error) { setErr(error.message.toLowerCase().includes('security purposes') ? t('au_err_wait') : t('something_wrong')); return }
    setPw('sent'); setWait(60); toast(t('code_sent', { email }))
  }
  const changePw = async (e?: FormEvent) => {
    e?.preventDefault(); setErr('')
    if (code.trim().length < 6) { setErr(t('au_err_code_short')); return }
    if (np.length < 8) { setErr(t('pw_hint')); return }
    setBusy(true)
    const v = await sb.auth.verifyOtp({ email, token: code.trim(), type: 'email' })
    if (v.error) { setBusy(false); setCode(''); setErr(t('au_err_code')); return }
    const u = await sb.auth.updateUser({ password: np })
    setBusy(false)
    if (u.error) { setErr(u.error.message.toLowerCase().includes('different') ? t('st_pw_same') : t('something_wrong')); return }
    setPw('idle'); setCode(''); setNp(''); setOpen(''); toast(t('pw_changed'))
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
  const toggle = (k: 'pw' | 'del') => { setErr(''); setOpen(open === k ? '' : k); if (k === 'del') setWord('') }
  const pane = reduce ? {} : { initial: { height: 0, opacity: 0 }, animate: { height: 'auto', opacity: 1 }, exit: { height: 0, opacity: 0 }, transition: { duration: 0.25 } }
  const errBox = err && <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"><CircleAlert className="mt-0.5 size-4 shrink-0" />{err}</p>

  const security = <>
    <Row icon={<Mail className="size-[18px]" />} label={t('acc_email')} sub={email} />
    {demo ? <div className="muted px-4 py-3.5 text-sm">{t('acc_demo')}</div> : <>
      <Row icon={<KeyRound className="size-[18px]" />} label={t('change_pw')} sub={t('change_pw_sub')} onClick={() => toggle('pw')} />
      <AnimatePresence initial={false}>{open === 'pw' && (
        <motion.div key="pw" {...pane} className="overflow-hidden">
          <div className="space-y-3 px-4 pb-4 pt-1">
            {errBox}
            {pw === 'idle' ? <Button variant="outline" className="w-full" busy={busy} onClick={sendCode}>{t('send_code')}</Button> : (
              <form onSubmit={changePw} className="space-y-3">
                <div><span className="label">{t('enter_code')}</span><OtpInput label={t('enter_code')} value={code} onChange={setCode} error={!!err && code === ''} /></div>
                <Field label={t('new_password')}><PasswordInput showLabel={t('au_show_pw')} hideLabel={t('au_hide_pw')} autoComplete="new-password" value={np} onChange={(e) => setNp(e.target.value)} /><PwMeter pw={np} labels={[t('pw_hint'), t('au_pw_0'), t('au_pw_1'), t('au_pw_2'), t('au_pw_3')]} /></Field>
                <div className="flex flex-wrap gap-2"><Button busy={busy}>{t('set_password')}</Button>
                  <Button type="button" variant="ghost" disabled={wait > 0} onClick={sendCode}>{wait > 0 ? t('au_resend_in', { s: `0:${String(wait).padStart(2, '0')}` }) : t('resend_code')}</Button></div>
              </form>
            )}
          </div>
        </motion.div>)}</AnimatePresence>
    </>}
  </>

  const danger = demo ? null : <>
    <Row danger icon={<Trash2 className="size-[18px]" />} label={t('delete_acc')} sub={t('st_delete_row')} onClick={() => toggle('del')} />
    <AnimatePresence initial={false}>{open === 'del' && (
      <motion.div key="del" {...pane} className="overflow-hidden">
        <div className="space-y-3 px-4 pb-4 pt-1">
          <p className="rounded-xl bg-red-500/[.07] px-3 py-2.5 text-sm text-red-800 dark:text-red-200">{t('delete_acc_sub')}</p>
          {errBox}
          <Field label={t('delete_type')}><input className="field font-mono tracking-widest" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={word} onChange={(e) => setWord(e.target.value)} placeholder="DELETE" /></Field>
          <div className="flex flex-wrap gap-2">
            <Button busy={busy} disabled={word.trim().toUpperCase() !== 'DELETE'} variant="danger" onClick={remove}>{t('delete_btn')}</Button>
            <Button type="button" variant="ghost" onClick={() => { setOpen(''); setWord(''); setErr('') }}>{t('cancel')}</Button>
          </div>
        </div>
      </motion.div>)}</AnimatePresence>
  </>

  if (part === 'security') return security
  if (part === 'danger') return danger
  return (
    <div className="card divide-y hairline overflow-hidden">
      <div className="px-4 pb-1 pt-4 font-semibold">{t('account')}</div>
      {security}{danger}
    </div>
  )
}
