import { motion, useReducedMotion } from 'motion/react'
import { useCountdown } from '../fx'

const pad = (n: number) => String(n).padStart(2, '0')

/** "2h 04m 09s" ticking every second, or null when there is no hold. */
export function useHoldText(payBy: string | null | undefined) {
  const c = useCountdown(payBy)
  if (!c) return null
  const h = c.d * 24 + c.h
  return { ...c, hours: h, text: h > 0 ? `${h}h ${pad(c.m)}m ${pad(c.s)}s` : `${pad(c.m)}m ${pad(c.s)}s`, low: !c.done && h === 0 && c.m < 15 }
}

/** A ring that empties as the hold runs down. holdHours is the full hold length, used for the ring only. */
export function HoldRing({ payBy, from, size = 112 }: { payBy: string; from?: string | null; size?: number }) {
  const reduce = useReducedMotion()
  const c = useHoldText(payBy)
  if (!c) return null
  const end = new Date(payBy).getTime()
  const start = from ? new Date(from).getTime() : end - 24 * 3600e3
  const frac = Math.max(0, Math.min(1, (end - Date.now()) / Math.max(1, end - start)))
  const r = 46, len = 2 * Math.PI * r
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="timer" aria-live="off">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="6" />
        <motion.circle cx="50" cy="50" r={r} fill="none" stroke={c.low ? '#ef4444' : '#FFC400'} strokeWidth="6" strokeLinecap="round" strokeDasharray={len}
          initial={{ strokeDashoffset: len }} animate={{ strokeDashoffset: len * (1 - frac) }} transition={{ duration: reduce ? 0 : 0.6 }} />
      </svg>
      <div className="text-center leading-none">
        <div className={`font-mono text-[17px] font-bold tabular-nums ${c.low ? 'text-red-500' : ''}`}>{c.hours > 0 ? `${c.hours}:${pad(c.m)}` : `${pad(c.m)}:${pad(c.s)}`}</div>
        <div className="muted mt-1 text-[10px] font-semibold uppercase tracking-wider">{c.hours > 0 ? 'h : m' : 'm : s'}</div>
      </div>
    </div>
  )
}
