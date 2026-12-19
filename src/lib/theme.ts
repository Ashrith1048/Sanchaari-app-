export type ThemePref = 'light' | 'dark' | 'system'
export function getTheme(): ThemePref { return (localStorage.getItem('sn-theme') as ThemePref) || 'system' }
export function applyTheme(p: ThemePref) {
  if (p === 'system') localStorage.removeItem('sn-theme'); else localStorage.setItem('sn-theme', p)
  const dark = p === 'dark' || (p === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
