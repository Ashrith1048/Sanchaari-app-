import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Camera, Users } from 'lucide-react'
import { TravellerMark } from '../TravellerMark'
import { useT } from '../../lib/i18n'

/** An empty feed: the stick traveller walks along a highway line, with two clear next steps. */
export function FeedEmpty({ following }: { following?: boolean }) {
  const { t } = useT(); const reduce = useReducedMotion()
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-night-900 px-6 pb-7 pt-8 text-center text-white">
      <div className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-marigold-500/15 blur-3xl" />
      <div className="relative mx-auto h-[120px] w-full max-w-[280px]">
        <motion.div className="absolute bottom-3 left-1/2 -ml-10" initial={false}
          animate={reduce ? undefined : { x: [-110, 110], opacity: [0, 1, 1, 0] }} transition={reduce ? undefined : { x: { duration: 7, repeat: Infinity, ease: 'linear' }, opacity: { duration: 7, repeat: Infinity, ease: 'linear', times: [0, 0.12, 0.88, 1] } }}>
          <motion.div animate={reduce ? undefined : { y: [0, -3, 0] }} transition={reduce ? undefined : { duration: 0.5, repeat: Infinity, ease: 'easeInOut' }}>
            <TravellerMark size={80} reduce={!!reduce} />
          </motion.div>
        </motion.div>
        <div className="absolute inset-x-0 bottom-2 h-[3px] rounded-full bg-white/10" />
        <div className="absolute inset-x-0 bottom-2 h-[3px] overflow-hidden">
          <motion.div className="h-full w-[200%]" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#FFC400 0 18px,transparent 18px 34px)' }}
            animate={reduce ? undefined : { x: ['0%', '-50%'] }} transition={reduce ? undefined : { duration: 8, repeat: Infinity, ease: 'linear' }} />
        </div>
      </div>
      <h3 className="relative mt-5 font-display text-[22px] leading-tight">{t('hm_empty_title')}</h3>
      <p className="relative mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-white/70">{following ? t('hm_empty_following') : t('hm_empty_body')}</p>
      <div className="relative mt-6 flex flex-wrap justify-center gap-2.5">
        <Link to="/app/create" className="plunk inline-flex h-11 items-center gap-2 rounded-2xl bg-marigold-500 px-5 text-sm font-extrabold text-ink-900"><Camera className="size-4" />{t('hm_empty_post')}</Link>
        <Link to="/app/explore?tab=people" className="press inline-flex h-11 items-center gap-2 rounded-2xl border border-white/15 px-5 text-sm font-bold"><Users className="size-4" />{t('hm_empty_find')}</Link>
      </div>
    </div>
  )
}
