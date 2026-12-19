import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { sb, type Me } from './supabase'

type Ctx = { session: Session | null; me: Me | null; loading: boolean; refresh: () => Promise<Me | null>; signOut: () => Promise<void> }
const AuthCtx = createContext<Ctx>({ session: null, me: null, loading: true, refresh: async () => null, signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    const { data: s } = await sb.auth.getSession()
    if (!s.session) { setMe(null); return null }
    let { data } = await sb.rpc('sn_me')
    if (!data) {
      // older account from before this app: make a traveller profile on first login
      await sb.rpc('sn_ensure_profile', { p_name: (s.session.user.user_metadata?.name as string) ?? '' })
      data = (await sb.rpc('sn_me')).data
    }
    setMe((data as Me) ?? null)
    return (data as Me) ?? null
  }, [])

  useEffect(() => {
    sb.auth.getSession().then(async ({ data }) => {
      setSession(data.session)
      if (data.session) await refresh()
      setLoading(false)
    })
    const { data: sub } = sb.auth.onAuthStateChange((ev, s) => {
      setSession(s)
      if (ev === 'SIGNED_OUT') setMe(null)
      if (ev === 'SIGNED_IN' || ev === 'USER_UPDATED') setTimeout(() => { refresh() }, 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [refresh])

  const signOut = async () => { await sb.auth.signOut(); setMe(null) }
  return <AuthCtx.Provider value={{ session, me, loading, refresh, signOut }}>{children}</AuthCtx.Provider>
}
export const useAuth = () => useContext(AuthCtx)
