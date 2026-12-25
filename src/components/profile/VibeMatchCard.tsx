import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { tasteLabel } from '../../lib/vibe'
import { CountUp } from './CountUp'

/** Vibe match between you and the person you are looking at: a ring that fills to the score, and the things you both like. */
export function VibeMatchCard({ pct, name, shared, styles, onMessage }: { pct: number; name: string; shared: string[]; styles: string[]; onMessage?: () => void }) {
  const { t, lang } = useT(); const reduce = useReducedMotion()
  const R = 34, C = 2 * Math.PI * R
  const tone = pct >= 75 ? 'var(--color-marigold-500)' : pct >= 50 ? 'var(--color-marigold-400)' : 'rgba(244,241,234,.6)'
  return (
    <motion.div className="relative mt-5 overflow-hidden rounded-3xl bg-night-900 p-5 text-white"
      initial={reduce ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 220, damping: 24 }}>
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-marigold-500/15 blur-3xl" />
      <div className="relative flex items-center gap-4">
        <div className="relative grid size-[84px] shrink-0 place-items-center">
          <svg viewBox="0 0 84 84" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="7" />
            <motion.circle cx="42" cy="42" r={R} fill="none" stroke={tone} strokeWidth="7" strokeLinecap="round" strokeDasharray={C}
              initial={reduce ? { strokeDashoffset: C * (1 - pct / 100) } : { strokeDashoffset: C }} whileInView={{ strokeDashoffset: C * (1 - pct / 100) }} viewport={{ once: true }} transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1], delay: 0.15 }} />
          </svg>
          <div className="text-center leading-none"><span className="font-display text-[24px]"><CountUp value={pct} delay={0.15} /></span><span className="text-[13px] font-bold">%</span></div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="eyebrow text-marigold-400">{t('pf_vibe_eyebrow')}</div>
          <div className="font-display text-[19px] leading-tight">{t('pf_vibe_title', { name: name.split(' ')[0] || name })}</div>
          <div className="mt-0.5 text-[12.5px] text-white/60">{shared.length ? t('pf_vibe_shared') : t('pf_vibe_none')}</div>
        </div>
      </div>
      {(shared.length > 0 || styles.length > 0) && <div className="relative mt-4 flex flex-wrap gap-1.5">
        {styles.slice(0, 2).map((s) => <Link key={'s' + s} to={`/app/explore?vibe=${s}`} className="press rounded-full bg-marigold-500 px-3 py-1 text-[12px] font-bold text-ink-900">{t('v_' + s)}</Link>)}
        {shared.slice(0, 4).map((x) => <span key={x} className="rounded-full border border-white/15 px-3 py-1 text-[12px] font-semibold text-white/85">{tasteLabel(lang, 'l_' + x)}</span>)}
      </div>}
      {onMessage && <button type="button" onClick={onMessage} className="press relative mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-[13px] font-bold"><MessageCircle className="size-4" />{t('pf_vibe_say')}</button>}
    </motion.div>
  )
}
