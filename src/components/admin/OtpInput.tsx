import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'

/**
 * Six separate boxes for an emailed one-time code. Typing moves to the next box, Backspace goes back,
 * and pasting the whole code (or letting the phone autofill it) fills every box at once.
 * onComplete fires once all boxes are filled, so the form can submit without an extra tap.
 */
export function OtpInput({ value, onChange, onComplete, length = 6, error, autoFocus = true, label }: {
  value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; length?: number; error?: boolean; autoFocus?: boolean; label: string
}) {
  const reduce = useReducedMotion()
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, i) => value[i] ?? '')
  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus()

  const commit = (next: string) => {
    const v = next.replace(/\D/g, '').slice(0, length)
    onChange(v)
    if (v.length === length) onComplete?.(v)
    return v
  }
  const put = (i: number, raw: string) => {
    let d = raw.replace(/\D/g, '')
    if (!d) return
    // typing into a box that already holds a digit: keep only the new digit
    if (d.length === 2 && digits[i] && d.includes(digits[i])) d = d[0] === digits[i] ? d[1] : d[0]
    if (d.length > 1) { const v = commit(d); focus(v.length); return } // autofill or fast typing
    const arr = digits.slice(); arr[i] = d
    const v = commit(arr.join('').slice(0, length))
    focus(Math.min(i + 1, v.length))
  }
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      e.preventDefault()
      // the code is one string with no gaps, so removing a digit closes the gap
      if (digits[i]) { onChange(value.slice(0, i) + value.slice(i + 1)); return }
      if (i > 0) { onChange(value.slice(0, i - 1) + value.slice(i)); focus(i - 1) }
    } else if (e.key === 'ArrowLeft') { e.preventDefault(); focus(i - 1) }
    else if (e.key === 'ArrowRight') { e.preventDefault(); focus(i + 1) }
  }
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const v = commit(e.clipboardData.getData('text'))
    focus(v.length)
  }

  return (
    <div role="group" aria-label={label}>
      <motion.div className="flex justify-between gap-2" animate={error && !reduce ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
        {digits.map((d, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el }} value={d} autoFocus={autoFocus && i === 0}
            inputMode="numeric" pattern="[0-9]*" maxLength={length} autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`${label} ${i + 1}`}
            onChange={(e) => put(i, e.target.value)} onKeyDown={(e) => onKey(i, e)} onPaste={onPaste}
            onFocus={(e) => { if (i > value.length) { focus(value.length); return } e.target.select() }}
            className={`h-14 w-full min-w-0 rounded-2xl border bg-white text-center font-display text-[24px] tabular-nums outline-none transition focus:ring-4 dark:bg-night-800 ${error ? 'border-red-500 focus:ring-red-500/20' : d ? 'border-ink-900 dark:border-marigold-500' : 'border-sand-200 dark:border-white/10'} focus:border-teal-600 focus:ring-teal-600/15 dark:focus:border-marigold-400 dark:focus:ring-marigold-400/15`} />
        ))}
      </motion.div>
    </div>
  )
}
