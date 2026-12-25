import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, useMotionValue, useTransform, animate } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { Wordmark } from '../Logo'
import { Button } from '../ui'
import { buzz } from '../../lib/sfx'
import { useT } from '../../lib/i18n'
import { EASE } from '../fx'

/** Counts up to the member number. Silent: the one sound in the app is the city stamp. */
function Count({ to, reduce }: { to: number; reduce: boolean }) {
  const [n, setN] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) { setN(to); return }
    const c = animate(0, to, { duration: Math.min(1.6, 0.6 + to / 2000), ease: [0.2, 0.8, 0.2, 1], delay: 0.55, onUpdate: (v) => setN(Math.round(v)), onComplete: () => buzz([10, 30, 18]) })
    return () => c.stop()
  }, [to, reduce])
  return <span className="tabular-nums">{String(n).padStart(4, '0')}</span>
}

/**
 * The premium finish. Once the page is stamped, the screen dims and the founding member card
 * flips in, foil catching the light as you tilt the phone or move your finger, while the
 * member number counts up. The traveller can enter the app or look back at the stamped page.
 */
export function IssuedReveal({ no, name, handle, city, issuedOn, photo, reduce, onEnter, onClose }: {
  no: number; name: string; handle: string; city: string; issuedOn: string; photo?: string | null; reduce: boolean; onEnter: () => void; onClose: () => void
}) {
  const { t } = useT()
  const tx = useMotionValue(0); const ty = useMotionValue(0)
  const rx = useTransform(ty, [-1, 1], [10, -10]); const ry = useTransform(tx, [-1, 1], [-14, 14])
  const foil = useTransform(tx, [-1, 1], ['10%', '90%'])
  useEffect(() => {
    if (reduce) return
    const o = (e: DeviceOrientationEvent) => { if (e.gamma == null || e.beta == null) return; tx.set(Math.max(-1, Math.min(1, e.gamma / 25))); ty.set(Math.max(-1, Math.min(1, (e.beta - 45) / 25))) }
    window.addEventListener('deviceorientation', o); return () => window.removeEventListener('deviceorientation', o)
  }, [reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  const move = (e: React.PointerEvent) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); tx.set(((e.clientX - r.left) / r.width) * 2 - 1); ty.set(((e.clientY - r.top) / r.height) * 2 - 1) }
  const leave = () => { animate(tx, 0, { duration: 0.6 }); animate(ty, 0, { duration: 0.6 }) }
  const num = String(no).padStart(4, '0')
  const initials = (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')

  return createPortal(
    <motion.div role="dialog" aria-modal="true" aria-label={t('ob_card_title')} className="fixed inset-0 z-[90] overflow-y-auto"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="absolute inset-0 bg-[#0b0a06]/85 backdrop-blur-md" />
      {!reduce && <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-[38%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,196,0,.28),transparent_62%)]"
        initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: [0.3, 1.15, 1], opacity: [0, 1, 0.7] }} transition={{ duration: 1.4, ease: EASE }} />}
      <div className="relative mx-auto flex min-h-full w-full max-w-[400px] flex-col items-center justify-center px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2.5rem,env(safe-area-inset-top))] text-center text-sand-50">
        <motion.div className="eyebrow text-marigold-500" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.4 }}>{t('ob_card_eyebrow')}</motion.div>
        <motion.h2 className="mt-2 font-display text-[30px] leading-[1.05]" initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.45, ease: EASE }}>{t('ob_card_title')}</motion.h2>

        <div className="mt-7 w-full [perspective:1200px]" onPointerMove={move} onPointerLeave={leave}>
          <motion.div className="relative mx-auto aspect-[1.586] w-full max-w-[340px] overflow-hidden rounded-[20px] text-left shadow-[0_40px_80px_-30px_rgba(0,0,0,.95),inset_0_0_0_1px_rgba(255,255,255,.08)]"
            style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
            initial={reduce ? false : { rotateY: -180, scale: 0.7, y: 40, opacity: 0 }} animate={{ rotateY: 0, scale: 1, y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 90, damping: 14, mass: 1, delay: 0.2 }}>
            <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_15%_0%,#2f2a1d_0%,#17150f_55%,#0f0e0a_100%)]" />
            <div className="absolute inset-x-0 top-0 h-[5px] bg-marigold-500" />
            {/* the road across the card */}
            <svg aria-hidden className="absolute inset-x-0 bottom-0 h-1/2 w-full opacity-40" viewBox="0 0 340 110" preserveAspectRatio="none">
              <path d="M-10 108 C 90 70, 170 92, 350 30" stroke="#ffc400" strokeWidth="2" strokeDasharray="10 9" fill="none" />
            </svg>
            {/* holographic foil that follows the tilt */}
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-color-dodge opacity-60"
              style={{ backgroundImage: 'linear-gradient(115deg,transparent 25%,rgba(255,226,126,.5) 40%,rgba(122,167,255,.35) 50%,rgba(79,209,165,.35) 58%,transparent 72%)', backgroundSize: '260% 100%', backgroundPositionX: foil }} />
            {!reduce && <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 w-1/3 bg-[linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent)]"
              initial={{ x: '-120%' }} animate={{ x: '420%' }} transition={{ delay: 1.1, duration: 1.1, ease: EASE }} />}
            <div className="relative flex h-full flex-col justify-between p-4">
              <div className="flex items-start justify-between">
                <Wordmark light className="text-[18px]" />
                <span className="rounded-full border border-marigold-500/50 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-[.2em] text-marigold-400">{t('ob_card_founding')}</span>
              </div>
              <div className="flex items-end gap-3">
                <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-marigold-500 font-display text-[22px] text-ink-900">
                  {photo ? <img src={photo} alt="" className="size-full object-cover" /> : initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-[20px] leading-tight">{name || t('ob_card_traveller')}</div>
                  <div className="truncate text-[12px] font-semibold text-white/60">@{handle} · {city}</div>
                </div>
                <div className="text-right">
                  <div className="text-[8px] font-extrabold uppercase tracking-[.22em] text-white/50">{t('ob_card_no')}</div>
                  <div className="font-display text-[30px] leading-none text-marigold-400">№ <Count to={no} reduce={reduce} /></div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <motion.p className="mt-6 max-w-[300px] text-[14px] leading-relaxed text-white/70" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.5 }}>
          {t('ob_card_line', { n: num, city })}
        </motion.p>
        <motion.div className="mt-7 w-full space-y-2" initial={reduce ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6, duration: 0.5, ease: EASE }}>
          <Button variant="accent" size="lg" onClick={onEnter} className="w-full" autoFocus>{t('ob_enter')}<ArrowRight className="size-5" /></Button>
          <button type="button" onClick={onClose} className="min-h-11 w-full text-[13px] font-semibold text-white/60">{t('ob_card_look')}</button>
        </motion.div>
        <div className="mt-2 text-[10px] font-semibold uppercase tracking-[.2em] text-white/35">{t('ob_card_issued', { d: issuedOn })}</div>
      </div>
    </motion.div>,
    document.body,
  )
}
