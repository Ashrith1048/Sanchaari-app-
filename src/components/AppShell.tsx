import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, Compass, Home, MessageCircle, Plus, Settings, Ticket, User, Bookmark } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { Logo } from './Logo'
import { Avatar } from './ui'
import { LangSwitch } from './LangSwitch'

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
  const hideNav = /^\/app\/(room|m\/|checkout)/.test(loc.pathname)
  const items = [
    { to: '/app', icon: Home, label: t('nav_home'), end: true },
    { to: '/app/explore', icon: Compass, label: t('nav_explore') },
    { to: '/app/create', icon: Plus, label: t('nav_create'), center: true },
    { to: '/app/trips', icon: Ticket, label: t('nav_trips') },
    { to: me ? `/app/u/${me.profile.handle}` : '/app/login', icon: User, label: t('nav_profile') },
  ]
  const side = [
    ...items.slice(0, 2),
    { to: '/app/messages', icon: MessageCircle, label: t('nav_messages'), badge: me?.dm_unread },
    { to: '/app/alerts', icon: Bell, label: t('nav_alerts'), badge: me?.unread },
    items[3], { to: '/app/saved', icon: Bookmark, label: t('nav_saved') }, items[4],
    { to: '/app/settings', icon: Settings, label: t('nav_settings') },
  ]
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r hairline px-4 py-6 lg:flex">
        <NavLink to="/app" className="px-3"><Logo /></NavLink>
        <nav className="mt-8 flex flex-col gap-1">
          {side.map((i) => (
            <NavLink key={i.to + i.label} to={i.to} end={'end' in i ? i.end : false} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${isActive ? 'bg-teal-50 text-teal-900 dark:bg-night-800 dark:text-teal-500' : 'hover:bg-sand-100 dark:hover:bg-night-800'}`}>
              <i.icon className="size-5" />{i.label}
              {!!('badge' in i && i.badge) && <span className="ml-auto rounded-full bg-marigold-500 px-2 text-xs font-bold text-ink-900">{i.badge}</span>}
            </NavLink>
          ))}
        </nav>
        <NavLink to="/app/create" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-teal-800 py-3 font-semibold text-white dark:bg-teal-500 dark:text-night-950"><Plus className="size-5" />{t('nav_create')}</NavLink>
        <div className="mt-auto flex items-center gap-3 px-2">
          {me ? <><Avatar url={me.profile.avatar_url} name={me.profile.name || me.profile.handle} size={36} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{me.profile.name}</div><div className="muted truncate text-xs">@{me.profile.handle}</div></div></> : <span className="flex-1" />}
          <LangSwitch />
        </div>
      </aside>
      <main className={`min-w-0 flex-1 ${hideNav ? '' : 'pb-20 lg:pb-0'}`}><Outlet /></main>
      {!hideNav && (
        <nav className="safe-b fixed inset-x-0 bottom-0 z-40 border-t hairline bg-sand-50/95 backdrop-blur dark:bg-night-950/95 lg:hidden" aria-label="Main">
          <div className="mx-auto flex h-16 max-w-lg items-center justify-around">
            {items.map((i) => i.center ? (
              <NavLink key={i.to} to={i.to} aria-label={i.label} className="grid size-12 place-items-center rounded-2xl bg-teal-800 text-white shadow-md shadow-teal-900/20 dark:bg-teal-500 dark:text-night-950"><Plus className="size-6" /></NavLink>
            ) : (
              <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `flex w-16 flex-col items-center gap-0.5 text-[11px] font-medium ${isActive ? 'text-teal-800 dark:text-teal-500' : 'text-ink-500 dark:text-sand-200/60'}`}>
                <i.icon className="size-6" />{i.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
