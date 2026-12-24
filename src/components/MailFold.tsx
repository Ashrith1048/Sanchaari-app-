import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check } from 'lucide-react'
import { LogoMark } from './Logo'

type Stage = 'show' | 'fold' | 'tuck' | 'seal' | 'fly' | 'sent'
const AT: [Stage, number][] = [['fold', 260], ['tuck', 820], ['seal', 1250], ['fly', 1700], ['sent', 2150]]
const SPRING = { type: 'spring' as const, stiffness: 260, damping: 26 }
const PAPER = '#f4f1ea'

/**
 * Shown the moment a sign-in code is sent: a letter with their email folds in three,
 * slips into an airmail envelope, gets the traveller seal and flies off. Silent on purpose.
 */
export function MailFold({ email, onDone, label = 'Code sent to', hold }: { email: string; onDone: () => void; label?: string; hold?: string }) {
  const reduce = useReducedMotion()
  const [s, setS] = useState<Stage>('show')
  useEffect(() => {
    if (hold) { const at = AT.find(([st]) => st === hold); if (at) setS(at[0]); return }
    if (reduce) { onDone(); return }
    const ts = AT.map(([st, ms]) => setTimeout(() => { setS(st); if (st === 'seal') try { navigator.vibrate?.(12) } catch { /* ignore */ } }, ms))
    ts.push(setTimeout(onDone, 2900))
    return () => ts.forEach(clearTimeout)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const past = (x: Stage) => AT.findIndex(([st]) => st === s) >= AT.findIndex(([st]) => st === x)
  const folded = past('fold'), tucked = past('tuck'), sealed = past('seal'), flying = past('fly')

  return (
    <div className="relative mx-auto h-[250px] w-full max-w-[300px] select-none overflow-hidden [perspective:900px]" aria-live="polite">
      <span className="sr-only">{label} {email}</span>
      <motion.div className="absolute inset-0" animate={flying ? { x: 190, y: -150, rotate: -16, scale: 0.45, opacity: 0 } : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }}
        transition={flying ? { duration: 0.55, ease: [0.5, 0, 0.75, 0] } : SPRING}>
        {/* speed lines as it leaves */}
        {flying && [0, 1, 2].map((k) => <motion.span key={k} className="absolute h-0.5 rounded-full bg-marigold-400" style={{ left: 40 - k * 14, top: 150 + k * 16, width: 50 }} initial={{ opacity: 0, x: 0 }} animate={{ opacity: [0, 1, 0], x: -60 }} transition={{ duration: 0.45, delay: k * 0.05 }} />)}

        {/* envelope back */}
        <div className="absolute inset-x-[10px] bottom-0 h-[140px] overflow-hidden rounded-xl bg-[#1e1b14] shadow-[0_24px_40px_-18px_rgba(0,0,0,.8)]"
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, #FFC400 0 10px, transparent 10px 20px, #F4F1EA 20px 30px, transparent 30px 40px)', backgroundSize: '100% 100%' }}>
          <div className="absolute inset-[6px] rounded-lg bg-[#1e1b14]" />
        </div>
        {/* flap, open behind the letter, then closes over it */}
        <motion.div className="absolute inset-x-[10px] h-[84px] origin-top" style={{ bottom: 56, zIndex: sealed ? 40 : 1 }}
          initial={{ rotateX: 180 }} animate={{ rotateX: sealed ? 0 : 180 }} transition={{ duration: 0.42, ease: [0.3, 0, 0.2, 1] }}>
          <div className="absolute inset-0 bg-[#2a261d] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
          <div className="absolute inset-[3px] bg-[#252119] [clip-path:polygon(0_0,100%_0,50%_100%)]" />
        </motion.div>

        {/* the letter: three panels that fold into one */}
        <motion.div className="absolute left-1/2 z-10 w-[200px] -translate-x-1/2 [transform-style:preserve-3d]" style={{ top: 34 }}
          animate={{ y: tucked ? 110 : 0, scale: tucked ? 0.94 : 1 }} transition={SPRING}>
          <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={SPRING} className="[transform-style:preserve-3d]">
            <Panel fold={folded} side="top" />
            <div className="relative h-[52px] px-4 py-2" style={{ background: PAPER }}>
              <div className="text-[10px] font-bold uppercase tracking-[.18em] text-ink-500">Your sign-in code</div>
              <div className="truncate text-[13px] font-semibold text-ink-900">{email}</div>
            </div>
            <Panel fold={folded} side="bottom" />
          </motion.div>
        </motion.div>

        {/* envelope front pocket, drawn over the letter so it sits inside */}
        <div className="absolute inset-x-[10px] bottom-0 z-20 h-[140px] rounded-xl [clip-path:polygon(0_0,50%_58%,100%_0,100%_100%,0_100%)]"
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, #FFC400 0 10px, transparent 10px 20px, #F4F1EA 20px 30px, transparent 30px 40px)' }}>
          <div className="absolute inset-[6px] rounded-lg bg-[#16140f] [clip-path:polygon(0_0,50%_58%,100%_0,100%_100%,0_100%)]" />
          <div className="absolute bottom-4 left-5 text-[9px] font-bold uppercase tracking-[.3em] text-white/40">Par avion · Sanchaari</div>
        </div>

        {/* traveller seal */}
        <motion.div className="absolute left-1/2 z-50 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-marigold-500 shadow-[0_6px_14px_-4px_rgba(0,0,0,.6)] ring-4 ring-marigold-500/30" style={{ bottom: 128 }}
          initial={{ scale: 0, rotate: -30 }} animate={sealed ? { scale: [0, 1.35, 1], rotate: 0 } : { scale: 0 }} transition={{ duration: 0.4, delay: sealed ? 0.3 : 0 }}>
          <LogoMark size={26} tone="dark" />
        </motion.div>
      </motion.div>

      {/* confirmation once it has flown */}
      <motion.div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center" initial={{ opacity: 0, y: 12 }} animate={past('sent') ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }} transition={SPRING}>
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-marigold-500 text-ink-900"><Check className="size-6" strokeWidth={3} /></div>
        <p className="mt-3 text-sm font-semibold">{label}</p>
        <p className="muted truncate px-4 text-sm">{email}</p>
      </motion.div>
    </div>
  )
}

function Panel({ fold, side }: { fold: boolean; side: 'top' | 'bottom' }) {
  const top = side === 'top'
  return (
    <motion.div className={`relative h-[52px] [transform-style:preserve-3d] ${top ? 'origin-bottom' : 'origin-top'}`}
      initial={false} animate={{ rotateX: fold ? (top ? -178 : 178) : 0 }}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1], delay: fold && !top ? 0.22 : 0 }}>
      <div className={`absolute inset-0 px-4 ${top ? 'rounded-t-md pt-3' : 'rounded-b-md pt-1.5'} [backface-visibility:hidden]`} style={{ background: PAPER }}>
        {[0, 1, 2].map((k) => <div key={k} className="mb-2 h-1.5 rounded-full bg-ink-900/10" style={{ width: `${80 - k * 18}%` }} />)}
      </div>
      <div className={`absolute inset-0 ${top ? 'rounded-t-md' : 'rounded-b-md'} bg-[#e4dccb] [backface-visibility:hidden] [transform:rotateX(180deg)]`} />
    </motion.div>
  )
}
