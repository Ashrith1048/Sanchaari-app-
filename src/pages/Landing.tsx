import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { ArrowRight, ArrowUpRight, ShieldCheck, Users, Clock, MessageCircle, Phone, MapPin, Stamp, Camera, Crown, Sparkles } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Place, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { fmtDateTime, img, photoCredit, todayIST } from '../lib/format'
import { Logo } from '../components/Logo'
import { LangSwitch } from '../components/LangSwitch'
import { TripCard } from '../components/cards'
import { Reveal, Stagger, StaggerItem, Tilt, WordReveal, useCountdown, EASE } from '../components/fx'

const HERO = { url: 'https://images.pexels.com/photos/30121290/pexels-photo-30121290.jpeg', credit: '', link: 'https://www.pexels.com/photo/scenic-tea-plantation-hills-in-munnar-30121290/', place: 'Munnar' }

const C = {
  en: {
    hero_a: 'Travel solo,', hero_b: 'never alone.', sub: 'Find people heading the same way, join a small hosted trip, and come back with a group you actually like.',
    cta: 'Get your passport', look: 'Look around first', drop_in: 'Next Friday drop in', cities: 'Starting in Bengaluru, Chennai, Hyderabad and Mumbai. Open across India.',
    where: 'Where people are going', how_e: 'How it works', how_h: 'From a Friday thought to a Sunday group photo.',
    s1h: 'Friday, 5 PM', s1p: 'New trips go live every Friday at 5. Followers of a host see them a day early. You see who is going and how many seats are left.',
    s2h: 'Ask for a seat', s2p: 'Send a short note. The host says yes, then you pay within 24 hours. Seats kept for women stay for women.',
    s3h: 'Your trip room', s3p: 'A private room for the group: plan, pickup points, chat, live location and an SOS that reaches everyone in the trip.',
    up_h: 'Leaving soon', up_n: 'Trips and people in this preview are sample content.', see_all: 'See all trips',
    safe_e: 'Safety', safe_h: 'Built in quietly. There when you need it.',
    sf1h: 'Seats kept for women', sf1p: 'Hosts set aside seats that only women can take.',
    sf2h: 'Family link', sf2p: 'Share one link on WhatsApp. Family sees your trip and location, nothing to install.',
    sf3h: 'SOS in every trip room', sf3p: 'Hold for two seconds. Your group gets your location, and 112 is one tap away.',
    sf4h: 'Report and block', sf4p: 'Anyone can report a post, a person or a trip. A real person reviews it.',
    club_e: 'Members', club_h: 'The more you travel, the more it opens up.',
    cl1h: 'Passport stamps', cl1p: 'Every trip you finish adds a stamp to your profile.',
    cl2h: 'Founding member number', cl2p: 'The first members in each launch city keep their number for good.',
    cl3h: 'Early access', cl3p: 'Follow a host and see their Friday drop 24 hours before everyone else.',
    cl4h: 'Members-only album', cl4p: 'Every trip ends with a "Travelled with Sanchaari" group photo, kept for the group.',
    host_e: 'For hosts', host_h: 'Run trips people talk about.', host_p: 'List your trips and approve who joins. Travellers pay Sanchaari, and Sanchaari handles refunds if a trip is cancelled.', host_cta: 'Host on Sanchaari',
    hold: 'Hold', photo: 'Photo',
  },
  hi: {
    hero_a: 'अकेले घूमें,', hero_b: 'पर अकेले नहीं।', sub: 'उसी तरफ़ जा रहे लोगों से मिलें, छोटे ग्रुप ट्रिप में जुड़ें, और ऐसे लोगों के साथ लौटें जो सच में पसंद आएँ।',
    cta: 'अपना पासपोर्ट बनाएँ', look: 'पहले घूमकर देखें', drop_in: 'अगला फ़्राइडे ड्रॉप', cities: 'शुरुआत बेंगलुरु, चेन्नई, हैदराबाद और मुंबई से। पूरे भारत में खुला।',
    where: 'लोग कहाँ जा रहे हैं', how_e: 'कैसे काम करता है', how_h: 'शुक्रवार के ख़याल से रविवार की ग्रुप फ़ोटो तक।',
    s1h: 'शुक्रवार, शाम 5 बजे', s1p: 'हर शुक्रवार 5 बजे नई यात्राएँ खुलती हैं। होस्ट के फ़ॉलोअर्स को एक दिन पहले दिखती हैं।',
    s2h: 'सीट माँगें', s2p: 'छोटा सा नोट भेजें। होस्ट हाँ कहे, फिर 24 घंटे में पेमेंट करें। महिलाओं की सीटें महिलाओं के लिए ही रहती हैं।',
    s3h: 'आपका ट्रिप रूम', s3p: 'ग्रुप का अपना रूम: प्लान, पिकअप पॉइंट, चैट, लाइव लोकेशन और SOS।',
    up_h: 'जल्द निकल रही हैं', up_n: 'इस प्रीव्यू की यात्राएँ और लोग सैंपल हैं।', see_all: 'सारी यात्राएँ देखें',
    safe_e: 'सुरक्षा', safe_h: 'चुपचाप साथ, ज़रूरत पर तैयार।',
    sf1h: 'महिलाओं के लिए सीटें', sf1p: 'होस्ट कुछ सीटें सिर्फ़ महिलाओं के लिए रखते हैं।',
    sf2h: 'फ़ैमिली लिंक', sf2p: 'WhatsApp पर एक लिंक भेजें। घरवाले आपकी यात्रा और लोकेशन देख सकते हैं।',
    sf3h: 'हर ट्रिप रूम में SOS', sf3p: 'दो सेकंड दबाएँ। ग्रुप को आपकी लोकेशन मिलेगी, और 112 एक टैप पर।',
    sf4h: 'रिपोर्ट और ब्लॉक', sf4p: 'कोई भी पोस्ट, व्यक्ति या ट्रिप रिपोर्ट कर सकता है। एक इंसान उसे देखता है।',
    club_e: 'मेंबर्स', club_h: 'जितना घूमेंगे, उतना खुलेगा।',
    cl1h: 'पासपोर्ट स्टैम्प', cl1p: 'हर पूरी यात्रा पर आपकी प्रोफ़ाइल में एक स्टैम्प।',
    cl2h: 'फ़ाउंडिंग मेंबर नंबर', cl2p: 'हर शहर के पहले मेंबर्स का नंबर हमेशा उनका रहेगा।',
    cl3h: 'पहले मौका', cl3p: 'होस्ट को फ़ॉलो करें और उनका ड्रॉप 24 घंटे पहले देखें।',
    cl4h: 'मेंबर्स एल्बम', cl4p: 'हर यात्रा के अंत में "Travelled with Sanchaari" ग्रुप फ़ोटो।',
    host_e: 'होस्ट के लिए', host_h: 'ऐसी यात्राएँ कराएँ जिनकी लोग बात करें।', host_p: 'अपनी यात्राएँ डालें और तय करें कौन जुड़ेगा। यात्री संचारी को पेमेंट करते हैं, और ट्रिप रद्द होने पर रिफ़ंड संचारी संभालता है।', host_cta: 'संचारी पर होस्ट करें',
    hold: 'दबाएँ', photo: 'फ़ोटो',
  },
}

type Drop = { drop_at: string; trips: number; places: string[] }

export default function Landing() {
  const { lang } = useT()
  const c = C[lang]
  const reduce = useReducedMotion()
  const [trips, setTrips] = useState<Trip[]>([]); const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [places, setPlaces] = useState<Place[]>([])
  const [drop, setDrop] = useState<Drop | null>(null)
  const hero = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: hero, offset: ['start start', 'end start'] })
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '25%'])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0])

  useEffect(() => {
    sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', todayIST()).order('start_date').limit(8).then(async ({ data }) => { const l = (data ?? []) as Trip[]; setTrips(l); setCounts(await seatCounts(l.map((x) => x.id))) })
    sb.from('sn_places').select('*').not('photo_url', 'is', null).order('sort').then(({ data }) => setPlaces((data ?? []) as Place[]))
    sb.rpc('sn_upcoming_drops').then(({ data }) => setDrop(((data ?? []) as Drop[])[0] ?? null))
  }, [])
  const cd = useCountdown(drop?.drop_at)
  const fan = trips.filter((x) => x.kind === 'paid').slice(0, 3)
  const half = Math.ceil(places.length / 2)

  return (
    <div className="dark min-h-dvh overflow-x-clip bg-night-950 text-sand-50">
      {/* HERO */}
      <section ref={hero} className="relative min-h-[100svh] overflow-hidden">
        <motion.div style={{ y: reduce ? 0 : bgY }} className="absolute inset-0">
          <motion.img initial={reduce ? false : { scale: 1.2 }} animate={{ scale: 1.05 }} transition={{ duration: 3, ease: EASE }} src={img(HERO.url, 1920)} alt="" className="size-full object-cover" fetchPriority="high" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-night-950" />
        <div className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_110%,rgba(5,10,10,1),transparent)]" />

        <header className="safe-t relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Logo light />
          <div className="flex items-center gap-2"><LangSwitch className="border-white/30 text-white" /><Link to="/app/login" className="rounded-full px-4 py-2 text-sm font-bold text-white transition hover:bg-white/10">{lang === 'hi' ? 'लॉग इन' : 'Log in'}</Link></div>
        </header>

        <motion.div style={{ opacity: reduce ? 1 : fade }} className="relative z-10 mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-[12vh] lg:grid-cols-[1.15fr_.85fr] lg:items-center lg:pt-[8vh]">
          <div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white/85">
              <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>
              {c.cities}
            </motion.div>
            <h1 className="mt-6 font-display text-[64px] leading-[.92] sm:text-[96px] lg:text-[124px]">
              <WordReveal text={c.hero_a} delay={0.1} /><br />
              <span className="italic text-marigold-400"><WordReveal text={c.hero_b} delay={0.35} /></span>
            </h1>
            <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.9, ease: EASE }} className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/75 sm:text-lg">{c.sub}</motion.p>
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 0.9, ease: EASE }} className="mt-9 flex flex-wrap items-center gap-4">
              <Link to="/app/login?signup=1" className="plunk inline-flex h-14 items-center gap-2 rounded-xl bg-marigold-500 px-7 text-[16px] font-extrabold text-ink-900">{c.cta}<ArrowRight className="size-5" /></Link>
              <Link to="/app" className="glass inline-flex h-14 items-center rounded-xl px-6 text-[15px] font-bold text-white transition hover:bg-white/10">{c.look}</Link>
            </motion.div>
            {drop && cd && !cd.done && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 1 }} className="mt-10 flex items-center gap-4">
                <Clock className="size-5 text-marigold-400" />
                <div>
                  <div className="eyebrow text-white/55">{c.drop_in}</div>
                  <div className="mt-1 flex gap-2 font-mono text-[22px] font-semibold tabular-nums">
                    {[['d', cd.d], ['h', cd.h], ['m', cd.m], ['s', cd.s]].map(([k, v]) => <span key={k as string} className="glass rounded-lg px-2 py-0.5">{String(v).padStart(2, '0')}<span className="ml-0.5 text-[11px] text-white/50">{k}</span></span>)}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* fanned stack of real trips */}
          <div className="relative mx-auto hidden h-[520px] w-full max-w-[360px] lg:block">
            {fan.map((x, i) => (
              <motion.div key={x.id} className="absolute inset-x-0 top-0" style={{ zIndex: 3 - Math.abs(i - 1) + (i === 1 ? 1 : 0) }}
                initial={reduce ? false : { opacity: 0, y: 80, rotate: 0 }} animate={{ opacity: 1, y: i === 1 ? 0 : 36, rotate: (i - 1) * 9, x: (i - 1) * 70 }}
                transition={{ delay: 0.6 + i * 0.12, duration: 1.1, ease: EASE }}>
                <TripCard trip={x} counts={counts[x.id]} />
              </motion.div>
            ))}
          </div>
        </motion.div>

        <a href={HERO.link} target="_blank" rel="noopener noreferrer" className="absolute bottom-3 right-4 z-10 text-[10px] text-white/45">{HERO.place} · {photoCredit(HERO.credit, lang === 'hi')}</a>
      </section>

      {/* DESTINATIONS MARQUEE */}
      {places.length > 0 && (
        <section className="py-14">
          <Reveal className="mx-auto mb-7 max-w-7xl px-5"><div className="eyebrow text-marigold-400">{c.where}</div></Reveal>
          <div className="mask-fade-x space-y-3 overflow-hidden">
            {[places.slice(0, half), places.slice(half)].map((row, r) => (
              <div key={r} className="marquee flex w-max gap-3" style={{ animationDirection: r ? 'reverse' : 'normal', animationDuration: r ? '55s' : '45s' }}>
                {[...row, ...row].map((p, i) => (
                  <Link key={p.slug + i} to={`/app/place/${p.slug}`} className="group relative flex h-16 shrink-0 items-center gap-3 overflow-hidden rounded-full border border-white/10 bg-white/[.04] pr-6 transition hover:border-marigold-500/50">
                    <img src={img(p.photo_url, 200)} alt="" loading="lazy" className="size-16 rounded-full object-cover transition duration-500 group-hover:scale-110" />
                    <span className="font-display text-[26px] leading-none">{lang === 'hi' ? p.name_hi || p.name : p.name}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <Reveal><div className="eyebrow text-marigold-400">{c.how_e}</div><h2 className="mt-3 max-w-3xl font-display text-[44px] leading-[1] sm:text-[64px]">{c.how_h}</h2></Reveal>
        <Stagger className="mt-14 grid gap-4 md:grid-cols-3">
          {[[Clock, c.s1h, c.s1p], [Users, c.s2h, c.s2p], [MessageCircle, c.s3h, c.s3p]].map(([Icon, h, p], i) => {
            const I = Icon as typeof Clock
            return (
              <StaggerItem key={i}>
                <Tilt className="h-full rounded-[28px]" max={4}>
                  <div className="relative h-full overflow-hidden rounded-[28px] border border-white/[.08] bg-gradient-to-b from-white/[.06] to-white/[.01] p-7">
                    <div className="absolute -right-3 -top-6 font-display text-[140px] leading-none text-white/[.04]">{i + 1}</div>
                    <div className="grid size-12 place-items-center rounded-2xl bg-marigold-500 text-ink-900"><I className="size-6" /></div>
                    <h3 className="mt-6 font-display text-[34px] leading-none">{h as string}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-white/65">{p as string}</p>
                  </div>
                </Tilt>
              </StaggerItem>
            )
          })}
        </Stagger>
      </section>

      {/* UPCOMING TRIPS */}
      {trips.length > 0 && (
        <section className="py-12">
          <Reveal className="mx-auto flex max-w-7xl items-end justify-between gap-4 px-5">
            <div><h2 className="font-display text-[44px] leading-none sm:text-[56px]">{c.up_h}</h2><p className="mt-2 text-sm text-white/50">{c.up_n}</p></div>
            <Link to="/app/explore" className="hidden items-center gap-1 text-sm font-bold text-marigold-400 sm:inline-flex">{c.see_all}<ArrowUpRight className="size-4" /></Link>
          </Reveal>
          <div className="no-scrollbar snap-x-mand mt-8 flex gap-4 overflow-x-auto px-5 pb-6 lg:px-[max(1.25rem,calc((100vw-80rem)/2+1.25rem))]">
            {trips.map((x) => <TripCard key={x.id} trip={x} counts={counts[x.id]} wide />)}
          </div>
        </section>
      )}

      {/* SAFETY */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-teal-800 via-teal-900 to-teal-950 p-7 sm:p-12">
          <div className="glow pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-teal-400/25 blur-[90px]" />
          <div className="relative grid gap-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
            <Reveal>
              <div className="eyebrow text-marigold-400">{c.safe_e}</div>
              <h2 className="mt-3 font-display text-[44px] leading-[1] sm:text-[60px]">{c.safe_h}</h2>
              <SosDemo label={c.hold} />
            </Reveal>
            <Stagger className="grid gap-3 sm:grid-cols-2">
              {[[Sparkles, c.sf1h, c.sf1p], [MapPin, c.sf2h, c.sf2p], [Phone, c.sf3h, c.sf3p], [ShieldCheck, c.sf4h, c.sf4p]].map(([Icon, h, p], i) => {
                const I = Icon as typeof Clock
                return <StaggerItem key={i}><div className="h-full rounded-3xl border border-white/10 bg-black/15 p-5 backdrop-blur"><I className="size-6 text-marigold-400" /><h3 className="mt-4 text-[17px] font-extrabold tracking-tight">{h as string}</h3><p className="mt-1.5 text-[14px] leading-relaxed text-white/65">{p as string}</p></div></StaggerItem>
              })}
            </Stagger>
          </div>
        </div>
      </section>

      {/* MEMBERS */}
      <section className="mx-auto max-w-7xl px-5 py-16">
        <Reveal><div className="eyebrow text-marigold-400">{c.club_e}</div><h2 className="mt-3 max-w-3xl font-display text-[44px] leading-[1] sm:text-[64px]">{c.club_h}</h2></Reveal>
        <Stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[[Stamp, c.cl1h, c.cl1p, 'from-[#b4231f]/30'], [Crown, c.cl2h, c.cl2p, 'from-marigold-500/30'], [Clock, c.cl3h, c.cl3p, 'from-teal-500/30'], [Camera, c.cl4h, c.cl4p, 'from-white/15']].map(([Icon, h, p, g], i) => {
            const I = Icon as typeof Clock
            return (
              <StaggerItem key={i}>
                <div className={`group relative h-full overflow-hidden rounded-[28px] border border-white/[.08] bg-gradient-to-br ${g as string} to-transparent p-6 transition duration-500 hover:-translate-y-1`}>
                  <motion.div whileHover={{ rotate: -12, scale: 1.1 }} className="grid size-14 place-items-center rounded-full border-2 border-dashed border-white/30"><I className="size-6" /></motion.div>
                  <h3 className="mt-8 font-display text-[28px] leading-none">{h as string}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-white/60">{p as string}</p>
                </div>
              </StaggerItem>
            )
          })}
        </Stagger>
      </section>

      {/* HOSTS */}
      <section className="mx-auto max-w-7xl px-5 pb-20 pt-8">
        <Reveal className="flex flex-col items-start gap-8 rounded-[36px] border border-marigold-500/25 bg-gradient-to-r from-marigold-500/[.12] to-transparent p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div><div className="eyebrow text-marigold-400">{c.host_e}</div><h2 className="mt-3 font-display text-[40px] leading-none sm:text-[52px]">{c.host_h}</h2><p className="mt-4 max-w-xl text-white/65">{c.host_p}</p></div>
          <Link to="/host/login" className="plunk inline-flex h-14 shrink-0 items-center gap-2 rounded-xl bg-marigold-500 px-7 font-extrabold text-ink-900">{c.host_cta}<ArrowRight className="size-5" /></Link>
        </Reveal>
      </section>

      {drop && <p className="pb-6 text-center text-xs text-white/35">{lang === 'hi' ? 'अगला ड्रॉप' : 'Next drop'}: {fmtDateTime(drop.drop_at, lang)}</p>}

      <footer className="border-t border-white/[.07] px-5 pb-10 pt-12">
        <div className="mx-auto max-w-7xl">
          <div className="select-none font-display text-[22vw] leading-[.8] text-white/[.05] lg:text-[200px]">Sanchaari</div>
          <div className="mt-8 flex flex-col justify-between gap-4 text-sm text-white/50 sm:flex-row">
            <Logo light />
            <div className="flex gap-5"><Link to="/terms">Terms</Link><Link to="/privacy">Privacy</Link><Link to="/credits">{lang === 'hi' ? 'फ़ोटो क्रेडिट' : 'Photo credits'}</Link></div>
          </div>
        </div>
      </footer>
    </div>
  )
}

/** A looping illustration of the hold-to-send SOS ring. It does nothing when pressed; the real one lives in the trip room. */
function SosDemo({ label }: { label: string }) {
  const reduce = useReducedMotion()
  return (
    <div className="mt-10 flex items-center gap-5" aria-hidden>
      <div className="relative grid size-24 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="5" />
          <motion.circle cx="50" cy="50" r="45" fill="none" stroke="#f6b23e" strokeWidth="5" strokeLinecap="round" pathLength={1}
            initial={{ pathLength: 0 }} animate={reduce ? { pathLength: 1 } : { pathLength: [0, 1, 1, 0] }} transition={{ duration: 3.2, times: [0, 0.6, 0.85, 1], repeat: Infinity, ease: 'easeInOut' }} />
        </svg>
        <div className="grid size-16 place-items-center rounded-full bg-red-600 text-[15px] font-black tracking-wider">SOS</div>
      </div>
      <div className="text-[13px] font-semibold text-white/60">{label} · 2s</div>
    </div>
  )
}
