import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { TravellerMark, type TravellerStage } from './TravellerMark'
import { buzz, unlockAudio } from '../lib/sfx'

/*
  The opening animation, shown once each time the app is opened.
  1. A yellow rucksack drops onto the road and lands with a thud.
  2. Its lid flips open and the letters of "sanchaari" jump out of it, one by one.
  3. The stick traveller draws itself around the bag and picks it up.
  4. The traveller walks four steps, tuck tuck tuck tuck, while the road slides back under him.
  5. The tagline appears and the screen closes like a camera iris onto the app.
  It makes no sound: the only sound in the app is the city stamp in passport onboarding.
*/
const KEY = 'sn-intro-seen'
const WORD = 'sanchaari'.split('')

export function shouldShowIntro(path: string) {
  if (typeof window === 'undefined') return false
  if (new URLSearchParams(location.search).has('intro')) return true
  if (!(path === '/' || path.startsWith('/app'))) return false
  if (/^\/app\/(passport|recap|login)/.test(path)) return false
  try { return !sessionStorage.getItem(KEY) } catch { return false }
}

export function Intro({ onDone }: { onDone: () => void }) {
  const reduce = !!useReducedMotion()
  const [stage, setStage] = useState<TravellerStage>('hidden')
  const [closing, setClosing] = useState(false)
  const [gone, setGone] = useState(false)
  const bag = useRef<HTMLDivElement>(null)
  const letters = useRef<(HTMLSpanElement | null)[]>([])
  const row = useRef<HTMLDivElement>(null)
  const [from, setFrom] = useState<{ x: number; y: number }[]>([])
  const timers = useRef<number[]>([])

  // Where each letter starts: inside the rucksack.
  useLayoutEffect(() => {
    const b = bag.current?.getBoundingClientRect()
    const r = row.current?.getBoundingClientRect()
    if (!b || !r) return
    // offsetLeft and offsetTop ignore the transforms already on the letters
    setFrom(letters.current.map((el) => el
      ? { x: b.left + b.width / 2 - (r.left + el.offsetLeft + el.offsetWidth / 2), y: b.top + b.height / 2 - (r.top + el.offsetTop + el.offsetHeight / 2) }
      : { x: 0, y: 0 }))
  }, [])

  const finish = () => {
    timers.current.forEach(clearTimeout)
    try { sessionStorage.setItem(KEY, '1') } catch { /* private mode */ }
    setClosing(true)
    timers.current = [window.setTimeout(() => { setGone(true); onDone() }, reduce ? 250 : 700)]
  }

  useEffect(() => {
    unlockAudio()
    const wake = () => unlockAudio()
    addEventListener('pointerdown', wake, { once: true })
    const T = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms))
    // ?intro=open (or bag, body, walk, done) holds the animation at that moment, for design checks.
    const hold = new URLSearchParams(location.search).get('intro') as TravellerStage | null
    if (hold && ['bag', 'open', 'body', 'walk', 'done'].includes(hold)) { setStage(hold); return }
    if (reduce) {
      setStage('done')
      T(1100, finish)
    } else {
      // No sound here (his ask, Dec 21): the only sound in the app is the city stamp in passport onboarding.
      T(150, () => setStage('bag'))
      T(470, () => buzz(12))
      T(820, () => setStage('open'))
      T(1750, () => setStage('body'))
      T(2550, () => setStage('walk'))
      // four steps, tuck tuck tuck tuck, each with a tiny buzz on phones that allow it
      ;[0, 450, 900, 1350].forEach((d) => T(2550 + d, () => buzz(6)))
      T(4400, () => setStage('done'))
      T(5000, finish)
    }
    return () => { timers.current.forEach(clearTimeout); removeEventListener('pointerdown', wake) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const lettersOut = stage === 'open' || stage === 'body' || stage === 'walk' || stage === 'done'
  const roadOn = stage === 'walk' || stage === 'done'

  return (
    <AnimatePresence>
      {!gone && (
        <motion.div
          key="intro"
          className="fixed inset-0 z-[200] grid select-none place-items-center overflow-hidden bg-[#12110c] text-[#f4f1ea]"
          initial={{ clipPath: 'circle(150% at 50% 45%)' }}
          animate={closing ? { clipPath: reduce ? 'circle(150% at 50% 45%)' : 'circle(0% at 50% 45%)', opacity: reduce ? 0 : 1 } : { clipPath: 'circle(150% at 50% 45%)' }}
          transition={{ duration: reduce ? 0.25 : 0.7, ease: [0.76, 0, 0.24, 1] }}
          role="img" aria-label="Sanchaari"
        >
          {/* warm light that blooms when the bag lands */}
          <motion.div className="pointer-events-none absolute left-1/2 top-[42%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffc400]/25 blur-[110px]"
            initial={{ opacity: 0, scale: 0.6 }} animate={stage === 'hidden' ? { opacity: 0, scale: 0.6 } : { opacity: [0, 1, 0.55], scale: [0.6, 1.15, 1] }} transition={{ duration: 1.4, ease: 'easeOut' }} />

          <motion.div className="relative flex flex-col items-center"
            animate={closing && !reduce ? { scale: 0.86, filter: 'blur(6px)' } : { scale: 1, filter: 'blur(0px)' }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}>
            <div className="relative">
              <TravellerMark size={148} stage={stage} reduce={reduce} />
              {/* where the rucksack sits, so the letters know where to jump from */}
              <div ref={bag} className="pointer-events-none absolute" style={{ left: '27%', top: '30%', width: '14%', height: '20%' }} />
              {/* dust puffs when the bag lands */}
              {!reduce && stage !== 'hidden' && [-1, 1].flatMap((s) => [0, 1, 2].map((k) => (
                <motion.span key={`${s}${k}`} className="absolute size-2 rounded-full bg-[#f4f1ea]/50"
                  style={{ left: '33%', top: '58%' }}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                  animate={{ opacity: [0, 0.8, 0], x: s * (18 + k * 14), y: -6 - k * 5, scale: [0.6, 1.4, 0.4] }}
                  transition={{ delay: 0.3 + k * 0.03, duration: 0.6, ease: 'easeOut' }} />
              )))}
            </div>

            {/* the name, letter by letter, out of the rucksack */}
            <div ref={row} className="relative mt-4 flex font-display text-[52px] lowercase leading-none [font-stretch:115%]" aria-hidden>
              {WORD.map((ch, i) => {
                const f = from[i] ?? { x: 0, y: -120 }
                const spin = (i % 2 ? 1 : -1) * (18 + i * 4)
                return (
                  <motion.span key={i} ref={(el) => { letters.current[i] = el }} className="inline-block"
                    initial={false}
                    animate={reduce || lettersOut
                      ? { x: reduce ? 0 : [f.x, f.x * 0.45 + (i - 4) * 9, 0], y: reduce ? 0 : [f.y, f.y - 70 - (i % 3) * 18, 0], scale: reduce ? 1 : [0.15, 1.18, 1], rotate: reduce ? 0 : [spin, -spin / 3, 0], opacity: 1 }
                      : { x: f.x, y: f.y, scale: 0.15, rotate: spin, opacity: 0 }}
                    transition={reduce ? { duration: 0 } : { delay: 0.12 + i * 0.07, duration: 0.72, times: [0, 0.55, 1], ease: [0.22, 1, 0.36, 1] }}
                  >{ch}</motion.span>
                )
              })}
            </div>

            {/* the road draws under the name */}
            <div className="relative mt-5 h-[3px] w-[260px] overflow-hidden rounded-full">
              <motion.div className="absolute inset-0 origin-left" initial={false} animate={roadOn || reduce ? { scaleX: 1 } : { scaleX: 0 }} transition={{ duration: reduce ? 0 : 0.8, ease: [0.65, 0, 0.35, 1] }}>
                {/* the road slides back under the traveller while he walks */}
                <motion.div className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(90deg,#ffc400_0_22px,transparent_22px_36px)]" style={{ width: 'calc(100% + 36px)' }}
                  animate={stage === 'walk' && !reduce ? { x: [0, -36] } : { x: 0 }} transition={stage === 'walk' ? { duration: 0.45, repeat: Infinity, ease: 'linear' } : { duration: 0.3 }} />
              </motion.div>
            </div>
            <motion.p className="mt-5 text-[12px] font-bold uppercase tracking-[.32em] text-[#f4f1ea]/70"
              initial={false} animate={stage === 'done' || reduce ? { opacity: 1, y: 0, letterSpacing: '0.32em' } : { opacity: 0, y: 8, letterSpacing: '0.6em' }} transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}>
              Travel solo, never alone
            </motion.p>
          </motion.div>

          <button type="button" onClick={finish} className="safe-b absolute bottom-6 right-5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[13px] font-semibold text-white/70 backdrop-blur transition active:scale-95">Skip</button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
