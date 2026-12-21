import { motion, type Transition } from 'motion/react'

/*
  The stick traveller: a stick figure with a yellow rucksack and a walking stick.
  This is logo option 1 from the brand page. The opening animation draws it piece by piece,
  so every piece is its own shape here. If Ashrith picks another option, change only this file.
*/
export type TravellerStage = 'hidden' | 'bag' | 'open' | 'body' | 'walk' | 'done'

const YELLOW = '#ffc400'
const order: TravellerStage[] = ['hidden', 'bag', 'open', 'body', 'walk', 'done']
const at = (s: TravellerStage, from: TravellerStage) => order.indexOf(s) >= order.indexOf(from)

export function TravellerMark({ size = 96, ink = '#f4f1ea', stage = 'done', reduce }: { size?: number; ink?: string; stage?: TravellerStage; reduce?: boolean }) {
  const draw = (delay: number, dur = 0.32): Transition => (reduce ? { duration: 0 } : { pathLength: { delay, duration: dur, ease: [0.65, 0, 0.35, 1] }, opacity: { delay, duration: 0.01 } })
  const showBody = at(stage, 'body')
  const line = (d: string, w: number, delay: number) => (
    <motion.path d={d} stroke={ink} strokeWidth={w} strokeLinecap="round" fill="none"
      initial={false} animate={showBody ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }} transition={draw(delay)} />
  )
  // While walking, the legs swing and the whole figure bobs.
  const walking = stage === 'walk' && !reduce
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden style={{ overflow: 'visible' }}>
      <motion.g animate={walking ? { y: [0, -3, 0, -3, 0] } : { y: 0 }} transition={walking ? { duration: 0.9, repeat: 1, ease: 'easeInOut' } : { duration: 0.3 }}>
        {/* the rucksack: drops in first, then its lid flips open */}
        <motion.g
          initial={false}
          animate={at(stage, 'bag') ? { y: 0, opacity: 1, scaleY: 1 } : { y: -140, opacity: 0, scaleY: 1 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 17, mass: 0.9 }}
          style={{ originX: 0.5, originY: 1 }}
        >
          <rect x="22" y="26" width="24" height="34" rx="8" transform="rotate(-10 34 43)" fill={YELLOW} stroke="#17150f" strokeWidth="3.5" />
          <path d="M30 40h12" transform="rotate(-10 34 43)" stroke="#17150f" strokeWidth="3" strokeLinecap="round" />
          <motion.rect x="24" y="19" width="22" height="9" rx="4.5" fill={ink}
            initial={false}
            animate={stage === 'open' ? { rotate: -48, y: -6, x: -4 } : { rotate: -10, y: 0, x: 0 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 14 }}
            style={{ originX: 0, originY: 0.5 }}
          />
        </motion.g>
        {/* the traveller draws in: body, legs, arm, stick, then the head pops */}
        {line('M53 27L48 58', 8, 0)}
        <motion.g animate={walking ? { rotate: [0, 12, -10, 12, 0] } : { rotate: 0 }} transition={walking ? { duration: 0.9, repeat: 1 } : { duration: 0.3 }} style={{ originX: 1, originY: 0 }}>
          {line('M48 58L36 88', 8, 0.18)}
        </motion.g>
        <motion.g animate={walking ? { rotate: [0, -12, 10, -12, 0] } : { rotate: 0 }} transition={walking ? { duration: 0.9, repeat: 1 } : { duration: 0.3 }} style={{ originX: 0, originY: 0 }}>
          {line('M48 58L62 87', 8, 0.26)}
        </motion.g>
        {line('M52 34L64 46', 6, 0.4)}
        {line('M66 40L72 92', 3.5, 0.5)}
        <motion.circle cx="56" cy="15" r="8.5" fill={ink}
          initial={false} animate={showBody ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
          transition={reduce ? { duration: 0 } : { delay: showBody ? 0.62 : 0, type: 'spring', stiffness: 600, damping: 12 }}
          style={{ originX: 0.5, originY: 0.5 }} />
      </motion.g>
    </svg>
  )
}
