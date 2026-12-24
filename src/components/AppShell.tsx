import { Navigate, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Bell, Compass, Home, MessageCircle, Plus, Settings, Ticket, User, Bookmark, Map as MapIcon, TrainFront } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Logo } from './Logo'
import { Avatar } from './ui'
import { LangSwitch } from './LangSwitch'
import { motion, useReducedMotion } from 'motion/react'
import { REFRESH_EVENT } from './PullToRefresh'

export function useGuestGate() {
  const { me } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  return (): boolean => {
    if (me) return true
    nav('/app/login', { state: { from: loc.pathname } })
    return false
  }
}

export function AppShell() {
  const { t } = useT()
  const { me } = useAuth()
  const loc = useLocation()
  const navType = useNavigationType()
  const reduce = useReducedMotion()
  // A new screen starts at the top; going back keeps where you were.
  useEffect(() => { if (navType !== 'POP') scrollTo(0, 0) }, [loc.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  const hideNav = /^\/app\/(room|m\/|checkout|trip\/|map)/.test(loc.pathname)
  const tucked = useTuck(loc.pathname)
  // New travellers get their passport (onboarding) before anything else.
  if (me && me.profile.account_type === 'traveller' && !me.profile.onboarded_at && !me.profile.is_sample) return <Navigate to="/app/passport" replace />
  const items = [
    { to: '/app', icon: Home, label: t('nav_home'), end: true },
    { to: '/app/explore', icon: Compass, label: t('nav_explore') },
    { to: '/app/create', icon: Plus, label: t('nav_create'), center: true },
    { to: '/app/trips', icon: Ticket, label: t('nav_trips') },
    { to: me ? `/app/u/${me.profile.handle}` : '/app/login', icon: User, label: t('nav_profile') },
  ]
  const side = [
    ...items.slice(0, 2),
    { to: '/app/map', icon: MapIcon, label: t('nav_map') },
    { to: '/app/connect', icon: TrainFront, label: t('nav_connect') },
    { to: '/app/messages', icon: MessageCircle, label: t('nav_messages'), badge: me?.dm_unread },
    { to: '/app/alerts', icon: Bell, label: t('nav_alerts'), badge: me?.unread },
    items[3], { to: '/app/saved', icon: Bookmark, label: t('nav_saved') }, items[4],
    { to: '/app/settings', icon: Settings, label: t('nav_settings') },
  ]
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r hairline px-5 py-7 lg:flex">
        <div className="px-3"><Logo /></div>
        <nav className="mt-8 flex flex-col gap-1">
          {side.map((i) => (
            <NavLink key={i.to + i.label} to={i.to} end={'end' in i ? i.end : false} onClick={(e) => { if (i.to === '/app' && loc.pathname === '/app') { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); dispatchEvent(new Event(REFRESH_EVENT)) } }} className={({ isActive }) => `flex items-center gap-3.5 rounded-2xl px-3.5 py-3 text-[15px] font-semibold transition ${isActive ? 'bg-ink-900 text-sand-50 dark:bg-white/[.08] dark:text-white' : 'text-ink-700 hover:bg-sand-100 dark:text-sand-100/65 dark:hover:bg-white/[.04] dark:hover:text-white'}`}>
              <i.icon className="size-5" />{i.label}
              {!!('badge' in i && i.badge) && <span className="ml-auto rounded-full bg-marigold-500 px-2 text-xs font-bold text-ink-900">{i.badge}</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/app/create" className="plunk mt-5 flex items-center justify-center gap-2 rounded-xl bg-marigold-500 py-3.5 font-bold text-ink-900"><Plus className="size-5" />{t('nav_create')}</NavLink>
        <div className="mt-auto flex items-center gap-3 px-2">
          {me ? <><Avatar url={me.profile.avatar_url} name={me.profile.name || me.profile.handle} size={36} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{me.profile.name}</div><div className="muted truncate text-xs">@{me.profile.handle}</div></div></> : <span className="flex-1" />}
          <LangSwitch />
        </div>
      </aside>
      <main className={`min-w-0 flex-1 ${hideNav ? '' : 'pb-32 lg:pb-0'}`}>
        {/* Screens slide in from the side you are going: from the right going forward, from the left going back. */}
        <motion.div key={loc.pathname} initial={reduce ? false : { opacity: 0, x: navType === 'POP' ? -28 : 28, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 30, mass: 0.85 }} style={{ originY: 0 }}>
          <Outlet />
        </motion.div>
      </main>
      {!hideNav && (
        <nav className="safe-b pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-3 lg:hidden" aria-label="Main">
          <motion.div animate={{ y: tucked ? 110 : 0, opacity: tucked ? 0.6 : 1, scale: tucked ? 0.94 : 1 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }} className="pointer-events-auto mx-auto flex h-[68px] max-w-md items-center justify-around rounded-[28px] border border-black/5 bg-white/75 px-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,.35)] backdrop-blur-2xl dark:border-white/10 dark:bg-night-800/70">
            {items.map((i) => i.center ? (
              <NavLink key={i.to} to={i.to} aria-label={i.label} className="plunk grid size-12 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><Plus className="size-6" strokeWidth={2.5} /></NavLink>
            ) : (
              <NavLink key={i.to} to={i.to} end={i.end} onClick={(e) => {
                // A second tap on Home scrolls to the top and loads new posts.
                if (i.to === '/app' && loc.pathname === '/app') { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); dispatchEvent(new Event(REFRESH_EVENT)); try { navigator.vibrate?.(6) } catch { /* ignore */ } }
                else if (loc.pathname === i.to) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }) }
              }} className={({ isActive }) => `relative flex h-14 w-14 flex-col items-center justify-center gap-1 text-[10px] font-bold tracking-wide transition active:scale-90 ${isActive ? 'text-ink-900 dark:text-white' : 'text-ink-500 dark:text-sand-100/45'}`}>
                {({ isActive }) => <>
                  {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-black/[.05] dark:bg-white/[.08]" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <motion.span className="relative" animate={isActive && !reduce ? { y: [0, -4, 0], scale: [1, 1.12, 1] } : { y: 0, scale: 1 }} transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}><i.icon className="size-[22px]" strokeWidth={isActive ? 2.4 : 1.8} /></motion.span><span className="relative">{i.label}</span>
                </>}
              </NavLink>
            ))}
          </motion.div>
        </nav>
      )}
    </div>
  )
}

/** The floating nav slips away while you scroll down to read, and comes back the moment you scroll up. */
function useTuck(path: string) {
  const [tucked, setTucked] = useState(false)
  useEffect(() => {
    setTucked(false)
    let last = scrollY, acc = 0
    const on = () => {
      const y = scrollY, d = y - last; last = y
      if (y < 120) { acc = 0; setTucked(false); return }
      acc = Math.sign(d) === Math.sign(acc) ? acc + d : d
      if (acc > 40) setTucked(true); else if (acc < -24) setTucked(false)
    }
    addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on)
  }, [path])
  return tucked
}
