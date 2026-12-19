export function Logo({ light }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden><rect width="64" height="64" rx="16" fill="#0B5F66" /><path d="M14 40c8-14 14-20 18-20s10 6 18 20" fill="none" stroke="#F2A93B" strokeWidth="5" strokeLinecap="round" /><circle cx="32" cy="20" r="5" fill="#FBF7F0" /></svg>
      <span className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : 'text-teal-900 dark:text-sand-50'}`}>Sanchaari</span>
    </span>
  )
}
