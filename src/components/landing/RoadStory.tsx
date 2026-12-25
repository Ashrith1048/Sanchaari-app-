import { useRef, useState, type ComponentType } from 'react'
import { motion, useScroll, useSpring, useTransform, useMotionValueEvent } from 'motion/react'
import { Walker, Milestone } from './Walker'

type Step = { h: string; p: string; I: ComponentType<{ className?: string }> }

/*
  How it works, told as a road. As you scroll, the yellow centre line paints itself down the road,
  the traveller walks along it, and each step is a roadside milestone that lights up as you pass.
*/
export function RoadStory({ steps, km, reduce }: { steps: Step[]; km: string; reduce: boolean | null }) {
  const ref = useRef<HTMLOListElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 65%', 'end 55%'] })
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 })
  const line = useTransform(p, (v) => `${(reduce ? 1 : v) * 100}%`)
  const [passed, setPassed] = useState(reduce ? steps.length : 0)
  useMotionValueEvent(p, 'change', (v) => {
    if (reduce) return
    const n = Math.min(steps.length, Math.floor(v * steps.length + 0.35))
    if (n !== passed) { setPassed(n); try { if (n > passed) navigator.vibrate?.(6) } catch { /* ignore */ } }
  })
  return (
    <ol ref={ref} className="relative mt-14 space-y-6 pl-[76px] sm:pl-[104px]">
      {/* the road */}
      <div aria-hidden className="absolute bottom-0 left-[18px] top-0 w-10 rounded-full bg-night-800 sm:left-[30px]">
        <div className="absolute inset-y-3 left-1/2 w-[3px] -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,rgba(244,241,234,.14)_0_14px,transparent_14px_26px)]" />
        <motion.div className="absolute left-1/2 top-3 w-[3px] -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,#ffc400_0_14px,transparent_14px_26px)] shadow-[0_0_12px_#ffc40088]" style={{ height: line }} />
      </div>
      {steps.map(({ h, p: body, I }, i) => {
        const lit = i < passed
        return (
          <li key={h} className="relative">
            <div className="absolute -left-[64px] top-2 sm:-left-[86px]"><Milestone top={km} bottom={String((i + 1) * 25)} lit={lit} className={lit ? '' : 'opacity-70'} /></div>
            <motion.div animate={{ opacity: lit ? 1 : 0.45, x: lit ? 0 : 8 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className={`rounded-[26px] border p-6 transition-colors duration-500 sm:p-8 ${lit ? 'border-marigold-500/30 bg-white/[.04]' : 'border-white/[.06] bg-white/[.015]'}`}>
              <div className="flex items-center gap-3">
                <span className={`grid size-10 place-items-center rounded-xl transition-colors duration-500 ${lit ? 'bg-marigold-500 text-ink-900' : 'bg-white/[.06] text-white/50'}`}><I className="size-5" /></span>
                <span className="font-mono text-[12px] font-semibold tracking-[.2em] text-white/40">0{i + 1} / 0{steps.length}</span>
              </div>
              <h3 className="mt-5 font-display text-[26px] leading-[1.05] sm:text-[32px]">{h}</h3>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/60">{body}</p>
            </motion.div>
          </li>
        )
      })}
      {/* the traveller walks above the milestones, so it is added last */}
      <div aria-hidden className="pointer-events-none absolute bottom-0 left-[18px] top-0 z-20 w-10 sm:left-[30px]">
        <motion.div className="absolute left-1/2 -translate-x-1/2 -translate-y-full" style={{ top: line }}>
          <Walker size={52} reduce={reduce} speed={0.7} />
        </motion.div>
      </div>
    </ol>
  )
}
