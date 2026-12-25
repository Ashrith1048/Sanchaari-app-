import { useEffect, useRef, useState } from 'react'
import { MapPin, X } from 'lucide-react'
import { loadCities, searchCities, type City } from '../lib/cities'
import { useT } from '../lib/i18n'

/** Bold the part of a city name that matches what was typed. */
function Match({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<mark className="bg-transparent font-extrabold text-current underline decoration-marigold-500 decoration-2 underline-offset-2">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
}

/** A text field that suggests Indian cities after two letters. Works with the keyboard and touch. */
export function CityInput({ value, onChange, placeholder, id, className = '', onPick, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder?: string; id?: string; className?: string; onPick?: (c: City) => void; autoFocus?: boolean
}) {
  const { t } = useT()
  const [all, setAll] = useState<City[]>([])
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const ul = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { loadCities().then(setAll).catch(() => {}) }, [])
  useEffect(() => {
    const close = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    addEventListener('pointerdown', close); return () => removeEventListener('pointerdown', close)
  }, [])
  const q = value.trim()
  const list = open ? searchCities(all, value) : []
  const pick = (c: City) => { onChange(c.name); onPick?.(c); setOpen(false) }
  const listId = (id ?? 'city') + '-list'
  const optId = (i: number) => `${listId}-${i}`
  // keep the highlighted city in view when moving with the arrow keys
  useEffect(() => { ul.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' }) }, [hi])
  const showList = open && q.length >= 2
  return (
    <div ref={box} className={`relative ${className}`}>
      <div className="relative">
      <input ref={input} id={id} className="field pr-10" value={value} placeholder={placeholder} autoComplete="off" autoFocus={autoFocus} enterKeyHint="search" spellCheck={false}
        role="combobox" aria-expanded={showList && list.length > 0} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={showList && list.length ? optId(hi) : undefined}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHi(0) }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); return }
          if (e.key === 'Tab') { setOpen(false); return }
          if (!list.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          else if (e.key === 'Enter') { e.preventDefault(); pick(list[Math.min(hi, list.length - 1)]) }
        }} />
      {value && <button type="button" aria-label={t('ob_city_clear')} onClick={() => { onChange(''); setOpen(true); input.current?.focus() }}
        className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full opacity-60 transition hover:opacity-100 active:scale-90"><X className="size-4" /></button>}
      </div>
      {open && q.length === 1 && <p className="absolute inset-x-0 top-full z-40 mt-1.5 rounded-xl border hairline bg-sand-50 px-3 py-2 text-[12px] font-semibold text-ink-500 shadow-lg dark:bg-night-900 dark:text-white/60">{t('ob_city_more')}</p>}
      {showList && (
        <ul ref={ul} id={listId} role="listbox" className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-72 overflow-y-auto overscroll-contain rounded-2xl border hairline bg-sand-50 p-1.5 text-ink-900 shadow-2xl dark:bg-night-900 dark:text-sand-50">
          {list.length === 0 ? <li className="muted px-3 py-2.5 text-sm">{all.length ? t('city_none') : '…'}</li> : list.map((c, i) => (
            <li key={c.name + c.state} id={optId(i)} data-i={i} role="option" aria-selected={i === hi}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setHi(i)} onClick={() => pick(c)}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${i === hi ? 'bg-black/[.05] dark:bg-white/[.07]' : ''}`}>
                <MapPin className="size-4 shrink-0 opacity-60" /><span className="font-semibold"><Match text={c.name} q={q} /></span><span className="muted truncate text-sm">{c.state}</span>
              </button>
            </li>))}
        </ul>
      )}
    </div>
  )
}
