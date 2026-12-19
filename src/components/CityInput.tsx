import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { loadCities, searchCities, type City } from '../lib/cities'
import { useT } from '../lib/i18n'

/** A text field that suggests Indian cities after two letters. Works with the keyboard and touch. */
export function CityInput({ value, onChange, placeholder, id, className = '', onPick, autoFocus }: {
  value: string; onChange: (v: string) => void; placeholder?: string; id?: string; className?: string; onPick?: (c: City) => void; autoFocus?: boolean
}) {
  const { t } = useT()
  const [all, setAll] = useState<City[]>([])
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { loadCities().then(setAll).catch(() => {}) }, [])
  useEffect(() => {
    const close = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    addEventListener('pointerdown', close); return () => removeEventListener('pointerdown', close)
  }, [])
  const list = open ? searchCities(all, value) : []
  const pick = (c: City) => { onChange(c.name); onPick?.(c); setOpen(false) }
  const listId = (id ?? 'city') + '-list'
  return (
    <div ref={box} className={`relative ${className}`}>
      <input id={id} className="field" value={value} placeholder={placeholder} autoComplete="off" autoFocus={autoFocus}
        role="combobox" aria-expanded={list.length > 0} aria-controls={listId} aria-autocomplete="list"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHi(0) }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!list.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, list.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
          else if (e.key === 'Enter') { e.preventDefault(); pick(list[hi]) }
          else if (e.key === 'Escape') setOpen(false)
        }} />
      {open && value.trim().length >= 2 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border hairline bg-sand-50 p-1.5 text-ink-900 shadow-2xl dark:bg-night-900 dark:text-sand-50">
          {list.length === 0 ? <li className="muted px-3 py-2.5 text-sm">{all.length ? t('city_none') : '…'}</li> : list.map((c, i) => (
            <li key={c.name + c.state} role="option" aria-selected={i === hi}>
              <button type="button" onMouseEnter={() => setHi(i)} onClick={() => pick(c)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition ${i === hi ? 'bg-black/[.05] dark:bg-white/[.07]' : ''}`}>
                <MapPin className="size-4 shrink-0 opacity-60" /><span className="font-semibold">{c.name}</span><span className="muted truncate text-sm">{c.state}</span>
              </button>
            </li>))}
        </ul>
      )}
    </div>
  )
}
