import { useEffect, useState, type ReactNode } from 'react'
import { motion, useDragControls, useReducedMotion } from 'motion/react'
import { X } from 'lucide-react'
import { useT } from '../../lib/i18n'

/**
 * A glass bottom sheet for the map. It opens at a peek height, drags up to show everything,
 * and drags down to close. Only the handle strip starts a drag, so the content still scrolls.
 */
export function MapSheet({ children, onClose, label, accent }: { children: ReactNode; onClose: () => void; label: string; accent?: string }) {
  const { t } = useT()
  const [full, setFull] = useState(false)
  const controls = useDragControls()
  const still = useReducedMotion()
  const [vh, setVh] = useState(() => window.innerHeight)
  useEffect(() => {
    const r = () => setVh(window.innerHeight); window.addEventListener('resize', r)
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', k)
    return () => { window.removeEventListener('resize', r); window.removeEventListener('keydown', k) }
  }, [onClose])
  const max = full ? Math.round(vh * 0.84) : Math.round(Math.min(vh * 0.5, 430))
  return (
    <motion.section role="dialog" aria-label={label}
      initial={{ y: still ? 0 : 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: still ? 0 : 140, opacity: 0 }}
      transition={still ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 34 }}
      drag="y" dragListener={false} dragControls={controls} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.2, bottom: 0.7 }}
      onDragEnd={(_, i) => {
        if (i.offset.y < -50 || i.velocity.y < -500) setFull(true)
        else if (i.offset.y > 90 || i.velocity.y > 600) { if (full) setFull(false); else onClose() }
      }}
      className="absolute inset-x-2 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-30 mx-auto max-w-md overflow-hidden rounded-[30px] border border-white/12 bg-night-950/80 text-white shadow-[0_-12px_60px_rgba(0,0,0,.55)] backdrop-blur-2xl backdrop-saturate-150 lg:inset-x-auto lg:left-4 lg:bottom-4 lg:w-[400px]">
      {/* a thin line of colour along the top edge tells you what kind of card this is */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent ?? 'var(--accent-500)'}, transparent)` }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[.07] to-transparent" />
      <div onPointerDown={(e) => controls.start(e)} onDoubleClick={() => setFull((x) => !x)} className="relative cursor-grab touch-none pb-1 pt-2.5 active:cursor-grabbing">
        <button type="button" onClick={() => setFull((x) => !x)} className="mx-auto block h-5 w-16" aria-label={full ? t('map_sheet_less') : t('map_sheet_more')} aria-expanded={full}>
          <span className="mx-auto block h-1.5 w-11 rounded-full bg-white/25" />
        </button>
      </div>
      <button type="button" onClick={onClose} className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full bg-white/10 transition active:scale-90" aria-label={t('map_close')}><X className="size-4" /></button>
      <motion.div animate={{ maxHeight: max }} initial={false} transition={still ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 34 }} className="overflow-y-auto overscroll-contain px-4 pb-4">
        {children}
      </motion.div>
    </motion.section>
  )
}
