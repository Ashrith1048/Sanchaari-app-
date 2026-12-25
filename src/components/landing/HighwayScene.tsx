import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Walker } from './Walker'

/*
  The hero scene: a night highway running to a yellow sun on the horizon, centre-line dashes
  rushing toward you, the stick traveller walking, and a roadside milestone whose city keeps changing.
  Drawn in SVG; the dashes move on one requestAnimationFrame loop that writes straight to the DOM,
  so React never re-renders per frame. Everything stands still when motion is reduced.
*/
const W = 400, H = 150, B = 500, CX = 200
const N = 9, GAP = 1.15, LEN = 0.5
const half = (y: number) => 6 + ((y - H) / (B - H)) * 176
const yAt = (z: number) => H + (B - H) / z

function dash(z0: number) {
  const z1 = z0 + LEN
  if (z0 < 1) return ''
  const ya = yAt(z1), yb = yAt(z0)
  const wa = half(ya) * 0.035, wb = half(yb) * 0.035
  return `${CX - wa},${ya} ${CX + wa},${ya} ${CX + wb},${yb} ${CX - wb},${yb}`
}

export function HighwayScene({ reduce, places }: { reduce: boolean | null; places: string[] }) {
  const refs = useRef<(SVGPolygonElement | null)[]>([])
  const [k, setK] = useState(0)
  useEffect(() => {
    const set = (phase: number) => refs.current.forEach((el, i) => el?.setAttribute('points', dash(1 + i * GAP - phase + GAP)))
    if (reduce) { set(0.4); return }
    let raf = 0, last = performance.now(), phase = 0, live = true
    const io = new IntersectionObserver(([e]) => { live = e.isIntersecting })
    const svg = refs.current[0]?.ownerSVGElement; if (svg) io.observe(svg)
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      if (live && !document.hidden) { phase = (phase + dt * 0.55) % GAP; set(phase) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [reduce])
  useEffect(() => {
    if (reduce || places.length < 2) return
    const i = setInterval(() => setK((x) => x + 1), 2600)
    return () => clearInterval(i)
  }, [reduce, places.length])
  const place = places.length ? places[k % places.length] : ''

  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[520px] select-none">
      <svg viewBox={`0 0 ${W} ${B}`} className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <radialGradient id="hw-sun" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd447" /><stop offset=".55" stopColor="#ffc400" /><stop offset="1" stopColor="#e0a800" /></radialGradient>
          <radialGradient id="hw-glow" cx="50%" cy="100%" r="70%"><stop offset="0" stopColor="#ffc400" stopOpacity=".35" /><stop offset="1" stopColor="#ffc400" stopOpacity="0" /></radialGradient>
          <linearGradient id="hw-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#312e25" /><stop offset="1" stopColor="#1a1812" /></linearGradient>
          <linearGradient id="hw-fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stopColor="#12110c" stopOpacity="0" /><stop offset="1" stopColor="#12110c" /></linearGradient>
          <clipPath id="hw-sky"><rect x="0" y="0" width={W} height={H} /></clipPath>
        </defs>
        <rect x="0" y="0" width={W} height={H + 2} fill="url(#hw-glow)" />
        {[[40, 30], [90, 62], [330, 40], [292, 92], [150, 22], [368, 110], [24, 104], [250, 18]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} fill="#f4f1ea" opacity={0.25 + (i % 3) * 0.15} />
        ))}
        <g clipPath="url(#hw-sky)">
          <motion.circle cx={CX} cy={H + 6} r="64" fill="url(#hw-sun)" initial={reduce ? false : { cy: H + 90 }} animate={{ cy: H + 6 }} transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }} />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={CX - 70} y={H - 14 + i * 5} width="140" height={1.2 + i * 0.6} fill="#12110c" />)}
        </g>
        {/* the Western Ghats in two layers */}
        <path d={`M0 ${H} L0 118 L38 96 L70 112 L104 84 L140 108 L166 98 L188 ${H} Z`} fill="#24221b" />
        <path d={`M212 ${H} L236 102 L262 112 L300 80 L334 104 L366 90 L400 110 L400 ${H} Z`} fill="#24221b" />
        <path d={`M0 ${H} L0 132 L50 120 L96 136 L132 124 L176 ${H} Z`} fill="#1a1812" />
        <path d={`M226 ${H} L268 128 L310 138 L352 122 L400 134 L400 ${H} Z`} fill="#1a1812" />
        <rect x="0" y={H} width={W} height={B - H} fill="#12110c" />
        <polygon points={`${CX - half(H)},${H} ${CX + half(H)},${H} ${CX + half(B)},${B} ${CX - half(B)},${B}`} fill="url(#hw-road)" />
        <line x1={CX - half(H)} y1={H} x2={CX - half(B) + 8} y2={B} stroke="#f4f1ea" strokeOpacity=".5" strokeWidth="2" />
        <line x1={CX + half(H)} y1={H} x2={CX + half(B) - 8} y2={B} stroke="#f4f1ea" strokeOpacity=".5" strokeWidth="2" />
        {Array.from({ length: N }, (_, i) => <polygon key={i} ref={(el) => { refs.current[i] = el }} fill="#ffc400" />)}
        <rect x="0" y="0" width={W} height={B} fill="url(#hw-fade)" />
      </svg>

      {/* the traveller on the road */}
      <div className="absolute left-[30%] top-[60%] -translate-x-1/2">
        <motion.div initial={reduce ? false : { opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}>
          <Walker size={112} reduce={reduce} />
        </motion.div>
      </div>

      {/* the roadside milestone: launch cities and real trip places take turns */}
      {place && <div className="absolute right-[2%] top-[40%]">
        <motion.div initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.1, type: 'spring', stiffness: 300, damping: 18 }}
          className="relative w-[86px] overflow-hidden rounded-t-[43px] rounded-b-lg bg-sand-50 text-center text-ink-900 shadow-[0_30px_50px_-20px_rgba(0,0,0,.9)]">
          <div className="h-9 bg-marigold-500" />
          <div className="grid h-[58px] place-items-center px-2">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div key={place} initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -26, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="line-clamp-2 font-display text-[13px] uppercase leading-[1.05] tracking-wide">{place}</motion.div>
            </AnimatePresence>
          </div>
          <div className="mx-3 mb-2 border-t border-ink-900/15 pt-1 text-[9px] font-extrabold uppercase tracking-[.2em] text-ink-500">Sanchaari</div>
        </motion.div>
      </div>}
    </div>
  )
}
