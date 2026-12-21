import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform, animate, useReducedMotion, type PanInfo } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { EASE } from './fx'
import { play } from '../lib/sfx'

/** A read-only book. Drag a page left to turn it, right to go back. The leaf lifts and curls with your finger. */
export function FlipBook({ pages, label, start = 0 }: { pages: ReactNode[]; label?: string; start?: number }) {
  const [i, setI] = useState(start)
  const [dir, setDir] = useState(1)
  const reduce = useReducedMotion()
  const go = (n: number) => { if (n < 0 || n >= pages.length) return; setDir(n > i ? 1 : -1); setI(n); play('page'); try { navigator.vibrate?.(7) } catch { /* ignore */ } }
  return (
    <div className="[perspective:1800px]">
      <div className="relative mx-auto w-full max-w-[380px]">
        {i < pages.length - 1 && <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[22px] bg-[#e6dcc8]" />}
        {i < pages.length - 2 && <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[22px] bg-[#ddd2bc]" />}
        <AnimatePresence mode="popLayout" custom={dir} initial={false}>
          <Leaf key={i} dir={dir} reduce={!!reduce} onNext={i < pages.length - 1 ? () => go(i + 1) : undefined} onBack={i > 0 ? () => go(i - 1) : undefined}>{pages[i]}</Leaf>
        </AnimatePresence>
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 text-white/80">
        <button onClick={() => go(i - 1)} disabled={i === 0} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 disabled:opacity-30" aria-label="Previous page"><ChevronLeft className="size-5" /></button>
        <span className="min-w-20 text-center font-mono text-xs tabular-nums">{label ? label + ' · ' : ''}{i + 1} / {pages.length}</span>
        <button onClick={() => go(i + 1)} disabled={i === pages.length - 1} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 disabled:opacity-30" aria-label="Next page"><ChevronRight className="size-5" /></button>
      </div>
    </div>
  )
}

function Leaf({ children, dir, reduce, onNext, onBack, ref }: { children: ReactNode; dir: number; reduce: boolean; onNext?: () => void; onBack?: () => void; ref?: React.Ref<HTMLDivElement> }) {
  const x = useMotionValue(0)
  const rotateY = useTransform(x, [-220, 0, 220], [-30, 0, 14])
  const curl = useTransform(x, [-220, 0], [0.4, 0])
  const end = (_: unknown, info: PanInfo) => {
    if ((info.offset.x < -70 || info.velocity.x < -600) && onNext) onNext()
    else if ((info.offset.x > 70 || info.velocity.x > 600) && onBack) onBack()
    else animate(x, 0, { type: 'spring', stiffness: 380, damping: 30 })
  }
  return (
    <motion.div ref={ref} custom={dir} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={end}
      style={{ x, rotateY, transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
      variants={{
        enter: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { opacity: 1, scale: 0.985 } : { opacity: 1, rotateY: -100 }),
        center: { opacity: 1, scale: 1, rotateY: 0, x: 0, transition: { duration: 0.55, ease: EASE } },
        exit: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { rotateY: -112, opacity: 0.15, transition: { duration: 0.62, ease: [0.45, 0, 0.2, 1] } } : { scale: 0.985, opacity: 0, transition: { duration: 0.3 } }),
      }}
      initial="enter" animate="center" exit="exit" className="relative z-10 touch-pan-y select-none">
      <div className="relative min-h-[520px] overflow-hidden rounded-[22px] bg-[#f4f1ea] p-6 text-ink-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
        <div className="pointer-events-none absolute inset-0 opacity-[.3] [background:repeating-radial-gradient(circle_at_100%_0%,transparent_0_9px,rgba(0,0,0,.08)_9px_10px)]" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/10 to-transparent" />
        <div className="relative">{children}</div>
        <motion.div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,transparent_55%,rgba(0,0,0,.3))]" style={{ opacity: curl }} />
      </div>
    </motion.div>
  )
}
