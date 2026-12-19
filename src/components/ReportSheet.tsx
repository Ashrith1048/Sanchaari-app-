import { useState } from 'react'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Button, Sheet, useToast } from './ui'

const REASONS = ['r_spam', 'r_harass', 'r_fake', 'r_unsafe', 'r_nudity', 'r_hate', 'r_other']
export function ReportSheet({ open, onClose, type, id }: { open: boolean; onClose: () => void; type: 'post' | 'profile' | 'comment' | 'trip' | 'message'; id: string }) {
  const { t } = useT(); const { me } = useAuth(); const toast = useToast()
  const [reason, setReason] = useState(''); const [details, setDetails] = useState(''); const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!me || !reason) return
    setBusy(true)
    const { error } = await sb.from('sn_reports').insert({ reporter: me.profile.id, target_type: type, target_id: id, reason, details })
    setBusy(false)
    if (error) { toast(t('something_wrong')); return }
    toast(t('report_sent')); setReason(''); setDetails(''); onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('report_title')}>
      <p className="label">{t('report_why')}</p>
      <div className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 ${reason === r ? 'border-teal-700 bg-teal-50 dark:bg-night-800' : 'hairline'}`}>
            <input type="radio" name="reason" className="accent-teal-800" checked={reason === r} onChange={() => setReason(r)} />{t(r)}
          </label>
        ))}
      </div>
      <label className="mt-4 block"><span className="label">{t('report_details')}</span><textarea className="field min-h-20" maxLength={600} value={details} onChange={(e) => setDetails(e.target.value)} /></label>
      <Button className="mt-4 w-full" disabled={!reason} busy={busy} onClick={submit}>{t('send')}</Button>
    </Sheet>
  )
}
