export type ThemePref = 'light' | 'dark' | 'system'
// Dark is the signature look, so it is the default until someone picks otherwise.
export function getTheme(): ThemePref { return (localStorage.getItem('sn-theme') as ThemePref) || 'dark' }
export function applyTheme(p: ThemePref) {
  localStorage.setItem('sn-theme', p)
  const dark = p === 'dark' || (p === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#12110c' : '#f4f1ea')
}
