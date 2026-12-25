import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'

/** A password box with a show or hide button. The button never submits the form. */
export function PasswordInput({ showLabel, hideLabel, invalid, className = '', ...p }: InputHTMLAttributes<HTMLInputElement> & { showLabel: string; hideLabel: string; invalid?: boolean }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input {...p} type={show ? 'text' : 'password'} aria-invalid={invalid || undefined} className={`field pr-12 ${invalid ? '!border-red-500' : ''} ${className}`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? hideLabel : showLabel} aria-pressed={show}
        className="absolute right-1.5 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-ink-500 hover:bg-sand-100 dark:text-sand-100/60 dark:hover:bg-white/[.06]">
        {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
      </button>
    </div>
  )
}

/** How strong a new password looks: 0 to 4. Kind, not strict: 8 characters is the only hard rule. */
export function pwScore(pw: string) {
  if (pw.length < 8) return pw.length ? 1 : 0
  let s = 2
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
  else if (pw.length >= 12) s++
  return Math.min(4, s)
}

export function PwMeter({ pw, labels }: { pw: string; labels: string[] }) {
  const s = pwScore(pw)
  if (!pw) return null
  const tone = ['bg-red-500', 'bg-red-500', 'bg-marigold-500', 'bg-teal-500', 'bg-emerald-500'][s]
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1">{[1, 2, 3, 4].map((k) => <span key={k} className={`h-1 flex-1 rounded-full transition-colors ${k <= s ? tone : 'bg-sand-200 dark:bg-white/10'}`} />)}</div>
      <p className="muted mt-1 text-xs">{labels[s]}</p>
    </div>
  )
}
