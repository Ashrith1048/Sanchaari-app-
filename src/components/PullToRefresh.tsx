import { useEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'motion/react'
import { ArrowDown, Loader2 } from 'lucide-react'
import { useT } from '../lib/i18n'

/** Fired when the Home tab is tapped while you are already on Home. */
export const REFRESH_EVENT = 'sn:refresh-home'
export function useRefreshSignal(cb: () => void) {
  const ref = useRef(cb); ref.current = cb
  useEffect(() => { const h = () => ref.current(); addEventListener(REFRESH_EVENT, h); return () => removeEventListener(REFRESH_EVENT, h) }, [])
}

const LIMIT = 72
/** Pull down from the top of the page to refresh, like a native feed. */
export function PullToRefresh({ onRefresh, children }: { onRefresh: () => Promise<unknown>; children: ReactNode }) {
  const { t } = useT()
  const y = useMotionValue(0)
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false)
  const start = useRef<number | null>(null)
  const startX = useRef(0)
  const locked = useRef<'x' | 'y' | null>(null)
  const rotate = useTransform(y, [0, LIMIT], [0, 180])
  const opacity = useTransform(y, [0, 24, LIMIT], [0, 0.5, 1])

  useEffect(() => {
    const down = (e: TouchEvent) => {
      // ignore pulls that start inside sheets, the story viewer or anything fixed on top of the page
      const el = e.target as Element | null
      if (el?.closest?.('[data-no-ptr],[role="dialog"]') || document.body.style.overflow === 'hidden') { start.current = null; return }
      if (scrollY <= 0 && !busy) { start.current = e.touches[0].clientY; startX.current = e.touches[0].clientX; locked.current = null }
    }
    const move = (e: TouchEvent) => {
      if (start.current == null) return
      const d = e.touches[0].clientY - start.current
      const dx = e.touches[0].clientX - startX.current
      // a sideways swipe (photo carousel, trip row) is not a pull
      if (locked.current == null && (Math.abs(d) > 8 || Math.abs(dx) > 8)) locked.current = Math.abs(dx) > Math.abs(d) ? 'x' : 'y'
      if (locked.current === 'x' || scrollY > 0) { start.current = null; y.set(0); if (armed) setArmed(false); return }
      if (d <= 0) { y.set(0); return }
      const v = Math.min(LIMIT * 1.4, d * 0.5)
      y.set(v)
      const a = v >= LIMIT
      if (a !== armed) { setArmed(a); if (a) try { navigator.vibrate?.(8) } catch { /* ignore */ } }
    }
    const up = async () => {
      if (start.current == null) { if (!busy && y.get() > 0) animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 }); return }
      start.current = null
      if (y.get() >= LIMIT) {
        setBusy(true); animate(y, 48, { duration: 0.2 })
        try { await onRefresh() } catch { /* the screen shows its own error */ } finally { setBusy(false); setArmed(false); animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 }) }
      } else { setArmed(false); animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 }) }
    }
    addEventListener('touchstart', down, { passive: true }); addEventListener('touchmove', move, { passive: true }); addEventListener('touchend', up); addEventListener('touchcancel', up)
    return () => { removeEventListener('touchstart', down); removeEventListener('touchmove', move); removeEventListener('touchend', up); removeEventListener('touchcancel', up) }
  }, [busy, armed, onRefresh, y])

  return (
    <div className="relative">
      <motion.div style={{ height: y, opacity }} className="flex items-end justify-center overflow-hidden" aria-live="polite">
        <div className="muted mb-2 flex items-center gap-2 text-xs font-semibold">
          {busy ? <><Loader2 className="size-4 animate-spin text-marigold-500" />{t('refreshing')}</> : <><motion.span style={{ rotate }}><ArrowDown className={`size-4 ${armed ? 'text-marigold-500' : ''}`} /></motion.span>{armed ? t('refresh_release') : t('refresh_pull')}</>}
        </div>
      </motion.div>
      {children}
    </div>
  )
}
