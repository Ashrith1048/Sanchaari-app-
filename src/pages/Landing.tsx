import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useTransform, useScroll, useReducedMotion, animate, AnimatePresence, type PanInfo } from 'motion/react'
import { ArrowRight, MapPin, Users, ShieldAlert, TrainFront, BookOpen, Map as MapIcon, Sparkles, Ticket, CalendarDays, Hand } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { fmtDateTime, fmtRange, inr } from '../lib/format'
import { Logo, LogoMark } from '../components/Logo'
import { LangSwitch } from '../components/LangSwitch'
import { seatsLeft, priceNow } from '../components/cards'
import { Reveal, Stagger, StaggerItem, WordReveal, useCountdown, EASE } from '../components/fx'
import { Globe } from '../components/Globe'
import { ErrorBoundary } from '../components/ErrorBoundary'

const C = {
  en: {
    hero_a: 'Travel solo.', hero_b: 'Never alone.', sub: 'Sanchaari is where India’s solo travellers find their people: small hosted trips, travellers on the same train, and a passport that remembers every place you have been.',
    cta: 'Get your passport', look: 'Look around first', login: 'Log in', drop: 'Next trip dropping on {date}', drop_none: 'New trips are added through the week',
    cities: 'Launching in Bengaluru, Chennai, Hyderabad and Mumbai. Open to travellers across India.',
    deck_e: 'Leaving soon', deck_h: 'Swipe through the trips going out next.', deck_hint: 'Swipe a ticket',
    how_e: 'How it works', how_h: 'Four steps from a plan to a group you will travel with again.',
    s1h: 'Get your passport', s1p: 'Create your account and tell us how you travel. Your likes and your vibe check help us match you with people who travel the same way.',
    s2h: 'Find your trip or your people', s2p: 'Browse hosted group trips, or post your train or bus and find travellers on the same journey.',
    s3h: 'Request a seat', s3p: 'Send the host a short note. Once they approve, you have 24 hours to pay. Every trip shows how many people are going and the mix of women and men.',
    s4h: 'Travel, then remember it', s4p: 'Your group gets a private trip room with live location and SOS. Afterwards, the trip is stamped in your Sanchaari Passport with your photos.',
    f_e: 'Built for the road', f_h: 'Everything a solo traveller in India needs, in one place.',
    f1h: 'The traveller map', f1p: 'A live map of India built from what travellers post: where people are going, scam alerts, road closures and weather warnings that expire on their own.',
    f2h: 'Same train, same bus', f2p: 'Post your train number and date. Others on the same train can send a request, and you chat only after you accept.',
    f3h: 'Sanchaari Passport', f3p: 'Stamps for every place, badges for helping others, and a year-end recap of the kilometres you travelled.',
    f4h: 'Safety, quietly built in', f4p: 'Seats kept for women, a family link, SOS in every trip room, and a real person reviewing every report.',
    host_e: 'For hosts', host_h: 'Run trips people talk about.', host_p: 'List your trips and decide who joins. Travellers pay Sanchaari, and Sanchaari handles refunds if a trip is cancelled.', host_cta: 'Host on Sanchaari',
    from: 'From {city}', seats: '{n} seats left', full: 'Full', women: '{n} for women',
    wl_e: 'Founding members', wl_h: 'The first 1,000 passports are founding passports.', wl_p: 'Founding members get first pick of every trip drop, launch city perks, and a member number that stays with them.',
    wl_next: 'Next passport', wl_claim: 'Claim passport № {n}', wl_left: '{n} founding passports left', wl_in: '{n} here', wl_bar: 'Founding passport № {n} is free', wl_bar_cta: 'Claim',
  },
  hi: {
    hero_a: 'अकेले घूमें।', hero_b: 'पर अकेले नहीं।', sub: 'संचारी भारत के सोलो यात्रियों की जगह है: छोटे होस्टेड ट्रिप, उसी ट्रेन के यात्री, और एक पासपोर्ट जो हर जगह याद रखता है।',
    cta: 'अपना पासपोर्ट बनाएँ', look: 'पहले घूमकर देखें', login: 'लॉग इन', drop: 'अगला ट्रिप {date} को आएगा', drop_none: 'हफ़्ते भर नए ट्रिप जुड़ते रहते हैं',
    cities: 'शुरुआत बेंगलुरु, चेन्नई, हैदराबाद और मुंबई से। पूरे भारत के यात्रियों के लिए।',
    deck_e: 'जल्द निकल रहे हैं', deck_h: 'अगले ट्रिप स्वाइप करके देखें।', deck_hint: 'टिकट स्वाइप करें',
    how_e: 'कैसे काम करता है', how_h: 'योजना से ऐसे ग्रुप तक, जिसके साथ फिर घूमें, चार कदम।',
    s1h: 'पासपोर्ट बनाएँ', s1p: 'अकाउंट बनाएँ और बताएँ आप कैसे घूमते हैं। आपकी पसंद और वाइब चेक से आपके जैसे यात्री मिलते हैं।',
    s2h: 'ट्रिप या साथी खोजें', s2p: 'होस्टेड ग्रुप ट्रिप देखें, या अपनी ट्रेन या बस पोस्ट करके उसी यात्रा के लोग खोजें।',
    s3h: 'सीट माँगें', s3p: 'होस्ट को छोटा नोट भेजें। मंज़ूरी के बाद 24 घंटे में भुगतान करें। हर ट्रिप पर दिखता है कितने लोग जा रहे हैं।',
    s4h: 'घूमें, फिर याद रखें', s4p: 'ग्रुप को लाइव लोकेशन और SOS वाला ट्रिप रूम मिलता है। बाद में ट्रिप आपके पासपोर्ट में आपकी फ़ोटो के साथ दर्ज होता है।',
    f_e: 'सफ़र के लिए', f_h: 'सोलो यात्री को जो चाहिए, सब एक जगह।',
    f1h: 'यात्रियों का नक्शा', f1p: 'यात्रियों की पोस्ट से बना भारत का नक्शा: लोग कहाँ जा रहे हैं, धोखाधड़ी, सड़क और मौसम अलर्ट।',
    f2h: 'एक ट्रेन, एक बस', f2p: 'ट्रेन नंबर और तारीख पोस्ट करें। उसी ट्रेन के लोग अनुरोध भेज सकते हैं, चैट स्वीकार करने के बाद।',
    f3h: 'संचारी पासपोर्ट', f3p: 'हर जगह की मुहर, मदद के लिए बैज, और साल के अंत में आपकी यात्रा का सार।',
    f4h: 'सुरक्षा साथ में', f4p: 'महिलाओं के लिए सीटें, फ़ैमिली लिंक, हर ट्रिप रूम में SOS, और हर रिपोर्ट की जाँच।',
    host_e: 'होस्ट के लिए', host_h: 'ऐसे ट्रिप कराएँ जिनकी लोग बात करें।', host_p: 'अपने ट्रिप डालें और तय करें कौन जुड़ेगा। यात्री संचारी को भुगतान करते हैं, और रद्द होने पर रिफ़ंड संचारी संभालता है।', host_cta: 'संचारी पर होस्ट करें',
    from: '{city} से', seats: '{n} सीटें बाकी', full: 'भर गया', women: '{n} महिलाओं के लिए',
    wl_e: 'फ़ाउंडिंग मेंबर', wl_h: 'पहले 1,000 पासपोर्ट फ़ाउंडिंग पासपोर्ट हैं।', wl_p: 'फ़ाउंडिंग मेंबर को हर ट्रिप ड्रॉप में पहला मौका, लॉन्च शहरों के फ़ायदे और हमेशा रहने वाला मेंबर नंबर मिलता है।',
    wl_next: 'अगला पासपोर्ट', wl_claim: 'पासपोर्ट № {n} लें', wl_left: '{n} फ़ाउंडिंग पासपोर्ट बाकी', wl_in: '{n} यहाँ', wl_bar: 'फ़ाउंडिंग पासपोर्ट № {n} खाली है', wl_bar_cta: 'लें',
  },
}
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.split(`{${k}}`).join(String(x)), s)
type NextDrop = { drop_at: string; title: string; place: string } | null
type Founding = { members: number; cities: Record<string, number>; hosts: number; trips: number }
const CAP = 1000
const HUBS: [number, number][] = [[12.97, 77.59], [13.08, 80.27], [17.39, 78.49], [19.08, 72.88], [28.61, 77.21], [22.57, 88.36], [15.49, 73.83], [10.09, 77.06], [32.24, 77.19], [26.91, 75.79], [34.15, 77.58], [11.41, 76.7], [25.32, 82.97], [27.33, 88.61]]

export default function Landing() {
  const { lang } = useT(); const c = C[lang]
  const reduce = useReducedMotion()
  const [trips, setTrips] = useState<Trip[]>([])
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [drop, setDrop] = useState<NextDrop>(null)
  const [fs, setFs] = useState<Founding | null>(null)
  const [bar, setBar] = useState(false)
  const cd = useCountdown(drop?.drop_at)
  const { scrollYProgress } = useScroll()
  const heroY = useTransform(scrollYProgress, [0, 0.25], [0, -80])
  const globeScale = useTransform(scrollYProgress, [0, 0.25], [1, 0.82])
  useEffect(() => {
    sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', new Date().toISOString().slice(0, 10)).order('start_date').limit(8)
      .then(async ({ data }) => { const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) })
    sb.rpc('sn_next_drop').then(({ data }) => setDrop(data as NextDrop))
    sb.rpc('sn_founding_stats').then(({ data }) => setFs(data as Founding))
  }, [])
  useEffect(() => { const on = () => setBar(scrollY > innerHeight * 0.9); on(); addEventListener('scroll', on, { passive: true }); return () => removeEventListener('scroll', on) }, [])
  const markers = useMemo(() => HUBS.map(([a, b], i) => ({ location: [a, b] as [number, number], size: i < 4 ? 0.07 : 0.04 })), [])
  const steps = [[c.s1h, c.s1p, BookOpen], [c.s2h, c.s2p, TrainFront], [c.s3h, c.s3p, Ticket], [c.s4h, c.s4p, Sparkles]] as const
  const feats = [[c.f1h, c.f1p, MapIcon], [c.f2h, c.f2p, TrainFront], [c.f3h, c.f3p, BookOpen], [c.f4h, c.f4p, ShieldAlert]] as const

  return (
    <div className="dark min-h-dvh overflow-x-hidden bg-night-950 text-sand-50">
      <header className="safe-t fixed inset-x-0 top-0 z-40 border-b border-white/[.06] bg-night-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
          <Logo light to="/" />
          <div className="flex items-center gap-2"><LangSwitch /><Link to="/app/login" className="rounded-full px-3 py-2 text-sm font-semibold text-white/80 hover:text-white">{c.login}</Link></div>
        </div>
      </header>

      {/* HERO: a globe that settles on India */}
      <section className="relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-6 px-5 pb-10 pt-24 lg:grid-cols-2">
        <div className="glow pointer-events-none absolute left-1/2 top-1/3 size-[700px] -translate-x-1/2 rounded-full bg-marigold-500/[.08] blur-[140px]" />
        <motion.div style={reduce ? undefined : { y: heroY }} className="relative z-10">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-[12px] font-semibold text-white/70">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>
            {drop ? fill(c.drop, { date: fmtDateTime(drop.drop_at, lang) }) : c.drop_none}
          </motion.div>
          <h1 className="mt-6 font-display text-[64px] leading-[.92] sm:text-[88px] lg:text-[104px]">
            <WordReveal text={c.hero_a} /><br /><span className="text-marigold-400"><WordReveal text={c.hero_b} delay={0.25} /></span>
          </h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7, duration: 0.8 }} className="mt-6 max-w-lg text-[17px] leading-relaxed text-white/65">{c.sub}</motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8, ease: EASE }} className="mt-8 flex flex-wrap gap-3">
            <Link to="/app/login?signup=1" className="plunk inline-flex h-14 items-center gap-2 rounded-xl bg-marigold-500 px-7 text-[16px] font-extrabold text-ink-900">{c.cta}<ArrowRight className="size-5" /></Link>
            <Link to="/app" className="inline-flex h-14 items-center rounded-xl border border-white/15 px-6 text-[15px] font-bold text-white/85 transition hover:bg-white/[.05]">{c.look}</Link>
          </motion.div>
          {cd && !cd.done && <div className="mt-8 flex gap-2">{([['d', cd.d], ['h', cd.h], ['m', cd.m], ['s', cd.s]] as const).map(([k, v]) => <div key={k} className="w-16 rounded-2xl border border-white/10 bg-white/[.03] py-2 text-center"><div className="font-mono text-[22px] font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[9px] font-bold uppercase tracking-widest text-white/40">{k}</div></div>)}</div>}
          <p className="mt-8 max-w-md text-[13px] text-white/40"><MapPin className="mr-1 inline size-3.5" />{c.cities}</p>
        </motion.div>
        <motion.div style={reduce ? undefined : { scale: globeScale }} className="relative mx-auto w-full max-w-[560px]">
          <ErrorBoundary><Globe markers={markers} /></ErrorBoundary>
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_120px_40px_var(--night-950)]" />
        </motion.div>
      </section>

      {/* SWIPE DECK: trips as tickets, no photos */}
      {trips.length > 0 && <section className="mx-auto max-w-7xl px-5 py-20">
        <Reveal><div className="eyebrow text-marigold-400">{c.deck_e}</div><h2 className="mt-3 max-w-xl font-display text-[44px] leading-[1] sm:text-[60px]">{c.deck_h}</h2></Reveal>
        <Deck trips={trips} counts={counts} c={c} />
      </section>}

      {fs && <Founders fs={fs} c={c} />}

      {/* HOW IT WORKS: four clear steps */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <Reveal><div className="eyebrow text-marigold-400">{c.how_e}</div><h2 className="mt-3 max-w-2xl font-display text-[44px] leading-[1] sm:text-[60px]">{c.how_h}</h2></Reveal>
        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([h, p, I], i) => (
            <StaggerItem key={h}>
              <div className="group relative h-full overflow-hidden rounded-[28px] border border-white/[.08] bg-white/[.03] p-6 transition duration-500 hover:-translate-y-1 hover:border-marigold-500/40">
                <div className="flex items-center justify-between"><span className="font-display text-[64px] leading-none text-white/[.12] transition group-hover:text-marigold-500/50">{i + 1}</span><span className="grid size-11 place-items-center rounded-2xl bg-white/[.06] text-marigold-400"><I className="size-5" /></span></div>
                <h3 className="mt-6 text-[20px] font-bold tracking-tight">{h}</h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-white/60">{p}</p>
              </div>
            </StaggerItem>))}
        </Stagger>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <Reveal><div className="eyebrow text-marigold-400">{c.f_e}</div><h2 className="mt-3 max-w-2xl font-display text-[44px] leading-[1] sm:text-[60px]">{c.f_h}</h2></Reveal>
        <div className="mt-12 grid gap-4 lg:grid-cols-2">
          {feats.map(([h, p, I], i) => (
            <Reveal key={h} delay={i * 0.06}>
              <FeatureCard h={h} p={p} I={I} i={i} />
            </Reveal>))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 pt-4">
        <Reveal className="flex flex-col items-start gap-8 rounded-[36px] border border-white/10 bg-white/[.03] p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div><div className="eyebrow text-marigold-400">{c.host_e}</div><h2 className="mt-3 font-display text-[40px] leading-none sm:text-[52px]">{c.host_h}</h2><p className="mt-4 max-w-xl text-white/65">{c.host_p}</p></div>
          <Link to="/host/login" className="plunk inline-flex h-14 shrink-0 items-center gap-2 rounded-xl bg-marigold-500 px-7 font-extrabold text-ink-900">{c.host_cta}<ArrowRight className="size-5" /></Link>
        </Reveal>
      </section>

      {/* on phones, a slim bar keeps the next founding number in reach once the hero is gone */}
      <AnimatePresence>{fs && bar && fs.members < CAP && (
        <motion.div className="safe-b fixed inset-x-0 bottom-0 z-40 px-4 pb-3 lg:hidden" initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
          <Link to="/app/login?signup=1" className="mx-auto flex h-14 max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-night-800/90 pl-4 pr-1.5 backdrop-blur-xl">
            <LogoMark size={26} foil /><span className="flex-1 text-[14px] font-bold">{fill(c.wl_bar, { n: String(fs.members + 1).padStart(4, '0') })}</span>
            <span className="rounded-xl bg-marigold-500 px-4 py-2.5 text-sm font-extrabold text-ink-900">{c.wl_bar_cta}</span>
          </Link>
        </motion.div>)}
      </AnimatePresence>

      <footer className="border-t border-white/[.07] px-5 pb-24 pt-12 lg:pb-10">
        <div className="mx-auto max-w-7xl">
          <div className="select-none font-display text-[22vw] leading-[.8] text-white/[.05] lg:text-[200px]">Sanchaari</div>
          <div className="mt-8 flex flex-col justify-between gap-4 text-sm text-white/50 sm:flex-row">
            <Logo light to="/" />
            <div className="flex gap-5"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/credits">{lang === 'hi' ? 'क्रेडिट' : 'Credits'}</Link></div>
          </div>
        </div>
      </footer>
    </div>
  )
}

/** A feature panel that leans toward your finger and lights up from inside. */
function FeatureCard({ h, p, I, i }: { h: string; p: string; I: typeof MapIcon; i: number }) {
  const rx = useMotionValue(0), ry = useMotionValue(0)
  return (
    <motion.div onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); ry.set(((e.clientX - r.left) / r.width - 0.5) * 10); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 10) }} onPointerLeave={() => { animate(rx, 0); animate(ry, 0) }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }} className="relative h-full overflow-hidden rounded-[32px] border border-white/[.08] bg-gradient-to-br from-white/[.06] to-transparent p-8">
      <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full blur-3xl" style={{ background: ['#f5a52433', '#3e9bff33', '#c084fc33', '#e5484d33'][i] }} />
      <span className="relative grid size-14 place-items-center rounded-2xl bg-white/[.07] text-marigold-400"><I className="size-6" /></span>
      <h3 className="relative mt-8 font-display text-[32px] leading-none">{h}</h3>
      <p className="relative mt-3 max-w-md text-[15px] leading-relaxed text-white/60">{p}</p>
    </motion.div>
  )
}

/** Trip tickets stacked in 3D. Fling the top one away and the next rises. Phones get a small buzz on each throw. */
function Deck({ trips, counts, c }: { trips: Trip[]; counts: Record<string, Counts>; c: typeof C['en'] }) {
  const [top, setTop] = useState(0)
  const order = trips.map((_, i) => trips[(top + i) % trips.length]).slice(0, 4)
  return (
    <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_420px]">
      <div className="relative mx-auto h-[460px] w-full max-w-[360px] [perspective:1400px]">
        <AnimatePresence initial={false}>
          {order.map((t, i) => <Ticket3D key={t.id + ':' + ((top + i) % trips.length)} trip={t} counts={counts[t.id]} depth={i} c={c} onThrow={() => { try { navigator.vibrate?.([10, 20, 6]) } catch { /* ignore */ } setTop((x) => x + 1) }} />).reverse()}
        </AnimatePresence>
      </div>
      <div className="hidden text-white/60 lg:block"><Hand className="mb-3 size-6 text-marigold-400" />{c.deck_hint}</div>
      <p className="text-center text-sm text-white/45 lg:hidden"><Hand className="mr-1 inline size-4" />{c.deck_hint}</p>
    </div>
  )
}

function Ticket3D({ trip, counts, depth, c, onThrow }: { trip: Trip; counts?: Counts; depth: number; c: typeof C['en']; onThrow: () => void }) {
  const { lang } = useT()
  const x = useMotionValue(0)
  const rotateZ = useTransform(x, [-300, 300], [-18, 18])
  const rotateY = useTransform(x, [-300, 300], [25, -25])
  const glare = useTransform(x, [-300, 0, 300], ['0%', '50%', '100%'])
  const s = seatsLeft(trip, counts); const price = priceNow(trip, counts)
  const place = (lang === 'hi' && trip.place?.name_hi) || trip.place?.name || trip.start_city
  const end = (_: unknown, i: PanInfo) => {
    if (Math.abs(i.offset.x) > 110 || Math.abs(i.velocity.x) > 700) animate(x, Math.sign(i.offset.x || i.velocity.x) * 700, { duration: 0.35, ease: 'easeIn', onComplete: onThrow })
    else animate(x, 0, { type: 'spring', stiffness: 400, damping: 28 })
  }
  const top = depth === 0
  return (
    <motion.div drag={top ? 'x' : false} dragElastic={0.7} dragConstraints={{ left: 0, right: 0 }} onDragEnd={end}
      initial={{ opacity: 0, y: 60, scale: 0.9 }} animate={{ opacity: 1 - depth * 0.18, y: depth * 18, scale: 1 - depth * 0.05, z: -depth * 60 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ type: 'spring', stiffness: 260, damping: 26 }}
      style={{ x, rotateZ: top ? rotateZ : 0, rotateY: top ? rotateY : 0, zIndex: 10 - depth }}
      className={`absolute inset-0 ${top ? 'cursor-grab touch-pan-y active:cursor-grabbing' : 'pointer-events-none'}`}>
      <div className="relative flex h-full flex-col overflow-hidden rounded-[30px] border border-white/10 bg-gradient-to-b from-night-800 to-night-900 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.95)]">
        <motion.div className="pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_35%,rgba(255,255,255,.09)_50%,transparent_65%)] bg-[length:250%_100%]" style={{ backgroundPositionX: glare }} />
        <div className="flex items-center justify-between"><LogoMark size={30} tone="light" /><span className="font-mono text-[11px] tracking-[.2em] text-white/40">SN·{trip.id.slice(0, 6).toUpperCase()}</span></div>
        <div className="mt-8 eyebrow flex items-center gap-1.5 text-marigold-400"><MapPin className="size-3" />{place}</div>
        <h3 className="mt-2 line-clamp-3 font-display text-[34px] leading-[1.02]">{trip.title}</h3>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-white/65"><span><CalendarDays className="mr-1 inline size-3.5" />{fmtRange(trip.start_date, trip.end_date, lang)}</span>{trip.start_city && <span>{fill(c.from, { city: trip.start_city })}</span>}</div>
        <div className="mt-auto">
          {/* perforation, like a real ticket */}
          <div className="relative -mx-6 my-5 border-t-2 border-dashed border-white/10"><span className="absolute -left-3 -top-3 size-6 rounded-full bg-night-950" /><span className="absolute -right-3 -top-3 size-6 rounded-full bg-night-950" /></div>
          <div className="flex items-end justify-between">
            <div><div className="text-[11px] font-bold uppercase tracking-widest text-white/40"><Users className="mr-1 inline size-3" />{s.total === 0 ? c.full : fill(c.seats, { n: s.total })}</div>{s.women > 0 && <div className="mt-1 text-[12px] font-semibold text-marigold-400">{fill(c.women, { n: s.women })}</div>}</div>
            <div className="text-right font-display text-[30px] leading-none">{trip.kind === 'free' ? (lang === 'hi' ? 'मुफ़्त' : 'Free') : inr(price)}</div>
          </div>
          {top && <Link to={`/app/trip/${trip.id}`} className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-white text-[15px] font-bold text-ink-900">{lang === 'hi' ? 'ट्रिप देखें' : 'View trip'}<ArrowRight className="size-4" /></Link>}
        </div>
      </div>
    </motion.div>
  )
}

/** Founding passports: the next member number flips over like a departures board. */
function Founders({ fs, c }: { fs: Founding; c: typeof C['en'] }) {
  const next = String(fs.members + 1).padStart(4, '0')
  const left = Math.max(0, CAP - fs.members)
  const cities = ['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai']
  return (
    <section className="mx-auto max-w-7xl px-5 py-20">
      <Reveal className="relative overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-br from-white/[.05] to-transparent p-7 sm:p-12">
        <div className="glow pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-marigold-500/15 blur-3xl" />
        <div className="eyebrow text-marigold-400">{c.wl_e}</div>
        <h2 className="mt-3 max-w-2xl font-display text-[40px] leading-[1] sm:text-[56px]">{c.wl_h}</h2>
        <p className="mt-4 max-w-xl text-white/65">{c.wl_p}</p>
        <div className="mt-8 flex flex-wrap items-end gap-6">
          <div><div className="text-[11px] font-bold uppercase tracking-[.25em] text-white/45">{c.wl_next}</div>
            <div className="mt-2 flex gap-1.5">{('№' + next).split('').map((ch, k) => <Flap key={k} ch={ch} delay={k * 0.12} />)}</div></div>
          <div className="min-w-[220px] flex-1">
            <div className="flex justify-between text-[13px] font-semibold text-white/60"><span>{fs.members.toLocaleString('en-IN')} / {CAP.toLocaleString('en-IN')}</span><span>{fill(c.wl_left, { n: left.toLocaleString('en-IN') })}</span></div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-marigold-500" initial={{ width: 0 }} whileInView={{ width: `${Math.max(2, (fs.members / CAP) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} /></div>
          </div>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cities.map((city, k) => (
            <motion.div key={city} className="grid aspect-square place-items-center rounded-full border-2 border-dashed border-marigold-500/50 text-center" initial={{ scale: 1.6, rotate: -18, opacity: 0 }} whileInView={{ scale: 1, rotate: [-18, (k % 2 ? 6 : -6)], opacity: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 420, damping: 16, delay: 0.3 + k * 0.15 }}>
              <div><div className="font-display text-[20px] leading-none text-marigold-400">{city}</div><div className="mt-1 text-[11px] font-bold uppercase tracking-widest text-white/50">{fill(c.wl_in, { n: fs.cities[city] ?? 0 })}</div></div>
            </motion.div>))}
        </div>
        <Link to="/app/login?signup=1" className="plunk mt-9 inline-flex h-14 items-center gap-2 rounded-xl bg-marigold-500 px-7 text-[16px] font-extrabold text-ink-900">{fill(c.wl_claim, { n: next })}<ArrowRight className="size-5" /></Link>
      </Reveal>
    </section>
  )
}

/** One tile of a split-flap board: the character flips down into place. */
function Flap({ ch, delay }: { ch: string; delay: number }) {
  const reduce = useReducedMotion()
  return (
    <div className="relative h-16 w-11 overflow-hidden rounded-lg bg-night-800 font-mono text-[38px] font-bold leading-[64px] text-sand-50 shadow-[inset_0_-2px_0_rgba(0,0,0,.4)] [perspective:300px] sm:h-20 sm:w-14 sm:text-[48px] sm:leading-[80px]">
      <div className="absolute inset-0 text-center">{ch}</div>
      <div className="absolute inset-x-0 top-1/2 h-px bg-black/50" />
      {!reduce && <motion.div className="absolute inset-x-0 top-0 h-1/2 origin-bottom overflow-hidden rounded-t-lg bg-night-700 text-center" initial={{ rotateX: 0 }} whileInView={{ rotateX: -90 }} viewport={{ once: true }} transition={{ duration: 0.35, delay, ease: 'easeIn' }}><span className="block">{ch}</span></motion.div>}
    </div>
  )
}
