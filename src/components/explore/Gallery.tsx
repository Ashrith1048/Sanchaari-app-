import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion, type MotionValue, type PanInfo } from 'motion/react'
import { ChevronLeft, ChevronRight, X, ArrowUpRight } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { img } from '../../lib/format'

export type Shot = { url: string; type: string; post_id?: string }

/** Swipeable photo strip for the top of a place page. Swipe, use the arrows, or tap to open full screen. */
export function HeroStrip({ shots, index, onIndex, onOpen, y, scale }: { shots: Shot[]; index: number; onIndex: (i: number) => void; onOpen: () => void; y?: MotionValue<number>; scale?: MotionValue<number> }) {
  const reduce = useReducedMotion()
  const n = shots.length
  const go = (d: number) => onIndex((index + d + n) % n)
  const end = (_: unknown, i: PanInfo) => { if (i.offset.x < -50 || i.velocity.x < -400) go(1); else if (i.offset.x > 50 || i.velocity.x > 400) go(-1) }
  const s = shots[index]
  return (
    <motion.div className="absolute inset-0" style={reduce ? undefined : { y, scale }}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div key={s.url + index} className="absolute inset-0 cursor-grab active:cursor-grabbing" drag={n > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25} onDragEnd={end}
          initial={{ opacity: 0, scale: reduce ? 1 : 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] }}
          onTap={onOpen}>
          {s.type === 'video'
            ? <video src={s.url} muted playsInline autoPlay loop className="pointer-events-none size-full object-cover" />
            : <img src={img(s.url, 1400)} alt="" draggable={false} ref={index === 0 ? (el) => { if (el) el.style.viewTransitionName = 'place-hero' } : undefined} className="pointer-events-none size-full select-none object-cover" />}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

export function Dots({ n, i, onPick }: { n: number; i: number; onPick: (k: number) => void }) {
  const { t } = useT()
  if (n < 2) return null
  const shown = Math.min(n, 8)
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: shown }).map((_, k) => {
        const on = k === Math.min(i, shown - 1)
        return <button key={k} type="button" onClick={(e) => { e.stopPropagation(); onPick(k) }} aria-label={t('pl_photo_of', { i: k + 1, n })} aria-current={on}
          className={`h-1.5 rounded-full transition-all duration-300 ${on ? 'w-5 bg-marigold-500' : 'w-1.5 bg-white/50'}`} />
      })}
    </div>
  )
}

/** Full-screen photo viewer. Swipe or use the arrow keys; Escape closes. */
export function Lightbox({ shots, start, onClose }: { shots: Shot[]; start: number; onClose: () => void }) {
  const { t } = useT(); const reduce = useReducedMotion()
  const [i, setI] = useState(start); const [dir, setDir] = useState(0)
  const n = shots.length
  const close = useRef(onClose); close.current = onClose
  const go = (d: number) => { setDir(d); setI((k) => (k + d + n) % n) }
  const goRef = useRef(go); goRef.current = go
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(); if (e.key === 'ArrowRight') goRef.current(1); if (e.key === 'ArrowLeft') goRef.current(-1) }
    addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { removeEventListener('keydown', k); document.body.style.overflow = prev }
  }, [])
  const s = shots[i]
  const end = (_: unknown, p: PanInfo) => { if (p.offset.y > 120) onClose(); else if (p.offset.x < -60 || p.velocity.x < -400) go(1); else if (p.offset.x > 60 || p.velocity.x > 400) go(-1) }
  return createPortal(
    <motion.div className="fixed inset-0 z-[70] flex flex-col bg-black text-white" role="dialog" aria-modal aria-label={t('pl_photo_of', { i: i + 1, n })}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.2 }}>
      <div className="safe-t flex items-center justify-between px-3 pt-3">
        <button autoFocus onClick={onClose} className="grid size-11 place-items-center rounded-full bg-white/10 active:scale-90" aria-label={t('close')}><X className="size-5" /></button>
        <span className="text-[13px] font-bold tabular-nums text-white/70">{i + 1} / {n}</span>
        {s.post_id ? <Link to={`/app/p/${s.post_id}`} onClick={onClose} className="inline-flex h-11 items-center gap-1 rounded-full bg-white/10 px-4 text-[13px] font-bold">{t('pl_open_post')}<ArrowUpRight className="size-4" /></Link> : <span className="w-11" />}
      </div>
      <div className="relative flex-1 overflow-hidden">
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div key={i} custom={dir} className="absolute inset-0 grid place-items-center" drag dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} dragElastic={0.4} onDragEnd={end}
            initial={{ x: reduce ? 0 : dir * 80 + '%', opacity: reduce ? 0 : 1 }} animate={{ x: 0, opacity: 1 }} exit={{ x: reduce ? 0 : dir * -80 + '%', opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
            {s.type === 'video' ? <video src={s.url} controls playsInline className="max-h-full max-w-full" /> : <img src={img(s.url, 1800)} alt="" draggable={false} className="max-h-full max-w-full select-none object-contain" />}
          </motion.div>
        </AnimatePresence>
        {n > 1 && <>
          <button onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" aria-label={t('pl_prev')}><ChevronLeft className="size-6" /></button>
          <button onClick={() => go(1)} className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:grid" aria-label={t('pl_next')}><ChevronRight className="size-6" /></button>
        </>}
      </div>
      {n > 1 && <div className="safe-b no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-4 pt-3">
        {shots.map((x, k) => <button key={x.url + k} onClick={() => { setDir(k > i ? 1 : -1); setI(k) }} aria-label={t('pl_photo_of', { i: k + 1, n })} aria-current={k === i}
          className={`size-14 shrink-0 overflow-hidden rounded-lg transition ${k === i ? 'ring-2 ring-marigold-500' : 'opacity-50'}`}>
          {x.type === 'video' ? <video src={x.url} muted playsInline className="size-full object-cover" /> : <img src={img(x.url, 160)} alt="" loading="lazy" className="size-full object-cover" />}
        </button>)}
      </div>}
    </motion.div>, document.body)
}
