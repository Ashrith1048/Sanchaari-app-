import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useTransform, useScroll, useSpring, useReducedMotion, useMotionValueEvent, animate, AnimatePresence, type PanInfo } from 'motion/react'
import { ArrowRight, ArrowDown, MapPin, Users, ShieldAlert, TrainFront, BookOpen, Map as MapIcon, Sparkles, Ticket, CalendarDays, Hand, Check } from 'lucide-react'
import { sb, TRIP_SELECT, seatCounts, type Counts, type Trip } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { fmtDateTime, fmtRange, inr } from '../lib/format'
import { Logo, LogoMark } from '../components/Logo'
import { LangSwitch } from '../components/LangSwitch'
import { seatsLeft, priceNow } from '../components/cards'
import { Reveal, Ticker, useCountdown, EASE } from '../components/fx'
import { Globe } from '../components/Globe'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { HighwayScene } from '../components/landing/HighwayScene'
import { RoadStory } from '../components/landing/RoadStory'
import { Walker } from '../components/landing/Walker'
import { MapArt, TrainArt, StampArt, SafetyArt } from '../components/landing/FeatureArt'

const C = {
  en: {
    hero_a: 'Travel solo.', hero_b: 'Never alone.', sub: 'Sanchaari is where India’s solo travellers find their people: small hosted trips, travellers on the same train, and a passport that remembers every place you have been.',
    cta: 'Get your passport', look: 'Look around first', login: 'Log in', drop: 'Next trip dropping on {date}', drop_none: 'New trips are added through the week',
    cities: 'Launching in Bengaluru, Chennai, Hyderabad and Mumbai. Open to travellers across India.',
    hero_proof: '{n} travellers already hold a Sanchaari passport.', cd_d: 'days', cd_h: 'hours', cd_m: 'min', cd_s: 'sec', scroll: 'Scroll to start walking',
    deck_e: 'Leaving soon', deck_h: 'Swipe through the trips going out next.', deck_hint: 'Swipe a ticket', deck_p: 'Each ticket shows the dates, the seats left and the seats kept for women. Tap a ticket to see the full plan.',
    how_e: 'How it works', how_h: 'Four milestones from a plan to a group you will travel with again.', km: 'KM',
    s1h: 'Get your passport', s1p: 'Create your account and tell us how you travel. Your likes and your vibe check help us match you with people who travel the same way.',
    s2h: 'Find your trip or your people', s2p: 'Browse hosted group trips, or post your train or bus and find travellers on the same journey.',
    s3h: 'Request a seat', s3p: 'Send the host a short note. Once they approve, you have 24 hours to pay. Every trip shows how many people are going and the mix of women and men.',
    s4h: 'Travel, then remember it', s4p: 'Your group gets a private trip room with live location and SOS. Afterwards, the trip is stamped in your Sanchaari Passport with your photos.',
    f_e: 'Built for the road', f_h: 'Everything a solo traveller in India needs, in one place.',
    f1h: 'The traveller map', f1p: 'A live map of India built from what travellers post: where people are going, scam alerts, road closures and weather warnings that expire on their own.',
    f2h: 'Same train, same bus', f2p: 'Post your train number and date. Others on the same train can send a request, and you chat only after you accept.',
    f3h: 'Sanchaari Passport', f3p: 'Stamps for every place, badges for helping others, and a year-end recap of the kilometres you travelled.',
    f4h: 'Safety, quietly built in', f4p: 'Seats kept for women, a family link, SOS in every trip room, and a real person reviewing every report.',
    proof_e: 'Live from the app', proof_h: 'Real numbers, updated as people join.', proof_p: 'These figures come straight from Sanchaari and change as travellers and hosts sign up. Drag the globe to turn it.',
    st_members: 'Travellers with a passport', st_cities: 'Home cities so far', st_hosts: 'Hosts on board', st_trips: 'Trips listed',
    host_e: 'For hosts', host_h: 'Run trips people talk about.', host_p: 'List your trips and decide who joins. Travellers pay Sanchaari, and Sanchaari handles refunds if a trip is cancelled.', host_cta: 'Host on Sanchaari',
    hp1: 'You approve every traveller who asks to join.', hp2: 'Payments and refunds go through Sanchaari.', hp3: 'See seats taken and the group mix at a glance.',
    from: 'From {city}', seats: '{n} seats left', full: 'Full', women: '{n} for women',
    wl_e: 'Founding members', wl_h: 'The first 1,000 passports are founding passports.', wl_p: 'Founding members get first pick of every trip drop, launch city perks, and a member number that stays with them.',
    wl_next: 'Next passport', wl_claim: 'Claim passport № {n}', wl_left: '{n} founding passports left', wl_in: '{n} here', wl_bar: 'Founding passport № {n} is free', wl_bar_cta: 'Claim',
    end_e: 'Your next milestone', end_h: 'The road starts with a passport.', end_p: 'Create it once and it keeps every trip you take with Sanchaari, from the first stamp onwards.',
    ft_trav: 'Travellers', ft_host: 'Hosts', ft_legal: 'Legal', host_login: 'Host log in', terms: 'Terms', privacy: 'Privacy', credits: 'Credits',
    ft_made: 'Made in India for people who travel on their own.', ft_top: 'Back to the start',
  },
  hi: {
    hero_a: 'अकेले घूमें।', hero_b: 'पर अकेले नहीं।', sub: 'संचारी भारत के सोलो यात्रियों की जगह है: छोटे होस्टेड ट्रिप, उसी ट्रेन के यात्री, और एक पासपोर्ट जो हर जगह याद रखता है।',
    cta: 'अपना पासपोर्ट बनाएँ', look: 'पहले घूमकर देखें', login: 'लॉग इन', drop: 'अगला ट्रिप {date} को आएगा', drop_none: 'हफ़्ते भर नए ट्रिप जुड़ते रहते हैं',
    cities: 'शुरुआत बेंगलुरु, चेन्नई, हैदराबाद और मुंबई से। पूरे भारत के यात्रियों के लिए।',
    hero_proof: '{n} यात्रियों के पास संचारी पासपोर्ट है।', cd_d: 'दिन', cd_h: 'घंटे', cd_m: 'मिनट', cd_s: 'सेकंड', scroll: 'चलना शुरू करने के लिए स्क्रॉल करें',
    deck_e: 'जल्द निकल रहे हैं', deck_h: 'अगले ट्रिप स्वाइप करके देखें।', deck_hint: 'टिकट स्वाइप करें', deck_p: 'हर टिकट पर तारीख, बची सीटें और महिलाओं के लिए रखी सीटें दिखती हैं। पूरा प्लान देखने के लिए टिकट पर टैप करें।',
    how_e: 'कैसे काम करता है', how_h: 'योजना से ऐसे ग्रुप तक, जिसके साथ फिर घूमें, चार मील के पत्थर।', km: 'कि.मी.',
    s1h: 'पासपोर्ट बनाएँ', s1p: 'अकाउंट बनाएँ और बताएँ आप कैसे घूमते हैं। आपकी पसंद और वाइब चेक से आपके जैसे यात्री मिलते हैं।',
    s2h: 'ट्रिप या साथी खोजें', s2p: 'होस्टेड ग्रुप ट्रिप देखें, या अपनी ट्रेन या बस पोस्ट करके उसी यात्रा के लोग खोजें।',
    s3h: 'सीट माँगें', s3p: 'होस्ट को छोटा नोट भेजें। मंज़ूरी के बाद 24 घंटे में भुगतान करें। हर ट्रिप पर दिखता है कितने लोग जा रहे हैं।',
    s4h: 'घूमें, फिर याद रखें', s4p: 'ग्रुप को लाइव लोकेशन और SOS वाला ट्रिप रूम मिलता है। बाद में ट्रिप आपके पासपोर्ट में आपकी फ़ोटो के साथ दर्ज होता है।',
    f_e: 'सफ़र के लिए', f_h: 'सोलो यात्री को जो चाहिए, सब एक जगह।',
    f1h: 'यात्रियों का नक्शा', f1p: 'यात्रियों की पोस्ट से बना भारत का नक्शा: लोग कहाँ जा रहे हैं, धोखाधड़ी, सड़क और मौसम अलर्ट।',
    f2h: 'एक ट्रेन, एक बस', f2p: 'ट्रेन नंबर और तारीख पोस्ट करें। उसी ट्रेन के लोग अनुरोध भेज सकते हैं, चैट स्वीकार करने के बाद।',
    f3h: 'संचारी पासपोर्ट', f3p: 'हर जगह की मुहर, मदद के लिए बैज, और साल के अंत में आपकी यात्रा का सार।',
    f4h: 'सुरक्षा साथ में', f4p: 'महिलाओं के लिए सीटें, फ़ैमिली लिंक, हर ट्रिप रूम में SOS, और हर रिपोर्ट की जाँच।',
    proof_e: 'ऐप से सीधे', proof_h: 'असली आँकड़े, लोग जुड़ते ही बदलते हैं।', proof_p: 'ये आँकड़े सीधे संचारी से आते हैं और यात्रियों व होस्ट के जुड़ने पर बदलते हैं। ग्लोब घुमाने के लिए खींचें।',
    st_members: 'पासपोर्ट वाले यात्री', st_cities: 'अब तक के होम शहर', st_hosts: 'जुड़े होस्ट', st_trips: 'लिस्ट हुए ट्रिप',
    host_e: 'होस्ट के लिए', host_h: 'ऐसे ट्रिप कराएँ जिनकी लोग बात करें।', host_p: 'अपने ट्रिप डालें और तय करें कौन जुड़ेगा। यात्री संचारी को भुगतान करते हैं, और रद्द होने पर रिफ़ंड संचारी संभालता है।', host_cta: 'संचारी पर होस्ट करें',
    hp1: 'जुड़ने वाले हर यात्री को आप मंज़ूरी देते हैं।', hp2: 'भुगतान और रिफ़ंड संचारी के ज़रिए होते हैं।', hp3: 'भरी सीटें और ग्रुप की बनावट एक नज़र में देखें।',
    from: '{city} से', seats: '{n} सीटें बाकी', full: 'भर गया', women: '{n} महिलाओं के लिए',
    wl_e: 'फ़ाउंडिंग मेंबर', wl_h: 'पहले 1,000 पासपोर्ट फ़ाउंडिंग पासपोर्ट हैं।', wl_p: 'फ़ाउंडिंग मेंबर को हर ट्रिप ड्रॉप में पहला मौका, लॉन्च शहरों के फ़ायदे और हमेशा रहने वाला मेंबर नंबर मिलता है।',
    wl_next: 'अगला पासपोर्ट', wl_claim: 'पासपोर्ट № {n} लें', wl_left: '{n} फ़ाउंडिंग पासपोर्ट बाकी', wl_in: '{n} यहाँ', wl_bar: 'फ़ाउंडिंग पासपोर्ट № {n} खाली है', wl_bar_cta: 'लें',
    end_e: 'आपका अगला पड़ाव', end_h: 'सफ़र एक पासपोर्ट से शुरू होता है।', end_p: 'एक बार बनाएँ, और यह पहली मुहर से लेकर संचारी के साथ आपका हर ट्रिप याद रखेगा।',
    ft_trav: 'यात्री', ft_host: 'होस्ट', ft_legal: 'कानूनी', host_login: 'होस्ट लॉग इन', terms: 'शर्तें', privacy: 'गोपनीयता', credits: 'क्रेडिट',
    ft_made: 'भारत में बना, अकेले घूमने वालों के लिए।', ft_top: 'शुरुआत पर वापस',
  },
}
const fill = (s: string, v: Record<string, string | number>) => Object.entries(v).reduce((a, [k, x]) => a.split(`{${k}}`).join(String(x)), s)
type NextDrop = { drop_at: string; title: string; place: string } | null
type Founding = { members: number; cities: Record<string, number>; hosts: number; trips: number }
type Copy = typeof C['en']
const CAP = 1000
const LAUNCH = { en: ['Bengaluru', 'Chennai', 'Hyderabad', 'Mumbai'], hi: ['बेंगलुरु', 'चेन्नई', 'हैदराबाद', 'मुंबई'] }
const HUBS: [number, number][] = [[12.97, 77.59], [13.08, 80.27], [17.39, 78.49], [19.08, 72.88], [28.61, 77.21], [22.57, 88.36], [15.49, 73.83], [10.09, 77.06], [32.24, 77.19], [26.91, 75.79], [34.15, 77.58], [11.41, 76.7], [25.32, 82.97], [27.33, 88.61]]
const SEC = 'mx-auto max-w-6xl px-5 py-20 sm:py-28'

export default function Landing() {
  const { lang } = useT(); const c = C[lang]
  const reduce = useReducedMotion()
  const [trips, setTrips] = useState<Trip[]>([])
  const [counts, setCounts] = useState<Record<string, Counts>>({})
  const [drop, setDrop] = useState<NextDrop>(null)
  const [fs, setFs] = useState<Founding | null>(null)
  const [bar, setBar] = useState(false)
  const [hideHead, setHideHead] = useState(false)
  const cd = useCountdown(drop?.drop_at)
  const wide = useWide()
  const still = reduce || !wide
  const { scrollY, scrollYProgress } = useScroll()
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 40 })
  const heroY = useTransform(scrollY, [0, 700], [0, -90])
  const heroFade = useTransform(scrollY, [0, 500], [1, 0.2])
  const sceneY = useTransform(scrollY, [0, 700], [0, 60])
  useEffect(() => {
    sb.from('sn_trips').select(TRIP_SELECT).eq('status', 'published').gte('start_date', new Date().toISOString().slice(0, 10)).order('start_date').limit(8)
      .then(async ({ data }) => { const l = (data ?? []) as Trip[]; setCounts(await seatCounts(l.map((x) => x.id))); setTrips(l) })
    sb.rpc('sn_next_drop').then(({ data }) => setDrop(data as NextDrop))
    sb.rpc('sn_founding_stats').then(({ data }) => setFs(data as Founding))
  }, [])
  // The header slides away while you read downward and comes back the moment you scroll up.
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0
    setHideHead((h) => (y > 240 && y > prev + 2 ? true : y < prev - 2 ? false : h))
    setBar(y > innerHeight * 0.9)
  })
  const markers = useMemo(() => HUBS.map(([a, b], i) => ({ location: [a, b] as [number, number], size: i < 4 ? 0.07 : 0.04 })), [])
  const places = useMemo(() => {
    const tp = trips.map((t) => (lang === 'hi' && t.place?.name_hi) || t.place?.name).filter((x): x is string => !!x)
    return Array.from(new Set([...LAUNCH[lang], ...tp])).slice(0, 10)
  }, [trips, lang])
  const tripPlaces = useMemo(() => Array.from(new Set(trips.map((t) => (lang === 'hi' && t.place?.name_hi) || t.place?.name || t.start_city).filter((x): x is string => !!x))), [trips, lang])
  const steps = [{ h: c.s1h, p: c.s1p, I: BookOpen }, { h: c.s2h, p: c.s2p, I: TrainFront }, { h: c.s3h, p: c.s3p, I: Ticket }, { h: c.s4h, p: c.s4p, I: Sparkles }]
  const feats = [
    { h: c.f1h, p: c.f1p, I: MapIcon, art: <MapArt reduce={reduce} />, wide: true },
    { h: c.f2h, p: c.f2p, I: TrainFront, art: <TrainArt reduce={reduce} /> },
    { h: c.f3h, p: c.f3p, I: BookOpen, art: <StampArt reduce={reduce} /> },
    { h: c.f4h, p: c.f4p, I: ShieldAlert, art: <SafetyArt reduce={reduce} />, wide: true },
  ]

  return (
    <div className="dark min-h-dvh overflow-x-hidden bg-night-950 text-sand-50">
      <motion.header animate={{ y: hideHead ? '-100%' : '0%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }} className="safe-t fixed inset-x-0 top-0 z-40 border-b border-white/[.06] bg-night-950/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo light to="/" />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <LangSwitch />
            <Link to="/app/login" className="rounded-full px-3 py-2 text-sm font-semibold text-white/80 hover:text-white">{c.login}</Link>
            <Link to="/app/login?signup=1" className="hidden h-10 items-center rounded-xl bg-marigold-500 px-4 text-sm font-extrabold text-ink-900 sm:inline-flex">{c.cta}</Link>
          </div>
        </div>
        {/* how far down the road you are */}
        <motion.div aria-hidden className="absolute inset-x-0 -bottom-px h-[2px] origin-left bg-marigold-500" style={{ scaleX: progress }} />
      </motion.header>

      {/* HERO: kinetic type over a night highway */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-4 px-5 pb-8 pt-24 sm:pt-28 lg:min-h-[100svh] lg:grid-cols-[1.08fr_1fr] lg:gap-10 lg:pb-16">
        <div className="glow pointer-events-none absolute left-1/2 top-1/3 size-[620px] -translate-x-1/2 rounded-full bg-marigold-500/[.07] blur-[140px]" />
        <motion.div style={still ? undefined : { y: heroY, opacity: heroFade }} className="relative z-10">
          <motion.div initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }} className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-[12px] font-semibold text-white/70">
            <span className="relative flex size-2 shrink-0"><span className="absolute inset-0 animate-ping rounded-full bg-marigold-400 opacity-75" /><span className="relative size-2 rounded-full bg-marigold-500" /></span>
            <span className="truncate">{drop ? fill(c.drop, { date: fmtDateTime(drop.drop_at, lang) }) : c.drop_none}</span>
          </motion.div>
          <h1 className="mt-6 font-display text-[clamp(48px,13.5vw,72px)] leading-[.9] sm:text-[92px] lg:text-[108px]" aria-label={`${c.hero_a} ${c.hero_b}`}>
            <Kinetic text={c.hero_a} reduce={reduce} />
            <span className="relative block text-marigold-500">
              <Kinetic text={c.hero_b} reduce={reduce} delay={0.35} />
              <svg aria-hidden viewBox="0 0 300 14" preserveAspectRatio="none" className="mt-1 h-3 w-[86%] max-w-[560px] overflow-visible">
                <motion.path d="M2 8 C 80 2, 180 14, 298 6" stroke="#ffc400" strokeWidth="4" strokeLinecap="round" fill="none"
                  initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.05, duration: 0.9, ease: EASE }} />
              </svg>
            </span>
          </h1>
          <motion.p initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75, duration: 0.8, ease: EASE }} className="mt-6 max-w-lg text-[16.5px] leading-relaxed text-white/65 sm:text-[17px]">{c.sub}</motion.p>
          <motion.div initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8, ease: EASE }} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/app/login?signup=1" className="plunk inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-marigold-500 px-7 text-[16px] font-extrabold text-ink-900">{c.cta}<ArrowRight className="size-5" /></Link>
            <Link to="/app" className="inline-flex h-14 items-center justify-center rounded-xl border border-white/15 px-6 text-[15px] font-bold text-white/85 transition hover:bg-white/[.05]">{c.look}</Link>
          </motion.div>
          {fs && fs.members >= 2 && <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }} className="mt-5 flex items-center gap-3 text-[13.5px] font-semibold text-white/60">
            <span className="flex -space-x-2">{[0, 1, 2].map((i) => <span key={i} className="grid size-7 place-items-center rounded-full border-2 border-night-950 bg-night-700"><LogoMark size={15} tone="light" /></span>)}</span>
            {fill(c.hero_proof, { n: fs.members.toLocaleString('en-IN') })}
          </motion.div>}
          {cd && !cd.done && <motion.div initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} className="mt-8 flex gap-2" role="timer">
            {([[c.cd_d, cd.d], [c.cd_h, cd.h], [c.cd_m, cd.m], [c.cd_s, cd.s]] as const).map(([k, v]) => <div key={k} className="w-[68px] rounded-2xl border border-white/10 bg-white/[.03] py-2 text-center"><div className="font-mono text-[22px] font-semibold tabular-nums">{String(v).padStart(2, '0')}</div><div className="text-[9.5px] font-bold uppercase tracking-widest text-white/40">{k}</div></div>)}
          </motion.div>}
          <p className="mt-7 max-w-md text-[13px] leading-relaxed text-white/40"><MapPin className="mr-1 inline size-3.5" />{c.cities}</p>
        </motion.div>
        <motion.div style={still ? undefined : { y: sceneY }} className="relative -mx-5 sm:mx-0">
          <HighwayScene reduce={reduce} places={places} />
        </motion.div>
        <motion.a href="#trips" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }} className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-2 text-[12px] font-semibold text-white/40 hover:text-white/70 lg:flex">
          <motion.span animate={reduce ? undefined : { y: [0, 4, 0] }} transition={{ duration: 1.6, repeat: Infinity }}><ArrowDown className="size-4" /></motion.span>{c.scroll}
        </motion.a>
      </section>

      {/* real trip places roll past like roadside signs */}
      {tripPlaces.length >= 3 && <Signs places={tripPlaces} />}

      {/* SWIPE DECK: trips as tickets, no photos */}
      {trips.length > 0 && <section id="trips" className={`${SEC} scroll-mt-16`}>
        <Head e={c.deck_e} h={c.deck_h} p={c.deck_p} />
        <Deck trips={trips} counts={counts} c={c} />
      </section>}

      <RoadLine />

      {/* HOW IT WORKS: a road with four milestones, drawn as you scroll */}
      <section id={trips.length ? undefined : 'trips'} className={`${SEC} scroll-mt-16`}>
        <Head e={c.how_e} h={c.how_h} />
        <div className="mx-auto max-w-3xl"><RoadStory steps={steps} km={c.km} reduce={reduce} /></div>
      </section>

      {fs && <Proof fs={fs} c={c} markers={markers} />}
      {fs && <Founders fs={fs} c={c} />}

      <RoadLine />

      {/* FEATURES: a bento of drawn panels */}
      <section className={SEC}>
        <Head e={c.f_e} h={c.f_h} />
        <div className="mt-12 grid gap-4 lg:grid-cols-5">
          {feats.map((f, i) => (
            <Reveal key={f.h} delay={(i % 2) * 0.08} className={f.wide ? 'lg:col-span-3' : 'lg:col-span-2'}>
              <FeatureCard {...f} />
            </Reveal>))}
        </div>
      </section>

      {/* HOSTS */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:pb-28">
        <Reveal className="relative overflow-hidden rounded-[36px] border border-white/10 bg-gradient-to-br from-night-800 to-night-900 p-7 sm:p-12">
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-16 font-display text-[260px] leading-none text-white/[.03]">H</div>
          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <div className="eyebrow text-marigold-400">{c.host_e}</div>
              <h2 className="mt-3 font-display text-[40px] leading-[.98] sm:text-[56px]">{c.host_h}</h2>
              <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/65">{c.host_p}</p>
              <Link to="/host/login" className="plunk mt-8 inline-flex h-14 items-center gap-2 rounded-xl bg-marigold-500 px-7 font-extrabold text-ink-900">{c.host_cta}<ArrowRight className="size-5" /></Link>
            </div>
            <ul className="space-y-3">
              {[c.hp1, c.hp2, c.hp3].map((x, i) => (
                <motion.li key={x} initial={reduce ? false : { opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.15 + i * 0.1, duration: 0.6, ease: EASE }}
                  className="flex items-start gap-3 rounded-2xl border border-white/[.07] bg-white/[.03] p-4 text-[15px] leading-snug text-white/80">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-marigold-500 text-ink-900"><Check className="size-3.5" strokeWidth={3} /></span>{x}
                </motion.li>))}
            </ul>
          </div>
        </Reveal>
      </section>

      <FinalCta c={c} fs={fs} reduce={reduce} />

      {/* on phones, a slim bar keeps the next founding number in reach once the hero is gone */}
      <AnimatePresence>{fs && bar && fs.members < CAP && (
        <motion.div className="safe-b fixed inset-x-0 bottom-0 z-40 px-4 pb-3 lg:hidden" initial={{ y: 100 }} animate={{ y: 0 }} exit={{ y: 100 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
          <Link to="/app/login?signup=1" className="mx-auto flex h-14 max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-night-800/90 pl-4 pr-1.5 shadow-[0_20px_40px_-10px_rgba(0,0,0,.8)] backdrop-blur-xl">
            <LogoMark size={26} foil /><span className="flex-1 truncate text-[14px] font-bold">{fill(c.wl_bar, { n: String(fs.members + 1).padStart(4, '0') })}</span>
            <span className="rounded-xl bg-marigold-500 px-4 py-2.5 text-sm font-extrabold text-ink-900">{c.wl_bar_cta}</span>
          </Link>
        </motion.div>)}
      </AnimatePresence>

      <Footer c={c} />
    </div>
  )
}

/** True on screens at least 1024px wide; parallax and fades run only there so phone readers keep full contrast. */
function useWide() {
  const q = '(min-width: 1024px)'
  const [w, setW] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q); const on = () => setW(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on) }, [])
  return w
}

/** A headline line whose letters rise and settle one after another, like a sign being put up. */
function Kinetic({ text, reduce, delay = 0 }: { text: string; reduce: boolean | null; delay?: number }) {
  const words = text.split(' ')
  // Letters only for Latin script; Devanagari matras must stay with their letter, so those lines move word by word.
  const latin = /^[\u0000-\u024F\u2018-\u201D]*$/.test(text)
  let n = 0
  return (
    <span className="block" aria-hidden>
      {words.map((w, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {(latin ? Array.from(w) : [w]).map((ch, ci) => {
            const k = n++
            return (
              <span key={ci} className="inline-block overflow-hidden pb-[.08em] align-bottom">
                <motion.span className="inline-block" initial={reduce ? false : { y: '105%', rotate: 8 }} animate={{ y: 0, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 24, delay: delay + k * (latin ? 0.028 : 0.12) }}>{ch}</motion.span>
              </span>
            )
          })}
          {wi < words.length - 1 && '\u00a0'}
        </span>
      ))}
    </span>
  )
}

/** Eyebrow, headline and an optional line, used at the top of every section. */
function Head({ e, h, p }: { e: string; h: string; p?: string }) {
  return (
    <Reveal>
      <div className="eyebrow flex items-center gap-2 text-marigold-400"><span className="h-px w-6 bg-marigold-500" />{e}</div>
      <h2 className="mt-4 max-w-3xl font-display text-[40px] leading-[.98] sm:text-[60px]">{h}</h2>
      {p && <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-white/60">{p}</p>}
    </Reveal>
  )
}

/** A dashed centre line that paints itself across the page between sections. */
function RoadLine() {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden className="mx-auto max-w-6xl px-5">
      <motion.div className="h-[3px] origin-left bg-[repeating-linear-gradient(90deg,#ffc400_0_22px,transparent_22px_40px)] opacity-70"
        initial={reduce ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, margin: '-10% 0px' }} transition={{ duration: 1.4, ease: EASE }} />
    </div>
  )
}

/** Places from the trips that are live right now, rolling past in a band. */
function Signs({ places }: { places: string[] }) {
  const row = [...places, ...places]
  return (
    <div aria-hidden className="relative overflow-hidden border-y border-white/[.06] bg-night-900 py-4 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="marquee flex w-max items-center gap-8 pr-8">
        {[...row, ...row].map((p, i) => (
          <span key={i} className="flex items-center gap-8 font-display text-[22px] uppercase tracking-wide text-white/70 sm:text-[28px]">
            {p}<span className="inline-block h-3 w-2 rounded-t-full bg-marigold-500" />
          </span>))}
      </div>
    </div>
  )
}

/** Live counts from sn_founding_stats beside the globe. Tiles with nothing to show yet stay hidden. */
function Proof({ fs, c, markers }: { fs: Founding; c: Copy; markers: { location: [number, number]; size: number }[] }) {
  const homeCities = Object.values(fs.cities ?? {}).filter((n) => n > 0).length
  const tiles = ([[fs.members, c.st_members], [homeCities, c.st_cities], [fs.hosts, c.st_hosts], [fs.trips, c.st_trips]] as const).filter(([v]) => (v ?? 0) > 0)
  if (!tiles.length) return null
  return (
    <section className={SEC}>
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <Head e={c.proof_e} h={c.proof_h} p={c.proof_p} />
          <div className="mt-10 grid grid-cols-2 gap-3">
            {tiles.map(([v, l], i) => (
              <Reveal key={l} delay={i * 0.08} className="rounded-[24px] border border-white/[.08] bg-white/[.03] p-5">
                <div className="font-display text-[46px] leading-none text-sand-50 sm:text-[56px]"><Ticker value={v} /></div>
                <div className="mt-3 text-[13px] font-semibold leading-snug text-white/55">{l}</div>
              </Reveal>))}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[520px]">
          <ErrorBoundary><Globe markers={markers} /></ErrorBoundary>
          <div className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_120px_40px_var(--night-950)]" />
        </div>
      </div>
    </section>
  )
}

/** The last call: the traveller walks across the page as you scroll to the end. */
function FinalCta({ c, fs, reduce }: { c: Copy; fs: Founding | null; reduce: boolean | null }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const x = useTransform(scrollYProgress, [0, 1], ['-5%', '88%'])
  const line = useTransform(scrollYProgress, [0, 1], [0, 1])
  const next = fs ? String(fs.members + 1).padStart(4, '0') : null
  return (
    <section ref={ref} className="relative overflow-hidden border-t border-white/[.06] bg-gradient-to-b from-night-950 via-night-900 to-night-950 px-5 pb-20 pt-24 sm:pb-28 sm:pt-32">
      <div className="glow pointer-events-none absolute left-1/2 top-0 size-[520px] -translate-x-1/2 rounded-full bg-marigold-500/[.08] blur-[120px]" />
      <div className="relative mx-auto max-w-4xl text-center">
        <Reveal>
          <div className="eyebrow text-marigold-400">{c.end_e}</div>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-[48px] leading-[.95] sm:text-[84px]">{c.end_h}</h2>
          <p className="mx-auto mt-5 max-w-lg text-[16px] leading-relaxed text-white/60">{c.end_p}</p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/app/login?signup=1" className="plunk inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-marigold-500 px-8 text-[16px] font-extrabold text-ink-900 sm:w-auto">{next && fs && fs.members < CAP ? fill(c.wl_claim, { n: next }) : c.cta}<ArrowRight className="size-5" /></Link>
            <Link to="/app" className="inline-flex h-14 w-full items-center justify-center rounded-xl border border-white/15 px-6 text-[15px] font-bold text-white/85 transition hover:bg-white/[.05] sm:w-auto">{c.look}</Link>
          </div>
        </Reveal>
      </div>
      <div aria-hidden className="relative mx-auto mt-16 h-24 max-w-6xl">
        <div className="absolute inset-x-0 bottom-3 h-[3px] bg-[repeating-linear-gradient(90deg,rgba(244,241,234,.12)_0_22px,transparent_22px_40px)]" />
        <motion.div className="absolute inset-x-0 bottom-3 h-[3px] origin-left bg-[repeating-linear-gradient(90deg,#ffc400_0_22px,transparent_22px_40px)]" style={{ scaleX: reduce ? 1 : line }} />
        <motion.div className="absolute bottom-3" style={{ left: reduce ? '45%' : x }}><Walker size={84} reduce={reduce} /></motion.div>
      </div>
    </section>
  )
}

function Footer({ c }: { c: Copy }) {
  const col = (title: string, links: [string, string][]) => (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-[.22em] text-white/35">{title}</div>
      <ul className="mt-4 space-y-3 text-[14.5px] font-medium text-white/70">{links.map(([l, to]) => <li key={to + l}><Link to={to} className="transition hover:text-marigold-400">{l}</Link></li>)}</ul>
    </div>
  )
  return (
    <footer className="border-t border-white/[.07] px-5 pb-28 pt-14 lg:pb-12">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo light to="/" />
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-white/45">{c.ft_made}</p>
            <div className="mt-5"><LangSwitch /></div>
          </div>
          {col(c.ft_trav, [[c.cta, '/app/login?signup=1'], [c.look, '/app'], [c.login, '/app/login']])}
          {col(c.ft_host, [[c.host_cta, '/host/login?signup=1'], [c.host_login, '/host/login']])}
          {col(c.ft_legal, [[c.terms, '/terms'], [c.privacy, '/privacy'], [c.credits, '/credits']])}
        </div>
        <div aria-hidden className="relative mt-14 select-none overflow-hidden">
          <div className="font-display text-[23vw] lowercase leading-[.78] text-white/[.05] [font-stretch:115%] lg:text-[232px]">sanchaari</div>
          <div className="mt-3 h-[3px] bg-[repeating-linear-gradient(90deg,#ffc40055_0_22px,transparent_22px_40px)]" />
        </div>
        <div className="mt-6 flex flex-col justify-between gap-3 text-[12.5px] text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} Sanchaari</span>
          <button onClick={() => scrollTo({ top: 0, behavior: 'smooth' })} className="self-start text-left font-semibold hover:text-white/70 sm:self-auto">{c.ft_top} ↑</button>
        </div>
      </div>
    </footer>
  )
}

/** A feature panel with a drawn illustration on top. It leans toward the pointer on desktop. */
function FeatureCard({ h, p, I, art }: { h: string; p: string; I: ComponentType<{ className?: string }>; art: ReactNode }) {
  const rx = useMotionValue(0), ry = useMotionValue(0)
  return (
    <motion.div onPointerMove={(e) => { if (e.pointerType !== 'mouse') return; const r = e.currentTarget.getBoundingClientRect(); ry.set(((e.clientX - r.left) / r.width - 0.5) * 6); rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6) }} onPointerLeave={() => { animate(rx, 0); animate(ry, 0) }}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }} className="group relative flex h-full flex-col overflow-hidden rounded-[30px] border border-white/[.08] bg-gradient-to-br from-white/[.05] to-white/[.01] p-6 transition-colors duration-500 hover:border-marigold-500/30 sm:p-8">
      <div className="h-36 sm:h-40">{art}</div>
      <div className="mt-6 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-white/[.07] text-marigold-400"><I className="size-5" /></span><h3 className="font-display text-[26px] leading-none sm:text-[30px]">{h}</h3></div>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-white/60">{p}</p>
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
    <section className="mx-auto max-w-6xl px-5 pb-20 sm:pb-28">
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
