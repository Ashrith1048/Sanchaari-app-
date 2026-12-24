import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Star } from 'lucide-react'

export type Card = { key: string; body: string; rating: number; name: string; handle?: string; where?: string; when?: string }
const TILTS = [-4, 3, -2, 4, -3, 2]
const PAPERS = ['#f4f1ea', '#fbf3d6', '#eef1ea', '#f6ece4']

/**
 * Reviews as postcards pegged to a string. They drop in, swing on the peg and settle.
 * Scroll sideways to read them all.
 */
export function PeggedPostcards({ cards }: { cards: Card[] }) {
  const reduce = useReducedMotion()
  if (!cards.length) return null
  return (
    <div className="relative -mx-5">
      {/* the string */}
      <svg className="pointer-events-none absolute inset-x-0 top-3 h-6 w-full" preserveAspectRatio="none" viewBox="0 0 100 10" aria-hidden><path d="M0 2 Q 50 9 100 2" fill="none" stroke="currentColor" strokeOpacity=".35" strokeWidth=".35" vectorEffect="non-scaling-stroke" /></svg>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 pb-6 pt-4">
        {cards.map((c, k) => {
          const tilt = TILTS[k % TILTS.length]
          return (
            <motion.div key={c.key} className="relative shrink-0 origin-top pt-3" style={{ width: 230 }}
              initial={reduce ? false : { y: -60, rotate: tilt * 4, opacity: 0 }} whileInView={{ y: 0, rotate: tilt, opacity: 1 }} viewport={{ once: true, margin: '-30px' }}
              transition={{ type: 'spring', stiffness: 140, damping: 9, mass: 0.9, delay: k * 0.08 }}
              whileTap={reduce ? undefined : { rotate: tilt * -1.5 }}>
              {/* wooden peg */}
              <span className="absolute left-1/2 top-0 z-10 h-7 w-3 -translate-x-1/2 rounded-sm bg-gradient-to-b from-[#c8935a] to-[#8a5a2b] shadow-[0_2px_3px_rgba(0,0,0,.35)]"><span className="absolute inset-x-0 top-3 h-[2px] bg-black/25" /></span>
              <div className="relative rounded-md p-4 pt-5 text-ink-900 shadow-[0_14px_24px_-12px_rgba(0,0,0,.55)]" style={{ background: PAPERS[k % PAPERS.length] }}>
                <div className="pointer-events-none absolute inset-0 rounded-md opacity-[.18] [background:repeating-linear-gradient(0deg,transparent_0_23px,rgba(0,0,0,.25)_23px_24px)]" />
                {/* postage corner */}
                <div className="absolute right-3 top-3 grid h-10 w-8 place-items-center border-2 border-dashed border-marigold-600/70 bg-marigold-500/20 text-[8px] font-extrabold uppercase leading-none text-marigold-700">{c.where?.slice(0, 6) || 'SNCHR'}</div>
                <div className="relative flex gap-0.5">{Array.from({ length: 5 }).map((_, s) => <Star key={s} className={`size-3.5 ${s < c.rating ? 'fill-marigold-500 text-marigold-500' : 'text-ink-900/20'}`} />)}</div>
                <p className="relative mt-2 line-clamp-5 pr-9 font-[Georgia,serif] text-[15px] italic leading-[24px]">“{c.body}”</p>
                <div className="relative mt-3 text-[12px] font-bold">— {c.handle ? <Link to={`/app/u/${c.handle}`} className="underline decoration-dotted underline-offset-2">{c.name}</Link> : c.name}</div>
                {(c.where || c.when) && <div className="relative text-[11px] text-ink-500">{[c.where, c.when].filter(Boolean).join(' · ')}</div>}
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
