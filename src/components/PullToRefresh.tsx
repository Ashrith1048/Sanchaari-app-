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
  const rotate = useTransform(y, [0, LIMIT], [0, 180])
  const opacity = useTransform(y, [0, 24, LIMIT], [0, 0.5, 1])

  useEffect(() => {
    const down = (e: TouchEvent) => { if (scrollY <= 0 && !busy) start.current = e.touches[0].clientY }
    const move = (e: TouchEvent) => {
      if (start.current == null) return
      const d = e.touches[0].clientY - start.current
      if (d <= 0) { y.set(0); return }
      const v = Math.min(LIMIT * 1.4, d * 0.5)
      y.set(v)
      const a = v >= LIMIT
      if (a !== armed) { setArmed(a); if (a) try { navigator.vibrate?.(8) } catch { /* ignore */ } }
    }
    const up = async () => {
      if (start.current == null) return
      start.current = null
      if (y.get() >= LIMIT) {
        setBusy(true); animate(y, 48, { duration: 0.2 })
        try { await onRefresh() } finally { setBusy(false); setArmed(false); animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 }) }
      } else { setArmed(false); animate(y, 0, { type: 'spring', stiffness: 300, damping: 30 }) }
    }
    addEventListener('touchstart', down, { passive: true }); addEventListener('touchmove', move, { passive: true }); addEventListener('touchend', up)
    return () => { removeEventListener('touchstart', down); removeEventListener('touchmove', move); removeEventListener('touchend', up) }
  }, [busy, armed, onRefresh, y])

  return (
    <div className="relative">
      <motion.div style={{ height: y, opacity }} className="flex items-end justify-center overflow-hidden" aria-live="polite">
        <div className="muted mb-2 flex items-center gap-2 text-xs font-semibold">
          {busy ? <><Loader2 className="size-4 animate-spin" />{t('refreshing')}</> : <><motion.span style={{ rotate }}><ArrowDown className="size-4" /></motion.span>{armed ? t('refresh_release') : t('refresh_pull')}</>}
        </div>
      </motion.div>
      {children}
    </div>
  )
}
