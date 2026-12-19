import { useT } from '../lib/i18n'
import { sb } from '../lib/supabase'
import { useAuth } from '../lib/auth'
export function LangSwitch({ className = '' }: { className?: string }) {
  const { lang, setLang } = useT()
  const { me } = useAuth()
  const flip = () => {
    const l = lang === 'en' ? 'hi' : 'en'
    setLang(l)
    if (me) sb.from('sn_profiles').update({ lang: l }).eq('id', me.profile.id).then(() => {})
  }
  return <button onClick={flip} className={`rounded-full border hairline px-3 py-1.5 text-sm font-semibold ${className}`} aria-label="Switch language">{lang === 'en' ? 'हिन्दी' : 'English'}</button>
}
