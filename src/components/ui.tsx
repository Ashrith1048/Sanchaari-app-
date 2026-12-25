import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, BadgeCheck, Loader2, X } from 'lucide-react'
import { img, initials } from '../lib/format'
import { useT } from '../lib/i18n'
import { motion, useDragControls, useReducedMotion, useScroll, useTransform } from 'motion/react'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'accent' | 'ghost' | 'outline' | 'danger'; busy?: boolean; size?: 'sm' | 'md' | 'lg' }
export function Button({ variant = 'primary', busy, size = 'md', className = '', children, disabled, ...p }: BtnProps) {
  // Primary and accent are the NeoPOP-style "plunk" buttons that sink into their edge when pressed.
  const v = {
    primary: 'plunk plunk-teal bg-teal-800 text-white hover:bg-teal-700 dark:bg-sand-50 dark:text-night-950 dark:hover:bg-white',
    accent: 'plunk bg-marigold-500 text-ink-900 hover:bg-marigold-400',
    ghost: 'hover:bg-sand-100 active:scale-[.97] dark:hover:bg-white/[.06]',
    outline: 'border border-sand-200 bg-white hover:bg-sand-100 active:scale-[.97] dark:border-white/12 dark:bg-white/[.03] dark:hover:bg-white/[.07]',
    danger: 'plunk bg-red-600 text-white [--edge:#7f1d1d] hover:bg-red-700',
  }[variant]
  const s = { sm: 'h-9 px-3.5 text-sm', md: 'h-12 px-5 text-[15px]', lg: 'h-14 px-6 text-base' }[size]
  return (
    <button {...p} disabled={disabled || busy} className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold tracking-tight transition disabled:opacity-45 ${v} ${s} ${className}`}>
      {busy && <Loader2 className="size-4 animate-spin" />}{children}
    </button>
  )
}

export function Avatar({ url, name, size = 40, ring }: { url?: string | null; name: string; size?: number; ring?: boolean }) {
  const hues = ['bg-[#3a362c]', 'bg-[#0e7a4f]', 'bg-[#1d5fd1]', 'bg-[#b85a12]', 'bg-[#6b5a1e]', 'bg-[#5e5a50]']
  const h = hues[(name.charCodeAt(0) || 0) % hues.length]
  const r = ''
  if (ring) return <span className="story-ring grid shrink-0 place-items-center rounded-full p-[2.5px]" style={{ width: size + 6, height: size + 6 }}><span className="grid place-items-center rounded-full bg-sand-50 p-[2px] dark:bg-night-950"><Avatar url={url} name={name} size={size - 2} /></span></span>
  return url
    ? <img src={img(url, size * 3)} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${r}`} style={{ width: size, height: size }} />
    : <span className={`grid shrink-0 place-items-center rounded-full font-semibold text-white ${h} ${r}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials(name)}</span>
}

/** Sample labels are no longer shown; demo content is switched on or off from admin settings. */
export function SampleTag() { return null }
export function Verified() { return <BadgeCheck className="size-4 text-teal-600 dark:text-teal-400" aria-label="verified" /> }

export function Spinner({ className = '' }: { className?: string }) {
  return <div className={`grid place-items-center py-10 ${className}`}><Loader2 className="size-6 animate-spin text-teal-700 dark:text-teal-400" /></div>
}
export function Empty({ icon, text, action }: { icon?: ReactNode; text: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 px-6 py-12 text-center"><div className="text-teal-700/70 dark:text-marigold-400">{icon}</div><p className="muted max-w-xs text-[15px]">{text}</p>{action}</div>
}

/**
 * The top bar. With a plain text title it works like Samsung One UI: the title starts large in its
 * own space under the bar, and as you scroll it shrinks and fades away while a small title fades
 * into the bar. Titles that are not plain text stay small.
 */
export function TopBar({ title, back = true, right }: { title?: ReactNode; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate()
  const reduce = useReducedMotion()
  const large = typeof title === 'string' && !reduce
  const { scrollY } = useScroll()
  const small = useTransform(scrollY, [36, 76], [0, 1])
  const bigScale = useTransform(scrollY, [0, 80], [1, 0.82])
  const bigFade = useTransform(scrollY, [0, 60], [1, 0])
  const bigY = useTransform(scrollY, [0, 80], [0, -14])
  return (
    <>
      <div className="safe-t sticky top-0 z-30 border-b hairline bg-sand-50/80 backdrop-blur-xl dark:bg-night-950/75">
        <div className="flex h-16 items-center gap-2 px-3">
          {back && <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="grid size-10 place-items-center rounded-full transition hover:bg-sand-100 active:scale-90 dark:hover:bg-white/[.07]" aria-label="Back"><ArrowLeft className="size-5" /></button>}
          <motion.div style={large ? { opacity: small } : undefined} className={`min-w-0 flex-1 truncate text-[18px] font-bold tracking-tight ${back ? 'px-1' : 'px-2'}`}>{title}</motion.div>
          {right}
        </div>
      </div>
      {large && (
        <motion.h1 style={{ scale: bigScale, opacity: bigFade, y: bigY, originX: 0, originY: 1 }} className="px-5 pb-2 pt-6 font-display text-[36px] leading-[1.02]" aria-hidden>
          {title}
        </motion.h1>
      )}
    </>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useDragControls()
  const { t } = useT()
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm sm:items-center" onClick={onClose}>
      <motion.div ref={ref} role="dialog" aria-modal initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.9 }}
        drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} dragListener={false} dragControls={drag}
        onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }} className="safe-b max-h-[88vh] w-full overflow-y-auto rounded-t-[2rem] border-t border-white/10 bg-sand-50 dark:bg-night-900 sm:max-w-lg sm:rounded-[2rem] sm:border" onClick={(e) => e.stopPropagation()}>
        <div className="flex touch-none justify-center pb-1 pt-2.5 sm:hidden" onPointerDown={(e) => drag.start(e)}><div className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/20" /></div>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-sand-50 px-5 pb-2 pt-3 dark:bg-night-900">
          <div className="text-lg font-bold tracking-tight">{title}</div>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-sand-100 dark:hover:bg-night-800" aria-label={t('close')}><X className="size-5" /></button>
        </div>
        <div className="px-5 pb-7">{children}</div>
      </motion.div>
    </motion.div>
  )
}

const ToastCtx = createContext<(m: string) => void>(() => {})
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null)
  const timer = useRef<number>(0)
  const show = useCallback((m: string) => { setMsg(m); clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(null), 2800) }, [])
  return <ToastCtx.Provider value={show}>{children}{msg && <div role="status" className="fadeup fixed inset-x-0 bottom-28 z-[60] mx-auto w-fit max-w-[90vw] rounded-full bg-ink-900 px-5 py-3 text-sm font-semibold text-white shadow-2xl dark:bg-sand-50 dark:text-night-950 lg:bottom-8">{msg}</div>}</ToastCtx.Provider>
}
export const useToast = () => useContext(ToastCtx)

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}{hint && <span className="muted mt-1 block text-xs">{hint}</span>}</label>
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-2xl bg-sand-100 p-1 dark:bg-white/[.06]">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${value === o.v ? 'bg-white shadow-sm dark:bg-sand-50 dark:text-night-950' : 'text-ink-500 dark:text-sand-100/55'}`}>{o.l}</button>
      ))}
    </div>
  )
}

export function NameLine({ p, small }: { p: { name: string; handle: string; is_sample?: boolean; verified_at?: string | null }; small?: boolean }) {
  return (
    <Link to={`/app/u/${p.handle}`} className="flex min-w-0 items-center gap-1.5">
      <span className={`truncate font-bold tracking-tight ${small ? 'text-sm' : ''}`}>{p.name || '@' + p.handle}</span>
      {p.verified_at && <Verified />}{p.is_sample && <SampleTag />}
    </Link>
  )
}

/** A section title with an optional link on the right. Every section on a screen uses the same size and spacing. */
export function SectionHead({ title, sub, action }: { title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 px-5">
      <div className="min-w-0"><h2 className="font-display text-[24px] leading-[1.05] tracking-tight">{title}</h2>{sub && <p className="muted mt-1.5 text-[14px]">{sub}</p>}</div>
      {action}
    </div>
  )
}

/** Grey placeholders with a moving shine, shown while content loads, so the layout never jumps. */
export function Shimmer({ className = '' }: { className?: string }) {
  return <div className={`shimmer rounded-2xl bg-sand-100 dark:bg-white/[.05] ${className}`} />
}
export function CardSkeletonRow() {
  return <div className="mt-5 flex gap-4 overflow-hidden px-5 pb-4">{[0, 1].map((i) => <Shimmer key={i} className="aspect-[4/5] w-[80vw] max-w-[320px] shrink-0 rounded-[28px]" />)}</div>
}
export function PostSkeleton() {
  return <div className="space-y-6">{[0, 1].map((i) => (
    <div key={i} className="card overflow-hidden">
      <div className="flex items-center gap-3 p-4"><Shimmer className="size-10 rounded-full" /><div className="flex-1 space-y-2"><Shimmer className="h-3 w-32" /><Shimmer className="h-2.5 w-20" /></div></div>
      <Shimmer className="aspect-[4/5] rounded-none" />
      <div className="space-y-2 p-4"><Shimmer className="h-3 w-24" /><Shimmer className="h-3 w-3/4" /></div>
    </div>))}</div>
}
