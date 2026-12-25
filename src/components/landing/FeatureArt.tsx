import { motion } from 'motion/react'

/* Small drawn illustrations for the four feature panels. SVG and CSS only, no photos. */

const pulse = (reduce: boolean | null, d = 0) => reduce ? {} : { animate: { scale: [1, 2.4], opacity: [0.6, 0] }, transition: { duration: 2.2, repeat: Infinity, delay: d, ease: 'easeOut' as const } }

/** A dotted map of India with live points and an alert pin. */
export function MapArt({ reduce }: { reduce: boolean | null }) {
  const dots: [number, number][] = []
  // a rough outline of India in a 24 x 26 grid, row by row: [start, end] columns
  const rows: [number, number][] = [[9, 12], [8, 13], [8, 14], [7, 14], [5, 16], [3, 18], [2, 21], [1, 22], [2, 21], [3, 19], [4, 18], [5, 17], [6, 16], [7, 15], [7, 14], [8, 14], [8, 13], [9, 13], [9, 12], [10, 12], [10, 11]]
  rows.forEach(([a, b], r) => { for (let c = a; c <= b; c++) dots.push([c, r]) })
  const hot: [number, number, number][] = [[10, 16, 0], [8, 12, 0.6], [12, 11, 1.2], [6, 9, 1.8], [14, 6, 0.9]]
  return (
    <svg viewBox="-1 -1 25 23" className="h-full w-full" aria-hidden>
      {dots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r=".22" fill="#f4f1ea" opacity=".22" />)}
      {hot.map(([x, y, d]) => (
        <g key={`${x}-${y}`}>
          <motion.circle cx={x} cy={y} r=".55" fill="#ffc400" style={{ originX: '50%', originY: '50%', transformBox: 'fill-box' }} {...pulse(reduce, d)} />
          <circle cx={x} cy={y} r=".42" fill="#ffc400" />
        </g>
      ))}
      <g transform="translate(17 13)"><path d="M0 -2.2 L1.9 1.1 H-1.9 Z" fill="#e5484d" /><rect x="-.12" y="-1.1" width=".24" height="1" fill="#17150f" /><circle cy=".55" r=".14" fill="#17150f" /></g>
    </svg>
  )
}

/** A train of coaches; two seats in the same coach light up. */
export function TrainArt({ reduce }: { reduce: boolean | null }) {
  return (
    <div className="relative flex h-full items-center overflow-hidden" aria-hidden>
      <motion.div className="flex gap-1.5" animate={reduce ? undefined : { x: [0, -6, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
        {[0, 1, 2, 3].map((c) => (
          <div key={c} className={`grid h-14 w-24 shrink-0 grid-cols-4 content-center gap-1 rounded-lg border px-2 ${c === 0 ? 'rounded-l-[22px] border-marigold-500/40 bg-marigold-500/10' : 'border-white/10 bg-white/[.04]'}`}>
            {Array.from({ length: 8 }, (_, s) => {
              const on = c === 2 && (s === 2 || s === 5)
              return <span key={s} className={`h-2.5 rounded-sm ${on ? 'bg-marigold-500 shadow-[0_0_10px_#ffc400]' : 'bg-white/15'}`} />
            })}
          </div>
        ))}
      </motion.div>
      <div className="absolute inset-x-0 bottom-3 h-px bg-[repeating-linear-gradient(90deg,rgba(244,241,234,.25)_0_10px,transparent_10px_18px)]" />
    </div>
  )
}

/** A passport stamp that rotates slowly. */
export function StampArt({ reduce }: { reduce: boolean | null }) {
  return (
    <div className="flex h-full items-center gap-3" aria-hidden>
      <motion.svg viewBox="0 0 100 100" className="size-24 shrink-0 text-marigold-500" animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}>
        <defs><path id="st-c" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" /></defs>
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="50" cy="50" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
        <text fontSize="9.5" fontWeight="800" letterSpacing="2.2" fill="currentColor"><textPath href="#st-c">SANCHAARI PASSPORT · INDIA ·</textPath></text>
        <path d="M38 62 L50 34 L62 62" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" /><path d="M44 52 L50 44 L56 52" fill="none" stroke="currentColor" strokeWidth="2" />
      </motion.svg>
      <div className="grid max-w-[180px] flex-1 grid-cols-3 gap-2">
        {Array.from({ length: 6 }, (_, i) => <span key={i} className={`aspect-square rounded-full border-2 border-dashed ${i < 3 ? 'border-marigold-500/60' : 'border-white/10'}`} />)}
      </div>
    </div>
  )
}

/** An SOS ring that fills and a shield. */
export function SafetyArt({ reduce }: { reduce: boolean | null }) {
  return (
    <div className="flex h-full items-center gap-5" aria-hidden>
      <div className="relative grid size-24 shrink-0 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="6" />
          <motion.circle cx="50" cy="50" r="45" fill="none" stroke="#e5484d" strokeWidth="6" strokeLinecap="round" initial={{ pathLength: reduce ? 0.7 : 0 }} whileInView={{ pathLength: 0.7 }} viewport={{ once: true }} transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }} />
        </svg>
        <span className="font-display text-[22px] tracking-wide text-[#e5484d]">SOS</span>
      </div>
      <div className="flex-1 space-y-2">
        {[78, 56, 66].map((w, i) => <div key={i} className="flex items-center gap-2"><span className={`size-2 rounded-full ${i === 0 ? 'bg-marigold-500' : 'bg-white/25'}`} /><span className="h-2 rounded-full bg-white/10" style={{ width: `${w}%` }} /></div>)}
      </div>
    </div>
  )
}
