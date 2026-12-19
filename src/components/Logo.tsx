export function Logo({ light, compact }: { light?: boolean; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden><rect width="64" height="64" rx="18" fill="#0A5A61" /><path d="M13 41c8-15 14-21 19-21s11 6 19 21" fill="none" stroke="#F6B23E" strokeWidth="5" strokeLinecap="round" /><circle cx="32" cy="20" r="5" fill="#FAF6EF" /></svg>
      {!compact && <span className={`font-display text-[26px] leading-none ${light ? 'text-white' : 'text-ink-900 dark:text-sand-50'}`}>Sanchaari</span>}
    </span>
  )
}
