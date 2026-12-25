import { createPortal } from 'react-dom'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'motion/react'
import { Volume2, VolumeX } from 'lucide-react'
import { Meelu } from './Meelu'
import { EASE } from './fx'
import { play, buzz, soundOn, setSoundOn, unlockAudio } from '../lib/sfx'

const MILESTONE_COLOURS = ['#ffc400', '#0e7a4f', '#1d5fd1', '#f07a1a', '#f4f1ea']

/**
 * The night highway behind the passport. Lane dashes stream towards you, and each time a page
 * turns the road surges forward and a milestone flies past.
 */
export function RoadScene({ step, reduce }: { step: number; reduce: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#0f0e0a]">
      <div className="absolute inset-0 bg-[radial-gradient(90%_55%_at_50%_0%,#2a2619_0%,#141209_55%,#0b0a06_100%)]" />
      {/* faint stars */}
      <div className="absolute inset-x-0 top-0 h-1/2 opacity-60 [background-image:radial-gradient(1px_1px_at_12%_20%,#fff8,transparent),radial-gradient(1px_1px_at_32%_8%,#fff6,transparent),radial-gradient(1.5px_1.5px_at_58%_16%,#fff7,transparent),radial-gradient(1px_1px_at_78%_6%,#fff5,transparent),radial-gradient(1px_1px_at_90%_28%,#fff6,transparent),radial-gradient(1px_1px_at_44%_30%,#fff4,transparent)]" />
      {/* horizon glow in Highway Yellow */}
      <div className="absolute inset-x-0 top-[44%] h-40 -translate-y-1/2 bg-[radial-gradient(50%_50%_at_50%_50%,rgba(255,196,0,.16),transparent_70%)]" />
      {/* the road */}
      <div className="absolute inset-x-0 bottom-0 h-[58%] [perspective:420px]">
        <div className="absolute left-1/2 top-0 h-[180%] w-[160%] -translate-x-1/2 origin-top [transform:rotateX(62deg)]"
          style={{ background: 'linear-gradient(90deg, transparent 0 22%, #1d1b14 22% 78%, transparent 78%)' }}>
          {/* edge lines */}
          <div className="absolute inset-y-0 left-[23%] w-[3px] bg-[#f4f1ea]/35" />
          <div className="absolute inset-y-0 right-[23%] w-[3px] bg-[#f4f1ea]/35" />
          {/* centre dashes, streaming */}
          <motion.div key={step} className="absolute inset-y-0 left-1/2 w-[10px] -translate-x-1/2"
            style={{ backgroundImage: 'repeating-linear-gradient(180deg, #ffc400 0 60px, transparent 60px 130px)', backgroundSize: '10px 130px' }}
            initial={{ backgroundPositionY: '0px' }}
            animate={reduce ? {} : { backgroundPositionY: ['0px', '1300px'] }}
            transition={reduce ? {} : { duration: 6, ease: 'linear', repeat: Infinity }} />
          {/* a surge each time the page turns */}
          {!reduce && <motion.div key={'s' + step} className="absolute inset-y-0 left-1/2 w-[10px] -translate-x-1/2"
            style={{ backgroundImage: 'repeating-linear-gradient(180deg, #fff3c4 0 60px, transparent 60px 130px)', backgroundSize: '10px 130px' }}
            initial={{ opacity: 0.9, backgroundPositionY: '0px' }} animate={{ opacity: 0, backgroundPositionY: '520px' }} transition={{ duration: 0.9, ease: EASE }} />}
        </div>
      </div>
      {/* a milestone flying past on each page turn */}
      {!reduce && <AnimatePresence>
        <motion.div key={'m' + step} className="absolute bottom-[30%] left-[18%]"
          initial={{ x: 0, y: 0, scale: 0.35, opacity: 0 }} animate={{ x: -260, y: 220, scale: 2.4, opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.1, ease: [0.4, 0, 0.9, 0.6] }}>
          <MilestoneStone n={step} />
        </motion.div>
        <motion.div key={'r' + step} className="absolute bottom-[30%] right-[18%]"
          initial={{ x: 0, y: 0, scale: 0.35, opacity: 0 }} animate={{ x: 260, y: 220, scale: 2.4, opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.1, ease: [0.4, 0, 0.9, 0.6], delay: 0.12 }}>
          <MilestoneStone n={step + 1} />
        </motion.div>
      </AnimatePresence>}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#0b0a06] to-transparent" />
    </div>
  )
}

function MilestoneStone({ n }: { n: number }) {
  return (
    <svg width="34" height="44" viewBox="0 0 24 30">
      <path d="M3 29V12a9 9 0 0 1 18 0v17z" fill="#f4f1ea" />
      <path d="M3 13v-1a9 9 0 0 1 18 0v1z" fill="#ffc400" />
      <text x="12" y="23" textAnchor="middle" fontSize="7" fontWeight="800" fill="#17150f" fontFamily="Anek Latin, sans-serif">{(n + 1) * 10}</text>
    </svg>
  )
}

/** Progress as a road: a milestone for every page, and Meelu hopping along to the current one. */
export function RoadProgress({ step, total, reduce }: { step: number; total: number; reduce: boolean }) {
  const pct = total > 1 ? step / (total - 1) : 0
  return (
    <div className="relative h-12 flex-1" aria-label={`Page ${step + 1} of ${total}`} role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={total}>
      <div className="absolute inset-x-2 bottom-2 h-[6px] rounded-full bg-white/10" />
      <motion.div className="absolute bottom-2 left-2 h-[6px] rounded-full bg-[repeating-linear-gradient(90deg,#ffc400_0_10px,#ffc40055_10px_16px)]"
        initial={false} animate={{ width: `calc((100% - 16px) * ${pct})` }} transition={{ duration: 0.7, ease: EASE }} />
      {Array.from({ length: total }).map((_, i) => (
        <span key={i} className="absolute bottom-[5px] size-3 -translate-x-1/2 rounded-t-full border border-black/30"
          style={{ left: `calc(8px + (100% - 16px) * ${total > 1 ? i / (total - 1) : 0})`, background: i <= step ? '#ffc400' : '#f4f1ea33' }} />
      ))}
      <motion.div className="absolute bottom-[10px] -translate-x-1/2" initial={false}
        animate={{ left: `calc(8px + (100% - 16px) * ${pct})`, y: reduce ? 0 : [0, -14, 0] }}
        transition={{ left: { duration: 0.7, ease: EASE }, y: { duration: 0.5, times: [0, 0.4, 1] } }} key={reduce ? 'm' : 'm' + step}>
        <Meelu size={34} bob={false} label="Meelu" />
      </motion.div>
    </div>
  )
}

export function SoundToggle({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(soundOn())
  return (
    <button type="button" onClick={() => { const n = !on; setSoundOn(n); setOn(n); if (n) unlockAudio(); buzz(6) }}
      aria-label={on ? 'Turn sound off' : 'Turn sound on'} aria-pressed={on}
      className={`grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 text-white/80 backdrop-blur active:scale-90 ${className}`}>
      {on ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
    </button>
  )
}

/** A rubber stamp: Highway Yellow knob, tarmac handle, red rubber. */
function RubberStamp() {
  return (
    <svg width="150" height="190" viewBox="0 0 150 190" aria-hidden>
      <defs>
        <linearGradient id="rsKnob" x1="0" x2="1"><stop offset="0" stopColor="#ffe27e" /><stop offset=".55" stopColor="#ffc400" /><stop offset="1" stopColor="#c48a00" /></linearGradient>
        <linearGradient id="rsBody" x1="0" x2="1"><stop offset="0" stopColor="#3a362c" /><stop offset=".5" stopColor="#23211a" /><stop offset="1" stopColor="#0f0e0a" /></linearGradient>
      </defs>
      <ellipse cx="75" cy="34" rx="30" ry="28" fill="url(#rsKnob)" />
      <ellipse cx="66" cy="24" rx="10" ry="6" fill="#fff" opacity=".45" />
      <rect x="62" y="56" width="26" height="46" rx="6" fill="url(#rsBody)" />
      <rect x="18" y="100" width="114" height="44" rx="10" fill="url(#rsBody)" />
      <rect x="18" y="100" width="114" height="8" rx="4" fill="#fff" opacity=".08" />
      <rect x="22" y="144" width="106" height="16" rx="4" fill="#b8282d" />
      <rect x="22" y="156" width="106" height="4" rx="2" fill="#7a1a1d" />
    </svg>
  )
}

type Phase = 'rise' | 'slam' | 'lift' | 'second' | 'party' | 'done'

/**
 * The passport is stamped: the stamp rises, slams down with a thud, the page shakes, ink
 * splashes, the stamp lifts off wet ink, a second "Founding member" stamp lands, confetti
 * falls and Meelu hops in holding the member number. `page` is the passport page; `impression`
 * is the ink mark the stamp leaves.
 */
export function StampScene({ page, impression, second, after, reduce }: { page: ReactNode; impression: ReactNode; second: ReactNode; after: (done: boolean) => ReactNode; reduce: boolean }) {
  const [phase, setPhase] = useState<Phase>(reduce ? 'done' : 'rise')
  const shake = useAnimationControls()
  const timers = useRef<number[]>([])
  useEffect(() => {
    if (reduce) { buzz(60); return }
    const at = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)) }
    // Silent on purpose: the one sound in the app is the city stamp when the traveller picks a city.
    at(560, () => {
      setPhase('slam'); buzz([50, 30, 90])
      shake.start({ x: [0, -14, 11, -7, 4, 0], y: [0, 9, -6, 3, 0], rotate: [0, -1.2, 0.8, -0.4, 0], transition: { duration: 0.45 } })
    })
    at(980, () => setPhase('lift'))
    at(1500, () => {
      setPhase('second'); buzz(35)
      shake.start({ x: [0, -5, 4, 0], y: [0, 3, -2, 0], transition: { duration: 0.25 } })
    })
    at(1950, () => { setPhase('party'); buzz([20, 40, 20, 40, 60]) })
    at(3100, () => setPhase('done'))
    return () => timers.current.forEach(clearTimeout)
  }, []) // eslint-disable-line

  const inked = phase !== 'rise'
  return (
    <div className="relative">
      <motion.div animate={shake} className="relative">
        {page}
        {/* the ink marks */}
        <AnimatePresence>
          {inked && <motion.div key="imp" className="pointer-events-none absolute -right-2 bottom-16"
            initial={reduce ? false : { scale: 1.25, opacity: 0, filter: 'blur(3px)' }} animate={{ scale: 1, opacity: 0.94, filter: 'blur(0px)' }} transition={{ duration: 0.35, ease: EASE }}>
            {impression}
          </motion.div>}
          {(phase === 'second' || phase === 'party' || phase === 'done') && <motion.div key="sec" className="pointer-events-none absolute left-3 top-24"
            initial={reduce ? false : { scale: 2.6, opacity: 0, rotate: 18 }} animate={{ scale: 1, opacity: 0.92, rotate: 8 }} transition={{ duration: 0.22, ease: [0.5, 0, 0.75, 0] }}>
            {second}
          </motion.div>}
        </AnimatePresence>
        {/* ink splash and a shockwave ring at the moment of impact */}
        {phase === 'slam' && <div className="pointer-events-none absolute -right-2 bottom-16 size-44">
          <motion.span className="absolute inset-0 rounded-full border-4 border-[#b8282d]" initial={{ scale: 0.6, opacity: 0.8 }} animate={{ scale: 2.2, opacity: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }} />
          {Array.from({ length: 16 }).map((_, i) => { const a = (i / 16) * Math.PI * 2; const r = 70 + (i % 3) * 26; return (
            <motion.span key={i} className="absolute left-1/2 top-1/2 rounded-full bg-[#b8282d]" style={{ width: 4 + (i % 4) * 2, height: 4 + (i % 4) * 2 }}
              initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, opacity: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} />) })}
        </div>}
      </motion.div>

      {/* the rubber stamp itself */}
      {!reduce && <AnimatePresence>
        {(phase === 'rise' || phase === 'slam' || phase === 'lift') && <motion.div key="stamp" className="pointer-events-none absolute -right-6 bottom-[4.2rem] z-20 origin-bottom"
          initial={{ y: -420, x: 40, rotate: -18, opacity: 0, scale: 1.1 }}
          animate={phase === 'rise' ? { y: -150, x: 10, rotate: -10, opacity: 1, scale: 1.15 } : phase === 'slam' ? { y: 0, x: 0, rotate: -12, opacity: 1, scale: [1.15, 0.92, 1] } : { y: -520, x: 80, rotate: 14, opacity: 0, scale: 1 }}
          transition={phase === 'rise' ? { duration: 0.5, ease: [0.2, 0.8, 0.3, 1] } : phase === 'slam' ? { duration: 0.12, ease: [0.7, 0, 1, 0.5] } : { duration: 0.55, ease: [0.4, 0, 0.2, 1] }}>
          <RubberStamp />
        </motion.div>}
      </AnimatePresence>}

      {/* confetti in milestone colours */}
      {phase === 'party' && <Confetti />}
      {after(phase === 'done' || phase === 'party')}
    </div>
  )
}

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 44 }).map((_, i) => ({
    c: MILESTONE_COLOURS[i % MILESTONE_COLOURS.length], x: (Math.random() - 0.5) * 520, up: 160 + Math.random() * 220,
    fall: 380 + Math.random() * 300, r: (Math.random() - 0.5) * 900, w: 6 + Math.random() * 6, h: 8 + Math.random() * 10, d: Math.random() * 0.15,
    round: i % 5 === 0,
  })), [])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {bits.map((b, i) => (
        <motion.span key={i} className="absolute left-1/2 top-1/2" style={{ width: b.w, height: b.round ? b.w : b.h, background: b.c, borderRadius: b.round ? 999 : 2 }}
          initial={{ x: 0, y: 40, rotate: 0, opacity: 1 }}
          animate={{ x: [0, b.x * 0.6, b.x], y: [40, -b.up, b.fall], rotate: b.r, opacity: [1, 1, 0] }}
          transition={{ duration: 1.9, delay: b.d, times: [0, 0.35, 1], ease: 'easeOut' }} />
      ))}
    </div>
  )
}

/** A number that counts up. Silent: the one sound in the app is the city stamp. */
export function TickUp({ to, onDone }: { to: number; onDone?: () => void }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const steps = Math.min(to, 18); let i = 0
    const id = window.setInterval(() => {
      i++; const v = i >= steps ? to : Math.round((to * i) / steps); setN(v)
      if (i >= steps) { window.clearInterval(id); onDone?.() }
    }, 55)
    return () => window.clearInterval(id)
  }, [to]) // eslint-disable-line
  return <span className="tabular-nums">{n.toLocaleString('en-IN')}</span>
}


/**
 * The city stamp: when a traveller picks their city, a big passport stamp with the city's name
 * slams onto the screen like a film title, with the one sound in the app: a heavy, booming stamp.
 * The screen shakes, ink flecks fly, a ring of dust spreads, then the stamp settles and fades.
 */
export function CitySlam({ city, local, onDone }: { city: string; local?: string; onDone: () => void }) {
  const reduce = useReducedMotion()
  const [hit, setHit] = useState(false)
  useEffect(() => {
    unlockAudio()
    const a = window.setTimeout(() => { setHit(true); play('stamp'); buzz([40, 30, 80]) }, reduce ? 0 : 330)
    const b = window.setTimeout(onDone, reduce ? 900 : 1700)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const ink = '#c8102e'
  return createPortal(
    <motion.div className="pointer-events-none fixed inset-0 z-[120] grid place-items-center"
      initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
      <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} />
      <motion.div className="relative"
        animate={hit && !reduce ? { x: [0, -16, 12, -8, 5, 0], y: [0, 10, -7, 4, -2, 0], rotate: [0, -1.4, 1, -0.5, 0] } : {}}
        transition={{ duration: 0.5 }}>
        {hit && !reduce && <>
          {/* a camera-flash at impact, a second shock ring and a dust cloud behind the ink */}
          {createPortal(<motion.div className="pointer-events-none fixed inset-0 z-[121] bg-[#fff7dc]" initial={{ opacity: 0.4 }} animate={{ opacity: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }} />, document.body)}
          <motion.span className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(120,100,70,.35),transparent_65%)]"
            initial={{ scale: 0.8, opacity: 0.9 }} animate={{ scale: 2.8, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />
          <motion.span className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full border-2" style={{ borderColor: '#ffc400' }}
            initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 3.1, opacity: 0 }} transition={{ duration: 0.9, delay: 0.08, ease: 'easeOut' }} />
          <motion.span className="absolute left-1/2 top-1/2 size-56 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px]" style={{ borderColor: ink }}
            initial={{ scale: 0.9, opacity: 0.7 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} />
          {Array.from({ length: 14 }, (_, k) => { const ang = (k / 14) * Math.PI * 2 + (k % 3) * 0.3; const r = 130 + (k % 4) * 28; const d = 5 + (k % 4) * 2; return (
            <motion.span key={k} className="absolute left-1/2 top-1/2 rounded-full" style={{ width: d, height: d, marginLeft: -d / 2, marginTop: -d / 2, background: ink }}
              initial={{ x: 0, y: 0, scale: 0, opacity: 0.9 }} animate={{ x: Math.cos(ang) * r, y: Math.sin(ang) * r, scale: 1, opacity: [0.9, 0.9, 0] }} transition={{ duration: 0.9, ease: [0.1, 0.9, 0.2, 1] }} />) })}
        </>}
        <motion.div className="relative grid size-56 place-items-center rounded-full border-[6px] text-center" style={{ borderColor: ink, color: ink, background: 'rgba(244,241,234,.96)' }}
          initial={reduce ? false : { scale: 3.2, rotate: -34, opacity: 0, filter: 'blur(8px)' }}
          animate={{ scale: 1, rotate: -10, opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.33, ease: [0.7, 0, 0.95, 0.4] }}>
          <span className="absolute inset-2.5 rounded-full border-2 border-dashed" style={{ borderColor: ink, opacity: 0.6 }} />
          <span className="px-8">
            <span className="block text-[9px] font-extrabold tracking-[.26em]">SANCHAARI PASSPORT</span>
            <span className="mt-1.5 block break-words font-display uppercase leading-none" style={{ fontSize: city.length > 12 ? 17 : city.length > 8 ? 23 : 28 }}>{city}</span>
            {local && <span className="mt-1 block text-[18px] font-semibold">{local}</span>}
            <span className="mt-1.5 block text-[9px] font-extrabold tracking-[.26em]">HOME CITY · {new Date().getFullYear()}</span>
          </span>
        </motion.div>
      </motion.div>
    </motion.div>,
    document.body,
  )
}
