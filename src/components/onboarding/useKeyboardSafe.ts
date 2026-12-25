import { useEffect, useState } from 'react'

/**
 * Keeps inputs clear of the phone keyboard. Returns how many pixels the keyboard covers, so the
 * page can pad its bottom, and scrolls a focused field to the middle of what is still visible.
 */
export function useKeyboardSafe() {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    const measure = () => { if (!vv) return; setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))) }
    let tm = 0
    const focus = (e: FocusEvent) => {
      const el = e.target as HTMLElement | null
      if (!el || !el.matches?.('input:not([type=checkbox]),textarea')) return
      window.clearTimeout(tm)
      // wait for the keyboard to finish sliding up before measuring where the field sits
      tm = window.setTimeout(() => el.scrollIntoView({ block: el.getAttribute('role') === 'combobox' ? 'start' : 'center', behavior: 'smooth' }), 320)
    }
    vv?.addEventListener('resize', measure); vv?.addEventListener('scroll', measure)
    document.addEventListener('focusin', focus)
    measure()
    return () => { vv?.removeEventListener('resize', measure); vv?.removeEventListener('scroll', measure); document.removeEventListener('focusin', focus); window.clearTimeout(tm) }
  }, [])
  return inset
}
