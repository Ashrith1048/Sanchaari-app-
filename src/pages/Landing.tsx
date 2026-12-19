import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Users, CalendarDays, Sparkles, ArrowRight } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { img, photoCredit, todayIST } from '../lib/format'
import { Logo } from '../components/Logo'
import { LangSwitch } from '../components/LangSwitch'
import { TripCard } from '../components/cards'

const HERO = { url: 'https://images.pexels.com/photos/30121290/pexels-photo-30121290.jpeg', credit: '', link: 'https://www.pexels.com/photo/scenic-tea-plantation-hills-in-munnar-30121290/', place: 'Munnar' }

export default function Landing() {
  const { t, lang } = useT()
  const [trips, setTrips] = useState<Trip[]>([]); const [counts, setCounts] = useState<Record<string, Counts>>({})
  useEffect(() => { sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', todayIST()).order('start_date').limit(6).then(async ({ data }) => { const l = (data ?? []) as Trip[]; setTrips(l); setCounts(await seatCounts(l.map((x) => x.id))) }) }, [])
  const feats = [
    { icon: CalendarDays, h: t('land_h1'), p: t('land_p1') },
    { icon: Users, h: t('land_h2'), p: t('land_p2') },
    { icon: ShieldCheck, h: t('land_h3'), p: t('land_p3') },
  ]
  return (
    <div className="min-h-dvh">
      <section className="relative min-h-[88dvh] overflow-hidden">
        <img src={img(HERO.url, 1920)} alt="" className="absolute inset-0 size-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-gradient-to-b from-teal-950/60 via-teal-950/30 to-teal-950/85" />
        <header className="safe-t relative z-10 mx-auto flex max-w-6xl items-center justify-between p-4">
          <Logo light />
          <div className="flex items-center gap-2"><LangSwitch className="border-white/40 text-white" /><Link to="/app/login" className="rounded-full px-4 py-2 text-sm font-semibold text-white hover:bg-white/10">{t('land_login')}</Link></div>
        </header>
        <div className="relative z-10 mx-auto flex max-w-6xl flex-col px-5 pt-[14vh] text-white">
          <p className="text-sm font-semibold uppercase tracking-[.2em] text-marigold-400">Sanchaari</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-7xl">{t('tagline')}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/85">{t('land_sub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/app/login" className="inline-flex h-12 items-center gap-2 rounded-xl bg-marigold-500 px-6 font-bold text-ink-900 hover:bg-marigold-400">{t('land_cta')}<ArrowRight className="size-4" /></Link>
            <Link to="/app" className="inline-flex h-12 items-center rounded-xl border border-white/40 px-6 font-semibold text-white backdrop-blur hover:bg-white/10">{t('land_look')}</Link>
          </div>
          <p className="mt-6 text-sm text-white/75">{t('land_cities')}</p>
        </div>
        <a href={HERO.link} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-4 z-10 text-[11px] text-white/70">{HERO.place} · {photoCredit(HERO.credit, lang === 'hi')}</a>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-16 md:grid-cols-3">
        {feats.map((f) => <div key={f.h} className="card p-6"><f.icon className="size-7 text-teal-700" /><h2 className="mt-4 font-display text-xl font-semibold leading-snug">{f.h}</h2><p className="muted mt-2">{f.p}</p></div>)}
      </section>

      {trips.length > 0 && <section className="mx-auto max-w-6xl px-5 pb-16">
        <div className="flex items-end justify-between"><h2 className="font-display text-3xl font-semibold">{t('upcoming_trips')}</h2><Link to="/app/explore" className="font-semibold text-teal-800 dark:text-teal-500">{t('see_all')}</Link></div>
        <p className="muted mt-1 text-sm">{t('land_sample_note')}</p>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} />)}</div>
      </section>}

      <section className="bg-teal-900 py-16 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 md:flex-row md:items-center md:justify-between">
          <div><Sparkles className="size-7 text-marigold-400" /><h2 className="mt-3 font-display text-3xl font-semibold">{t('land_host')}</h2><p className="mt-2 max-w-xl text-white/80">{t('land_host_p')}</p></div>
          <Link to="/host/login" className="inline-flex h-12 items-center rounded-xl bg-marigold-500 px-6 font-bold text-ink-900">{t('auth_title_host')}</Link>
        </div>
      </section>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm">
        <Logo /><div className="muted flex gap-4"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/credits">Photo credits</Link></div>
      </footer>
    </div>
  )
}
