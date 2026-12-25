import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUp, Check, CheckCheck } from 'lucide-react'
import { Link as RouterLink } from 'react-router-dom'
import { useT, type Lang } from '../../lib/i18n'
import { fmtDate, fmtTime } from '../../lib/format'

/* Shared chat parts for DMs and trip rooms: grouping, day separators, bubbles, composer, typing dots. */

const IST = 'Asia/Kolkata'
export const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: IST })

export function dayLabel(iso: string, lang: Lang, t: (k: string) => string) {
  const k = dayKey(iso)
  const today = dayKey(new Date().toISOString())
  const y = dayKey(new Date(Date.now() - 86400000).toISOString())
  if (k === today) return t('so_today')
  if (k === y) return t('so_yesterday')
  const sameYear = k.slice(0, 4) === today.slice(0, 4)
  return fmtDate(iso, lang, sameYear ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Position of a message within a run of messages from the same sender, five minutes apart at most. */
export type Pos = { first: boolean; last: boolean; newDay: boolean }
export function groupPositions<T>(list: T[], who: (m: T) => string, at: (m: T) => string, solo?: (m: T) => boolean): Pos[] {
  const GAP = 5 * 60 * 1000
  return list.map((m, i) => {
    const prev = list[i - 1], next = list[i + 1]
    const newDay = !prev || dayKey(at(prev)) !== dayKey(at(m))
    const joinPrev = !!prev && !newDay && !solo?.(prev) && !solo?.(m) && who(prev) === who(m) && new Date(at(m)).getTime() - new Date(at(prev)).getTime() < GAP
    const nextNewDay = !next || dayKey(at(next)) !== dayKey(at(m))
    const joinNext = !!next && !nextNewDay && !solo?.(next) && !solo?.(m) && who(next) === who(m) && new Date(at(next)).getTime() - new Date(at(m)).getTime() < GAP
    return { first: !joinPrev, last: !joinNext, newDay }
  })
}

export function DaySep({ iso }: { iso: string }) {
  const { t, lang } = useT()
  return (
    <div className="sticky top-1 z-10 flex justify-center py-2" role="separator">
      <span className="rounded-full bg-sand-100/90 px-3 py-1 text-[11px] font-semibold tracking-wide text-ink-700 shadow-sm backdrop-blur dark:bg-night-800/90 dark:text-sand-100/70">{dayLabel(iso, lang, t)}</span>
    </div>
  )
}

/** Wraps a message so that new ones rise in softly. Messages present at first load do not animate. */
export function MsgIn({ children, fresh, mine, className = '' }: { children: ReactNode; fresh: boolean; mine: boolean; className?: string }) {
  const reduce = useReducedMotion()
  if (!fresh || reduce) return <div className={className}>{children}</div>
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 14, scale: 0.96, x: mine ? 10 : -10 }} animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }} style={{ transformOrigin: mine ? 'bottom right' : 'bottom left' }}>
      {children}
    </motion.div>
  )
}

/** Bubble shape follows its place in the group, the way modern messengers draw them. */
export function bubbleClass(mine: boolean, pos: Pos) {
  const base = 'relative max-w-[78%] px-3.5 py-2 shadow-[0_1px_0_rgba(0,0,0,.04)]'
  const tone = mine ? 'bg-marigold-500 text-ink-900' : 'bg-white text-ink-900 dark:bg-night-800 dark:text-sand-50'
  const r = mine
    ? `rounded-[20px] ${pos.first ? '' : 'rounded-tr-md'} ${pos.last ? 'rounded-br-md' : 'rounded-br-md'}`
    : `rounded-[20px] ${pos.first ? '' : 'rounded-tl-md'} ${pos.last ? 'rounded-bl-md' : 'rounded-bl-md'}`
  return `${base} ${tone} ${r}`
}

export function Stamp({ iso, mine, read, showRead }: { iso: string; mine: boolean; read?: boolean; showRead?: boolean }) {
  const { t, lang } = useT()
  return (
    <span className={`mt-0.5 flex items-center justify-end gap-1 text-[10.5px] ${mine ? 'text-ink-900/60' : 'muted'}`}>
      {fmtTime(iso, lang)}
      {mine && showRead && (read ? <CheckCheck className="size-3.5 text-ink-900" aria-label={t('so_seen')} /> : <Check className="size-3.5" aria-label={t('so_sent')} />)}
    </span>
  )
}

export function TypingDots({ name }: { name?: string }) {
  const { t } = useT(); const reduce = useReducedMotion()
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="flex items-end gap-2 pt-1" aria-live="polite">
      <span className="inline-flex items-center gap-1 rounded-[20px] rounded-bl-md bg-white px-3.5 py-3 dark:bg-night-800">
        {[0, 1, 2].map((i) => <motion.span key={i} className="size-1.5 rounded-full bg-ink-500 dark:bg-sand-100/60"
          animate={reduce ? undefined : { y: [0, -4, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />)}
      </span>
      <span className="muted pb-1 text-[11px]">{name ? t('so_typing_name').replace('{name}', name) : t('so_typing')}</span>
    </motion.div>
  )
}

/**
 * Keeps a full-height chat screen inside the visible area when the phone keyboard opens.
 * Returns the visual viewport height so the screen can size itself to it.
 */
export function useVisualHeight() {
  const [h, setH] = useState<number | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const on = () => { setH(Math.round(vv.height)); if (vv.offsetTop > 0) window.scrollTo(0, 0) }
    on()
    vv.addEventListener('resize', on); vv.addEventListener('scroll', on)
    return () => { vv.removeEventListener('resize', on); vv.removeEventListener('scroll', on) }
  }, [])
  return h
}

/** Scroll helper: sticks to the bottom when new messages arrive, unless the reader scrolled up. */
export function useStickToBottom(dep: unknown, active = true) {
  const box = useRef<HTMLDivElement>(null)
  const near = useRef(true)
  const [unseen, setUnseen] = useState(false)
  const first = useRef(true)
  const lastEl = useRef<HTMLDivElement | null>(null)
  useLayoutEffect(() => {
    const el = box.current; if (!el || !active) return
    if (lastEl.current !== el) { lastEl.current = el; first.current = true; near.current = true }
    if (first.current || near.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: first.current ? 'auto' : 'smooth' })
      setUnseen(false)
    } else setUnseen(true)
    if (el.scrollHeight > el.clientHeight + 8) first.current = false
  }, [dep, active])
  const onScroll = () => {
    const el = box.current; if (!el) return
    near.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120
    if (near.current) setUnseen(false)
  }
  const jump = () => { const el = box.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' }); setUnseen(false) }
  return { box, onScroll, unseen, jump }
}

export function NewBelow({ show, onClick }: { show: boolean; onClick: () => void }) {
  const { t } = useT()
  return (
    <AnimatePresence>{show && (
      <motion.button initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} onClick={onClick}
        className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 rounded-full bg-ink-900 px-4 py-2 text-xs font-bold text-sand-50 shadow-lg dark:bg-sand-50 dark:text-ink-900">
        {t('so_new_below')}
      </motion.button>)}
    </AnimatePresence>
  )
}

/** Message box that grows with the text. Enter sends, Shift and Enter adds a line. */
export function Composer({ value, onChange, onSend, placeholder, left, busy, onTyping, disabled }: {
  value: string; onChange: (v: string) => void; onSend: () => void; placeholder: string; left?: ReactNode; busy?: boolean; onTyping?: () => void; disabled?: boolean
}) {
  const { t } = useT(); const ref = useRef<HTMLTextAreaElement>(null); const reduce = useReducedMotion()
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return
    el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 132) + 'px'
  }, [value])
  const can = !!value.trim() && !busy && !disabled
  const go = () => { if (!can) return; onSend(); try { navigator.vibrate?.(8) } catch { /* ignore */ }; ref.current?.focus() }
  return (
    <div className="flex items-end gap-2">
      {left}
      <div className="flex min-h-11 flex-1 items-end rounded-[22px] border hairline bg-white px-4 py-2 dark:bg-night-900">
        <textarea ref={ref} rows={1} value={value} maxLength={2000} placeholder={placeholder} disabled={disabled} enterKeyHint="send"
          onChange={(e) => { onChange(e.target.value); onTyping?.() }}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); go() } }}
          className="block max-h-[132px] w-full resize-none bg-transparent py-0.5 text-[15px] leading-6 outline-none placeholder:text-ink-500/70 dark:placeholder:text-sand-100/40" />
      </div>
      <motion.button type="button" onClick={go} disabled={!can} aria-label={t('send')}
        animate={reduce ? undefined : { scale: can ? 1 : 0.86, rotate: can ? 0 : -30 }} transition={{ type: 'spring', stiffness: 500, damping: 26 }}
        className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors ${can ? 'bg-marigold-500 text-ink-900' : 'bg-sand-100 text-ink-500 dark:bg-white/10 dark:text-sand-100/40'}`}>
        <ArrowUp className="size-5" strokeWidth={2.6} />
      </motion.button>
    </div>
  )
}

/** Message text with web addresses made tappable. Links to Sanchaari pages open inside the app. */
export function RichText({ text, mine }: { text: string; mine?: boolean }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g)
  return (
    <p className="whitespace-pre-line break-words text-[15px] leading-snug">
      {parts.map((p, i) => {
        if (!/^https?:\/\//.test(p)) return <span key={i}>{p}</span>
        let internal: string | null = null
        try { const u = new URL(p); if (u.origin === location.origin) internal = u.pathname + u.search } catch { /* not a url */ }
        const cls = `underline underline-offset-2 ${mine ? 'decoration-ink-900/40' : 'decoration-current/40'} break-all`
        return internal ? <RouterLink key={i} to={internal} className={cls}>{p}</RouterLink> : <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className={cls}>{p}</a>
      })}
    </p>
  )
}
