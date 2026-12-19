import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Loader2, X } from 'lucide-react'
import { img, initials } from '../lib/format'
import { useT } from '../lib/i18n'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'ghost' | 'outline' | 'danger'; busy?: boolean; size?: 'sm' | 'md' | 'lg' }
export function Button({ variant = 'primary', busy, size = 'md', className = '', children, disabled, ...p }: BtnProps) {
  const v = {
    primary: 'bg-teal-800 text-white hover:bg-teal-900 dark:bg-teal-500 dark:text-night-950 dark:hover:bg-teal-600',
    accent: 'bg-marigold-500 text-ink-900 hover:bg-marigold-400',
    ghost: 'hover:bg-sand-100 dark:hover:bg-night-800',
    outline: 'border border-sand-200 bg-white hover:bg-sand-100 dark:border-night-700 dark:bg-night-900 dark:hover:bg-night-800',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }[variant]
  const s = { sm: 'h-9 px-3 text-sm', md: 'h-11 px-4 text-[15px]', lg: 'h-12 px-5 text-base' }[size]
  return (
    <button {...p} disabled={disabled || busy} className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[.98] disabled:opacity-50 disabled:active:scale-100 ${v} ${s} ${className}`}>
      {busy && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  )
}

export function Avatar({ url, name, size = 40, ring }: { url?: string | null; name: string; size?: number; ring?: boolean }) {
  const hues = ['bg-teal-700', 'bg-marigold-600', 'bg-teal-900', 'bg-[#8a5a44]', 'bg-[#5b6b3a]', 'bg-[#6d4f7a]']
  const h = hues[(name.charCodeAt(0) || 0) % hues.length]
  const r = ring ? 'ring-2 ring-marigold-500 ring-offset-2 ring-offset-sand-50 dark:ring-offset-night-950' : ''
  return url
    ? <img src={img(url, size * 3)} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${r}`} style={{ width: size, height: size }} />
    : <span className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${h} ${r}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</span>
}

export function SampleTag() {
  const { t } = useT()
  return <span className="rounded-md bg-sand-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-500 dark:bg-night-700 dark:text-sand-200/70">{t('sample')}</span>
}
export function Verified() { return <BadgeCheck className="size-4 text-teal-600" aria-label="verified" /> }

export function Spinner({ className = '' }: { className?: string }) {
  return <div className={`grid place-items-center py-10 ${className}`}><Loader2 className="size-6 animate-spin text-teal-700" /></div>
}
export function Empty({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 px-6 py-12 text-center"><div className="text-teal-700/70">{icon}</div><p className="muted max-w-xs text-[15px]">{text}</p>{action}</div>
}

export function TopBar({ title, back = true, right }: { title?: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="safe-t sticky top-0 z-30 border-b hairline bg-sand-50/90 backdrop-blur dark:bg-night-950/90">
      <div className="flex h-14 items-center gap-2 px-2">
        {back && <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center rounded-full hover:bg-sand-100 dark:hover:bg-night-800" aria-label="Back"><ArrowLeft className="size-5" /></button>}
        <div className="min-w-0 flex-1 truncate px-1 text-[17px] font-semibold">{title}</div>
        {right}
      </div>
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal className="fadeup safe-b max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-sand-50 dark:bg-night-900 sm:max-w-lg sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-sand-50 px-5 pb-2 pt-4 dark:bg-night-900">
          <div className="text-lg font-semibold">{title}</div>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-sand-100 dark:hover:bg-night-800" aria-label="Close"><X className="size-5" /></button>
        </div>
        <div className="px-5 pb-6">{children}</div>
      </div>
    </div>
  )
}

const ToastCtx = createContext<(m: string) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number>(0)
  const show = useCallback((m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(null), 2800) }, [])
  return <ToastCtx.Provider value={show}>{children}{msg && <div role="status" className="fadeup fixed inset-x-0 bottom-24 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-ink-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:bg-sand-100 dark:text-night-950 lg:bottom-8">{msg}</div>}</ToastCtx.Provider>
}
export const useToast = () => useContext(ToastCtx)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="muted mt-1 block text-xs">{hint}</span>}</label>
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl bg-sand-100 p-1 dark:bg-night-800">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${value === o.v ? 'bg-white shadow-sm dark:bg-night-700' : 'text-ink-500 dark:text-sand-200/60'}`}>{o.l}</button>
      ))}
    </div>
  )
}

export function NameLine({ p, small }: { p: { name: string; handle: string; is_sample?: boolean; verified_at?: string | null }; small?: boolean }) {
  return (
    <Link to={`/app/u/${p.handle}`} className="flex min-w-0 items-center gap-1.5">
      <span className={`truncate font-semibold ${small ? 'text-sm' : ''}`}>{p.name || '@' + p.handle}</span>
      {p.verified_at && <Verified />}{p.is_sample && <SampleTag />}
    </Link>
  )
}
