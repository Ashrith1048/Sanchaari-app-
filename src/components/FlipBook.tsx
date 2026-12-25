import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useTransform, animate, useReducedMotion, AnimatePresence, type MotionValue } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * A read-only book with a real page curl. Drag from the right to peel the page from the
 * corner and see the next one underneath; drag right to bring the last page back.
 * The fold follows your finger, leans with where you grabbed it, and casts a shadow.
 */
export function FlipBook({ pages, label, start = 0, onPage }: { pages: ReactNode[]; label?: string; start?: number; onPage?: (i: number) => void }) {
  const [i, setI] = useState(start)
  useEffect(() => { onPage?.(i) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  const reduce = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 360, h: 520 })
  // p: 0 = page flat, 1 = page turned away. tilt: where the finger grabbed (-1 top .. 1 bottom)
  const p = useMotionValue(0)
  const tilt = useMotionValue(0.6)
  const [turn, setTurn] = useState<null | 'next' | 'back'>(null)
  const busy = useRef(false)

  useLayoutEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.offsetWidth, h: el.offsetHeight }))
    ro.observe(el); setSize({ w: el.offsetWidth, h: el.offsetHeight })
    return () => ro.disconnect()
  }, [])

  // ?curl=0.4 holds the page mid-turn, for checking the look
  useEffect(() => {
    const v = Number(new URLSearchParams(location.search).get('curl'))
    if (v > 0 && v < 1 && i < pages.length - 1) { busy.current = true; tilt.set(0.7); p.set(v); setTurn('next') }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // a small corner lift on first view so people know the page turns
  useEffect(() => {
    if (new URLSearchParams(location.search).get('curl')) return
    if (reduce || pages.length < 2 || i >= pages.length - 1) return
    const tm = setTimeout(() => {
      if (busy.current) return
      busy.current = true; tilt.set(0.95); setTurn('next')
      animate(p, [0, 0.1, 0], { duration: 1.4, ease: 'easeInOut' }).then(() => { setTurn(null); busy.current = false })
    }, 900)
    return () => clearTimeout(tm)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const buzz = () => { try { navigator.vibrate?.(7) } catch { /* ignore */ } }
  const finish = (dir: 'next' | 'back', commit: boolean) => {
    const target = dir === 'next' ? (commit ? 1 : 0) : (commit ? 0 : 1)
    animate(p, target, { type: 'spring', stiffness: 160, damping: 24, restDelta: 0.002 }).then(() => {
      if (commit) { setI((x) => x + (dir === 'next' ? 1 : -1)); buzz() }
      p.set(0); setTurn(null); busy.current = false
    })
  }
  const go = (n: number) => {
    if (busy.current || n < 0 || n >= pages.length || n === i) return
    if (reduce || Math.abs(n - i) > 1) { setI(n); return }
    busy.current = true
    const dir = n > i ? 'next' : 'back'
    tilt.set(0.75); p.set(dir === 'next' ? 0 : 1); setTurn(dir)
    requestAnimationFrame(() => finish(dir, true))
  }

  // a turn starts only once the finger moves sideways, so taps and scrolling still work
  const drag = useRef<{ x: number; y: number; dir: 'next' | 'back' | null; t: number } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    if (busy.current || reduce) return
    drag.current = { x: e.clientX, y: e.clientY, dir: null, t: performance.now() }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.dir) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 12) drag.current = null; return }
      const dir = dx < 0 ? 'next' : 'back'
      if ((dir === 'next' && i >= pages.length - 1) || (dir === 'back' && i <= 0)) { drag.current = null; return }
      d.dir = dir; busy.current = true
      const r = box.current!.getBoundingClientRect()
      tilt.set(Math.max(-1, Math.min(1, ((d.y - r.top) / r.height - 0.5) * 2)))
      p.set(dir === 'next' ? 0 : 1); setTurn(dir)
      try { (e.currentTarget as Element).setPointerCapture(e.pointerId) } catch { /* ignore */ }
    }
    const span = size.w * 0.95
    p.set(d.dir === 'next' ? Math.min(1, Math.max(0, -dx / span)) : 1 - Math.min(1, Math.max(0, dx / span)))
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null
    if (!d || !d.dir) return
    const vx = (e.clientX - d.x) / Math.max(1, performance.now() - d.t)
    const v = p.get()
    if (d.dir === 'next') finish('next', v > 0.28 || vx < -0.6)
    else finish('back', v < 0.72 || vx > 0.6)
  }

  const top = turn === 'back' ? i - 1 : i
  const under = turn === 'next' ? i + 1 : turn === 'back' ? i : null

  return (
    <div tabIndex={0} aria-label={label} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1) }} className="outline-none">
      <div className="relative mx-auto w-full max-w-[380px]">
        {i < pages.length - 1 && <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[22px] bg-[#e6dcc8]" />}
        {i < pages.length - 2 && <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[22px] bg-[#ddd2bc]" />}
        <div ref={box} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          className="relative z-10 touch-pan-y select-none">
          {reduce ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><Paper>{pages[i]}</Paper></motion.div>
            </AnimatePresence>
          ) : <>
            {under != null && <div className="absolute inset-0"><Paper>{pages[under]}</Paper><Shade p={p} tilt={tilt} w={size.w} h={size.h} /></div>}
            <Sheet p={p} tilt={tilt} w={size.w} h={size.h} on={turn != null}><Paper>{pages[top]}</Paper></Sheet>
            {turn != null && <div className="pointer-events-none absolute -left-4 -top-16 z-20 overflow-hidden" style={{ width: size.w + 16, height: size.h + 160 }}><div className="absolute left-4 top-16"><Flap p={p} tilt={tilt} w={size.w} h={size.h} /></div></div>}
          </>}
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 text-white/80">
        <button onClick={() => go(i - 1)} disabled={i === 0} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 disabled:opacity-30" aria-label="Previous page"><ChevronLeft className="size-5" /></button>
        <span className="min-w-20 text-center font-mono text-xs tabular-nums">{label ? label + ' · ' : ''}{i + 1} / {pages.length}</span>
        <button onClick={() => go(i + 1)} disabled={i === pages.length - 1} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 disabled:opacity-30" aria-label="Next page"><ChevronRight className="size-5" /></button>
      </div>
    </div>
  )
}

function Paper({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-[520px] overflow-hidden rounded-[22px] bg-[#f4f1ea] p-6 text-ink-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
      <div className="pointer-events-none absolute inset-0 opacity-[.3] [background:repeating-radial-gradient(circle_at_100%_0%,transparent_0_9px,rgba(0,0,0,.08)_9px_10px)]" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/10 to-transparent" />
      <div className="relative">{children}</div>
    </div>
  )
}

/** Where the fold crosses the top and bottom edges for progress p. */
function fold(p: number, t: number, w: number) {
  const x = w * (1 - p)
  const lean = t * w * 0.3 * Math.sin(Math.PI * Math.min(1, p * 1.1))
  return { xt: x + lean, xb: x - lean }
}
/** Mirror (px, py) across the line through (x1, y1) and (x2, y2). */
function mirror(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1
  const a = ((px - x1) * dx + (py - y1) * dy) / l
  return [2 * (x1 + a * dx) - px, 2 * (y1 + a * dy) - py]
}
/** CSS transform that puts a tall strip's left edge on the fold line. */
function onFold(xt: number, xb: number, h: number) {
  return `translateX(${(xt + xb) / 2}px) rotate(${(Math.atan2(xt - xb, h) * 180) / Math.PI}deg)`
}

/** The page itself, cut along the fold: everything right of the fold has lifted away. */
function Sheet({ p, tilt, w, h, on, children }: { p: MotionValue<number>; tilt: MotionValue<number>; w: number; h: number; on: boolean; children: ReactNode }) {
  const clip = useTransform([p, tilt], ([pv, tv]: number[]) => {
    if (!on || pv <= 0.0005) return 'none'
    const { xt, xb } = fold(pv, tv, w)
    const k = (xt - xb) / h // extend the fold past the edges so the cut is clean
    return `polygon(-60px -60px, ${xt + k * 60}px -60px, ${xb - k * 60}px ${h + 60}px, -60px ${h + 60}px)`
  })
  return <motion.div className="relative" style={{ clipPath: clip }}>{children}</motion.div>
}

/** The back of the lifted part, mirrored across the fold, with a soft crease highlight. */
function Flap({ p, tilt, w, h }: { p: MotionValue<number>; tilt: MotionValue<number>; w: number; h: number }) {
  const OFF = w // this layer starts w to the left, so the flap can swing past the spine
  const clip = useTransform([p, tilt], ([pv, tv]: number[]) => {
    const { xt, xb } = fold(pv, tv, w)
    const a = mirror(w, 0, xt, 0, xb, h), b = mirror(w, h, xt, 0, xb, h)
    return `polygon(${xt + OFF}px 0px, ${a[0] + OFF}px ${a[1]}px, ${b[0] + OFF}px ${b[1]}px, ${xb + OFF}px ${h}px)`
  })
  const crease = useTransform([p, tilt], ([pv, tv]: number[]) => { const { xt, xb } = fold(pv, tv, w); return onFold(xt + OFF, xb + OFF, h) })
  const opacity = useTransform(p, [0, 0.015, 0.8, 1], [0, 1, 1, 0])
  return (
    <motion.div className="pointer-events-none absolute top-0 z-20" style={{ left: -OFF, width: w * 2, height: h, opacity, filter: 'drop-shadow(-8px 6px 12px rgba(0,0,0,.35))' }}>
      <motion.div className="absolute inset-0 bg-[#ebe3d1]" style={{ clipPath: clip }}>
        <div className="absolute inset-0 opacity-[.22] [background:repeating-radial-gradient(circle_at_0%_0%,transparent_0_9px,rgba(0,0,0,.07)_9px_10px)]" />
        <motion.div className="absolute -top-1/4 left-0 h-[150%] w-24 origin-left" style={{ transform: crease }}>
          <div className="absolute inset-y-0 right-full w-24 bg-gradient-to-l from-white/75 via-white/20 to-black/10" />
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

/** The shadow the lifted page throws onto the page underneath, darkest at the fold. */
function Shade({ p, tilt, w, h }: { p: MotionValue<number>; tilt: MotionValue<number>; w: number; h: number }) {
  const t = useTransform([p, tilt], ([pv, tv]: number[]) => { const { xt, xb } = fold(pv, tv, w); return onFold(xt, xb, h) })
  const op = useTransform(p, [0, 0.04, 0.85, 1], [0, 1, 0.7, 0])
  const dim = useTransform(p, [0, 1], [0.1, 0])
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[22px]">
      <motion.div className="absolute inset-0 bg-black" style={{ opacity: dim }} />
      <motion.div className="absolute -top-1/4 left-0 h-[150%] w-20 origin-left bg-gradient-to-r from-black/30 to-transparent" style={{ transform: t, opacity: op }} />
    </div>
  )
}
