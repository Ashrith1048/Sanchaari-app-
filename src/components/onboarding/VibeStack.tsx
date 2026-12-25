import { useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from 'motion/react'
import { ArrowLeft, ArrowRight, ArrowUp, RotateCcw } from 'lucide-react'
import { buzz } from '../../lib/sfx'
import { useT } from '../../lib/i18n'
import { EASE } from '../fx'
import { VIBE_QS, tasteLabel, type VibeAnswers } from '../../lib/vibe'

type Dir = { x: number; y: number }
const FLICK = 90

/**
 * The vibe check as a deck of cards. Flick the top card left or right to answer (and up for the
 * middle answer when there are three), or tap an answer. The next two cards wait underneath, the
 * answer you are leaning towards lights up as you drag, and a short buzz tells you it will count.
 */
export function VibeStack({ value, onAnswer, lang, reduce }: { value: VibeAnswers; onAnswer: (k: string, a: string) => void; lang: 'en' | 'hi'; reduce: boolean }) {
  const { t } = useT()
  const first = VIBE_QS.findIndex((q) => !value[q.k as keyof VibeAnswers])
  const [view, setView] = useState(first === -1 ? VIBE_QS.length : first)
  const [exit, setExit] = useState<Dir>({ x: -1, y: 0 })
  const q = VIBE_QS[view]
  const answered = VIBE_QS.filter((x) => value[x.k as keyof VibeAnswers]).length

  const answer = (a: string, d: Dir) => {
    if (!q) return
    setExit(d); onAnswer(q.k, a); buzz(12)
    setView((v) => { const nxt = VIBE_QS.findIndex((x, i) => i > v && !value[x.k as keyof VibeAnswers]); return nxt === -1 ? VIBE_QS.length : nxt })
  }

  const bar = (
    <div className="flex gap-1" aria-hidden>
      {VIBE_QS.map((x, i) => <span key={x.k} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${value[x.k as keyof VibeAnswers] ? 'bg-teal-800' : i === view ? 'bg-marigold-500' : 'bg-ink-900/15'}`} />)}
    </div>
  )

  if (!q) return (
    <div className="space-y-3">
      {bar}
      <div className="eyebrow text-teal-800">{t('ob_vibe_done')}</div>
      <ul className="space-y-2">
        {VIBE_QS.map((x, i) => { const v = value[x.k as keyof VibeAnswers]; return (
          <motion.li key={x.k} initial={reduce ? false : { opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05, duration: 0.3, ease: EASE }}>
            <button type="button" onClick={() => setView(i)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-ink-900/10 bg-white/55 px-3.5 py-2.5 text-left text-[14px] active:scale-[.98]">
              <span className="text-ink-500">{tasteLabel(lang, 'q_' + x.k)}</span>
              <b className="text-right text-ink-900">{v ? tasteLabel(lang, x.k + '_' + v) : t('ob_vibe_blank')}</b>
            </button>
          </motion.li>) })}
      </ul>
      <p className="text-[12px] font-semibold text-ink-500">{t('ob_vibe_change')}</p>
    </div>
  )

  const behind = VIBE_QS.slice(view + 1, view + 3)
  return (
    <div data-nodrag>
      {bar}
      <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-ink-500">
        <span>{t('ob_q_of', { a: view + 1, b: VIBE_QS.length })} · {t('ob_answered', { n: answered })}</span>
        {view > 0 && <button type="button" onClick={() => setView((v) => Math.max(0, v - 1))} className="inline-flex min-h-8 items-center gap-1 rounded-full px-2 text-teal-800 active:scale-95"><RotateCcw className="size-3.5" />{t('ob_vibe_prev')}</button>}
      </div>
      <div className="relative mt-3 h-[236px]">
        {behind.map((b, i) => (
          <motion.div key={b.k} aria-hidden className="absolute inset-0 rounded-3xl bg-ink-900/90 p-5 text-sand-50/40"
            initial={false} animate={{ scale: 1 - (i + 1) * 0.05, y: (i + 1) * 12, rotate: i === 0 ? 2 : -2, opacity: 1 - (i + 1) * 0.3 }} transition={{ duration: 0.4, ease: EASE }}
            style={{ zIndex: 5 - i }}>
            <p className="font-display text-[22px] leading-tight">{tasteLabel(lang, 'q_' + b.k)}</p>
          </motion.div>
        )).reverse()}
        <AnimatePresence custom={exit} initial={false}>
          <TopCard key={q.k} q={q} lang={lang} reduce={reduce} picked={value[q.k as keyof VibeAnswers]} onAnswer={answer} hint={t('ob_vibe_hint')} />
        </AnimatePresence>
      </div>
    </div>
  )
}

function TopCard({ q, lang, reduce, picked, onAnswer, hint }: { q: (typeof VIBE_QS)[number]; lang: 'en' | 'hi'; reduce: boolean; picked?: string; onAnswer: (a: string, d: Dir) => void; hint: string }) {
  const x = useMotionValue(0); const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 0, 200], [-16, 0, 16])
  const leftOn = useTransform(x, [-FLICK, -20], [1, 0])
  const rightOn = useTransform(x, [20, FLICK], [0, 1])
  const upOn = useTransform(y, [-FLICK, -20], [1, 0])
  const armed = useRef('')
  const three = q.a.length === 3
  const opts = q.a as readonly string[]
  const label = (a: string) => tasteLabel(lang, q.k + '_' + a)
  const onDrag = (_: unknown, i: PanInfo) => {
    const k = i.offset.x < -FLICK ? 'l' : i.offset.x > FLICK ? 'r' : three && i.offset.y < -FLICK ? 'u' : ''
    if (k && k !== armed.current) buzz(6)
    armed.current = k
  }
  const onEnd = (_: unknown, i: PanInfo) => {
    armed.current = ''
    const l = i.offset.x < -FLICK || i.velocity.x < -700; const r = i.offset.x > FLICK || i.velocity.x > 700
    const u = three && (i.offset.y < -FLICK || i.velocity.y < -700)
    if (l) onAnswer(opts[0], { x: -1, y: 0 })
    else if (r) onAnswer(opts[opts.length - 1], { x: 1, y: 0 })
    else if (u) onAnswer(opts[1], { x: 0, y: -1 })
  }
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); onAnswer(opts[0], { x: -1, y: 0 }) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); onAnswer(opts[opts.length - 1], { x: 1, y: 0 }) }
    else if (three && e.key === 'ArrowUp') { e.preventDefault(); onAnswer(opts[1], { x: 0, y: -1 }) }
  }
  return (
    <motion.div tabIndex={0} onKeyDown={key} role="group" aria-label={tasteLabel(lang, 'q_' + q.k)}
      className="absolute inset-0 z-10 flex cursor-grab touch-none flex-col rounded-3xl bg-ink-900 p-5 text-sand-50 shadow-[0_22px_40px_-20px_rgba(0,0,0,.7)] outline-none focus-visible:ring-4 focus-visible:ring-marigold-500/60 active:cursor-grabbing"
      style={{ x, y, rotate }}
      drag={reduce ? false : three ? true : 'x'} dragSnapToOrigin dragElastic={0.9} onDrag={onDrag} onDragEnd={onEnd}
      variants={{ exit: (d: Dir) => (reduce ? { opacity: 0, transition: { duration: 0.15 } } : { x: d.x * 460, y: d.y * 420 + (d.x ? 40 : 0), rotate: d.x * 26, opacity: 0, transition: { duration: 0.42, ease: [0.4, 0, 0.6, 1] } }) }}
      initial={reduce ? { opacity: 0 } : { scale: 0.95, y: 12, opacity: 0.6 }} animate={{ scale: 1, y: 0, opacity: 1, transition: { duration: 0.35, ease: EASE } }} exit="exit">
      {/* the answer you are leaning towards lights up at the edge */}
      <motion.span aria-hidden style={{ opacity: leftOn }} className="pointer-events-none absolute left-4 top-4 rotate-[-8deg] rounded-lg border-2 border-marigold-500 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wider text-marigold-500">{label(opts[0])}</motion.span>
      <motion.span aria-hidden style={{ opacity: rightOn }} className="pointer-events-none absolute right-4 top-4 rotate-[8deg] rounded-lg border-2 border-marigold-500 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wider text-marigold-500">{label(opts[opts.length - 1])}</motion.span>
      {three && <motion.span aria-hidden style={{ opacity: upOn }} className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-lg border-2 border-marigold-500 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wider text-marigold-500">{label(opts[1])}</motion.span>}
      <p className="mt-9 font-display text-[26px] leading-tight">{tasteLabel(lang, 'q_' + q.k)}</p>
      <div className="flex-1" />
      <div className={`grid gap-2 ${three ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {opts.map((a, i) => { const sel = picked === a; const Icon = i === 0 ? ArrowLeft : i === opts.length - 1 ? ArrowRight : ArrowUp; return (
          <button key={a} type="button" onClick={() => onAnswer(a, i === 0 ? { x: -1, y: 0 } : i === opts.length - 1 ? { x: 1, y: 0 } : { x: 0, y: -1 })}
            className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-2.5 text-center text-[13px] font-extrabold leading-tight transition active:scale-95 ${sel ? 'bg-marigold-500 text-ink-900' : 'bg-white/10 text-white'}`}>
            <Icon className="size-3.5 opacity-60" />{label(a)}
          </button>) })}
      </div>
      <p className="mt-2.5 text-center text-[11px] font-semibold text-white/45">{hint}</p>
    </motion.div>
  )
}
