import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Mountain, Waves, Leaf, Wallet, Bike, Landmark, UtensilsCrossed, Trees, MountainSnow, ShieldCheck } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, initials, weekends } from '../../lib/format'
import { Button, Spinner } from '../../components/ui'
import { VIBES } from './Explore'
import { Ticker, EASE } from '../../components/fx'

/*
  The Sanchaari passport: onboarding as a physical object, in the spirit of Drip Club's
  sealed style profile. You open the cover, fill a page per chapter, and the last page gets
  stamped with your home city and your real member number.
*/

const CITIES = [
  { en: 'Bengaluru', local: 'ಬೆಂಗಳೂರು', hi: 'बेंगलुरु' },
  { en: 'Chennai', local: 'சென்னை', hi: 'चेन्नई' },
  { en: 'Hyderabad', local: 'హైదరాబాద్', hi: 'हैदराबाद' },
  { en: 'Mumbai', local: 'मुंबई', hi: 'मुंबई' },
]
const VIBE_ICON: Record<string, typeof Mountain> = { trek: Mountain, beach: Waves, slow: Leaf, budget: Wallet, ride: Bike, culture: Landmark, food: UtensilsCrossed, nature: Trees, mountains: MountainSnow }
const STICKER_TONE = ['bg-marigold-500 text-ink-900', 'bg-teal-700 text-white', 'bg-[#c2410c] text-white', 'bg-ink-900 text-marigold-400', 'bg-[#e8d5b5] text-ink-900', 'bg-[#4d7c0f] text-white']

const L = {
  en: {
    cover_sub: 'Travel solo, never alone', open: 'Tap to open your passport', preview: 'Preview: nothing you enter here is saved',
    c1: 'The holder', c1q: 'What should people call you?', name: 'Your name', handle: 'Your handle',
    c2: 'Home base', c2q: 'Where do you usually set off from?', elsewhere: 'Somewhere else in India', city_ph: 'Type your city',
    c3: 'Travel style', c3q: 'Pick what pulls you out of the house. Up to six.',
    c4: 'Free weekends', c4q: 'Punch the weekends you could leave. Hosts and friends see you are free, nothing else.', sat: 'Sat',
    c5: 'Safety', c5q: 'Someone we can point you to in an emergency. Only you can see this.', em_name: 'Emergency contact name', em_phone: 'Their phone number',
    women_only: 'Show my profile only to my followers and to women', skip: 'Skip for now',
    c6: 'Ready to issue', c6q: 'Check your page, then stamp it.', stamp: 'Stamp my passport', issued: 'Issued', member: 'Member no.', founding: 'Founding member',
    enter: 'Enter Sanchaari', next: 'Next', back: 'Back', styles_none: 'No style picked yet', handle_bad: 'Use 3 to 24 small letters, numbers, dots or underscores', handle_taken: 'That handle is taken. Try another.',
  },
  hi: {
    cover_sub: 'अकेले घूमें, पर अकेले नहीं', open: 'अपना पासपोर्ट खोलने के लिए टैप करें', preview: 'प्रीव्यू: यहाँ भरी जानकारी सेव नहीं होगी',
    c1: 'धारक', c1q: 'लोग आपको किस नाम से बुलाएँ?', name: 'आपका नाम', handle: 'आपका हैंडल',
    c2: 'घर', c2q: 'आप आमतौर पर कहाँ से निकलते हैं?', elsewhere: 'भारत में कहीं और', city_ph: 'अपना शहर लिखें',
    c3: 'घूमने का अंदाज़', c3q: 'जो चीज़ें आपको घर से बाहर खींचती हैं, चुनें। छह तक।',
    c4: 'खाली वीकेंड', c4q: 'जिन वीकेंड पर आप निकल सकते हैं, उन पर पंच करें।', sat: 'शनि',
    c5: 'सुरक्षा', c5q: 'इमरजेंसी में किससे संपर्क करें। यह सिर्फ़ आप देख सकते हैं।', em_name: 'इमरजेंसी संपर्क का नाम', em_phone: 'उनका फ़ोन नंबर',
    women_only: 'मेरी प्रोफ़ाइल सिर्फ़ मेरे फ़ॉलोअर्स और महिलाओं को दिखे', skip: 'अभी छोड़ें',
    c6: 'जारी करने को तैयार', c6q: 'अपना पेज देखें, फिर मुहर लगाएँ।', stamp: 'पासपोर्ट पर मुहर लगाएँ', issued: 'जारी', member: 'सदस्य संख्या', founding: 'फ़ाउंडिंग मेंबर',
    enter: 'संचारी में चलें', next: 'आगे', back: 'पीछे', styles_none: 'अभी कोई अंदाज़ नहीं चुना', handle_bad: '3 से 24 छोटे अक्षर, अंक, डॉट या अंडरस्कोर', handle_taken: 'यह हैंडल किसी और का है।',
  },
}

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 20)

export default function Passport() {
  const { me, refresh } = useAuth(); const { t, lang } = useT(); const nav = useNavigate()
  const [qs] = useSearchParams()
  const reduce = useReducedMotion()
  const s = L[lang]
  const preview = qs.get('preview') === '1' || !!me?.profile.is_sample
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [f, setF] = useState({ name: '', handle: '', city: '', other: false, styles: [] as string[], free: [] as string[], em_name: '', em_phone: '', women: false })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [stamped, setStamped] = useState<{ no: number; at: string } | null>(null)
  const sats = useMemo(() => weekends(8), [])

  useEffect(() => {
    if (!me) return
    const p = me.profile
    setF((x) => ({ ...x, name: preview ? '' : p.name ?? '', handle: preview ? '' : p.handle ?? '', city: preview ? '' : p.home_city ?? '', styles: preview ? [] : p.travel_styles ?? [], free: preview ? [] : p.free_weekends ?? [], em_name: preview ? '' : me.private?.emergency_name ?? '', em_phone: preview ? '' : me.private?.emergency_phone ?? '', women: !preview && p.visibility === 'women_followers' }))
  }, [me?.profile.id]) // eslint-disable-line

  if (!me) return <div className="grid min-h-dvh place-items-center bg-night-950"><Spinner /></div>

  const chapters = [s.c1, s.c2, s.c3, s.c4, s.c5, s.c6]
  const go = (n: number) => { setErr(''); setDir(n > step ? 1 : -1); setStep(n) }
  const canNext = [f.name.trim().length > 1 && /^[a-z0-9_.]{3,24}$/.test(f.handle), f.city.trim().length > 1, true, true, true, true][step]

  async function issue() {
    setBusy(true); setErr('')
    let no = 0
    if (preview) {
      const { data } = await sb.rpc('sn_member_number'); no = (data as number) || 1
    } else {
      const { data, error } = await sb.rpc('sn_issue_passport', { p_name: f.name, p_handle: f.handle, p_city: f.city, p_styles: f.styles, p_free: f.free, p_visibility: f.women ? 'women_followers' : 'everyone', p_em_name: f.em_name || null, p_em_phone: f.em_phone || null })
      if (error) { setBusy(false); setErr(error.message.includes('handle_taken') ? s.handle_taken : error.message.includes('handle_bad') ? s.handle_bad : t('something_wrong')); go(0); return }
      no = (data as { member_no: number }).member_no
    }
    setBusy(false)
    if ('vibrate' in navigator) navigator.vibrate?.([10, 40, 30])
    setStamped({ no, at: new Date().toISOString() })
  }
  async function enter() { if (!preview) await refresh(); nav('/app', { replace: true }) }

  const cityLabel = (c: string) => { const x = CITIES.find((y) => y.en === c); return x ? (lang === 'hi' ? x.hi : x.en) : c }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-night-950 px-4 py-8 text-sand-50">
      {/* ambient light */}
      <div className="glow pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-teal-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-32 size-[420px] rounded-full bg-marigold-500/15 blur-[110px]" />

      {preview && <div className="absolute inset-x-0 top-3 z-20 mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/60 backdrop-blur">{s.preview}</div>}

      <div className="relative w-full max-w-[400px] [perspective:1600px]">
        <AnimatePresence mode="wait">
          {!open ? (
            <motion.button key="cover" type="button" onClick={() => setOpen(true)}
              initial={reduce ? false : { opacity: 0, y: 40, rotateX: 18 }} animate={{ opacity: 1, y: 0, rotateX: 0 }}
              exit={{ rotateY: -105, opacity: 0, transition: { duration: 0.75, ease: EASE } }}
              transition={{ duration: 1.1, ease: EASE }}
              whileHover={{ rotateY: -6, rotateX: 4 }} whileTap={{ scale: 0.98 }}
              style={{ transformOrigin: 'left center' }}
              className="relative mx-auto block aspect-[5/7] w-[min(82vw,340px)] overflow-hidden rounded-[22px] text-left shadow-[0_40px_80px_-30px_rgba(0,0,0,.9),inset_0_0_0_1px_rgba(255,255,255,.06)]">
              <Leather />
              <div className="relative flex h-full flex-col items-center justify-between px-6 py-10 text-center">
                <div className="eyebrow text-[10px] text-marigold-400/90">Sanchaari</div>
                <div className="flex flex-col items-center">
                  <Emblem />
                  <div className="mt-6 font-display text-[40px] leading-none text-marigold-400 [text-shadow:0_1px_0_rgba(0,0,0,.6),0_-1px_0_rgba(255,220,150,.25)]">Passport</div>
                  <div className="mt-3 text-[11px] font-semibold uppercase tracking-[.3em] text-marigold-400/70">{s.cover_sub}</div>
                </div>
                <motion.div animate={reduce ? {} : { y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 2.2 }} className="text-[12px] font-semibold text-white/55">{s.open}</motion.div>
              </div>
            </motion.button>
          ) : !stamped ? (
            <motion.div key="book" initial={reduce ? false : { opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, ease: EASE }}>
              {/* chapter progress */}
              <div className="mb-4 flex items-center gap-3">
                <button onClick={() => (step === 0 ? setOpen(false) : go(step - 1))} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 active:scale-90" aria-label={s.back}><ArrowLeft className="size-5" /></button>
                <div className="flex flex-1 gap-1.5">{chapters.map((_, i) => <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full bg-marigold-500" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ duration: 0.5, ease: EASE }} /></div>)}</div>
              </div>

              <Page>
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div key={step} custom={dir}
                    initial={reduce ? false : { opacity: 0, x: dir * 40, rotateY: dir * -8 }} animate={{ opacity: 1, x: 0, rotateY: 0 }} exit={{ opacity: 0, x: dir * -40 }}
                    transition={{ duration: 0.45, ease: EASE }} className="flex min-h-[460px] flex-col">
                    <div className="flex items-baseline justify-between">
                      <span className="eyebrow text-teal-800">{String(step + 1).padStart(2, '0')} · {chapters[step]}</span>
                      <span className="font-mono text-[10px] text-ink-500">SN·{String(step + 1).padStart(3, '0')}</span>
                    </div>
                    <h1 className="mt-3 font-display text-[32px] leading-[1.05] text-ink-900">{[s.c1q, s.c2q, s.c3q, s.c4q, s.c5q, s.c6q][step]}</h1>
                    <div className="mt-6 flex-1">
                      {step === 0 && <div className="space-y-4">
                        <PaperField label={s.name}><input type="text" name="full-name" autoComplete="name" autoFocus className="pp-input" value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value, handle: f.handle && f.handle !== slug(f.name) ? f.handle : slug(e.target.value) })} /></PaperField>
                        <PaperField label={s.handle}><div className="flex items-center"><span className="text-ink-500">@</span><input type="text" name="handle" autoComplete="off" autoCapitalize="none" spellCheck={false} className="pp-input" value={f.handle} maxLength={24} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '') })} /></div></PaperField>
                        {err && <p className="text-sm font-semibold text-red-700">{err}</p>}
                      </div>}
                      {step === 1 && <div className="grid grid-cols-2 gap-2.5">
                        {CITIES.map((c, i) => { const on = f.city === c.en && !f.other; return (
                          <motion.button key={c.en} type="button" onClick={() => setF({ ...f, city: c.en, other: false })} whileTap={{ scale: 0.95 }}
                            initial={reduce ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06, ease: EASE, duration: 0.5 }}
                            className={`relative overflow-hidden rounded-2xl border p-3.5 text-left transition ${on ? 'border-ink-900 bg-ink-900 text-sand-50' : 'border-ink-900/15 bg-white/50 text-ink-900'}`}>
                            <div className={`font-display text-[26px] leading-none ${on ? 'text-marigold-400' : 'text-teal-800'}`}>{c.local}</div>
                            <div className="mt-2 text-[13px] font-bold">{lang === 'hi' ? c.hi : c.en}</div>
                            {on && <motion.span layoutId="city-check" className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-marigold-500 text-ink-900"><Check className="size-3.5" strokeWidth={3} /></motion.span>}
                          </motion.button>) })}
                        <button type="button" onClick={() => setF({ ...f, other: true, city: CITIES.some((c) => c.en === f.city) ? '' : f.city })} className={`col-span-2 rounded-2xl border p-3.5 text-left text-[14px] font-bold transition ${f.other ? 'border-ink-900 bg-white text-ink-900' : 'border-dashed border-ink-900/25 text-ink-700'}`}>
                          {f.other ? <input autoFocus className="pp-input !border-0 !p-0" placeholder={s.city_ph} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /> : s.elsewhere}
                        </button>
                      </div>}
                      {step === 2 && <div className="flex flex-wrap gap-2.5">
                        {VIBES.map((v, i) => { const on = f.styles.includes(v); const Icon = VIBE_ICON[v] ?? Leaf; const rot = ((i * 37) % 11) - 5; return (
                          <motion.button key={v} type="button" whileTap={{ scale: 0.9 }}
                            animate={on ? { rotate: rot, scale: [1.25, 1], y: 0 } : { rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 14 }}
                            onClick={() => setF({ ...f, styles: on ? f.styles.filter((x) => x !== v) : f.styles.length >= 6 ? f.styles : [...f.styles, v] })}
                            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-extrabold transition ${on ? `${STICKER_TONE[i % STICKER_TONE.length]} shadow-[0_6px_0_-1px_rgba(0,0,0,.25)]` : 'border border-ink-900/15 bg-white/40 text-ink-700'}`}>
                            <Icon className="size-4" />{t('v_' + v)}
                          </motion.button>) })}
                      </div>}
                      {step === 3 && <div className="grid grid-cols-4 gap-2">
                        {sats.map((d) => { const on = f.free.includes(d); return (
                          <motion.button key={d} type="button" whileTap={{ scale: 0.92 }} onClick={() => setF({ ...f, free: on ? f.free.filter((x) => x !== d) : [...f.free, d] })}
                            className={`relative flex aspect-[3/4] flex-col items-center justify-center rounded-xl border-2 border-dashed transition ${on ? 'border-teal-800 bg-teal-800 text-white' : 'border-ink-900/20 bg-white/40 text-ink-900'}`}>
                            <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">{s.sat}</span>
                            <span className="font-display text-[28px] leading-none">{fmtDate(d, lang, { day: 'numeric' })}</span>
                            <span className="text-[11px] font-semibold opacity-80">{fmtDate(d, lang, { month: 'short' })}</span>
                            <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 size-4 rounded-full bg-[#f3ecdf] ring-2 ring-teal-800" />}</AnimatePresence>
                          </motion.button>) })}
                      </div>}
                      {step === 4 && <div className="space-y-4">
                        <PaperField label={s.em_name}><input type="text" name="emergency-name" autoComplete="off" className="pp-input" value={f.em_name} maxLength={60} onChange={(e) => setF({ ...f, em_name: e.target.value })} /></PaperField>
                        <PaperField label={s.em_phone}><input type="tel" name="emergency-phone" autoComplete="off" className="pp-input" inputMode="tel" value={f.em_phone} maxLength={15} onChange={(e) => setF({ ...f, em_phone: e.target.value.replace(/[^0-9+ ]/g, '') })} /></PaperField>
                        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink-900/15 bg-white/50 p-3.5">
                          <input type="checkbox" className="mt-0.5 size-5 accent-teal-800" checked={f.women} onChange={(e) => setF({ ...f, women: e.target.checked })} />
                          <span className="text-[14px] font-semibold text-ink-900"><ShieldCheck className="mr-1 inline size-4 text-teal-800" />{s.women_only}</span>
                        </label>
                      </div>}
                      {step === 5 && <DataPage f={f} cityLabel={cityLabel} styleLabel={(v) => t('v_' + v)} s={s} />}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </Page>

              <div className="mt-5 flex items-center gap-3">
                {step === 4 && <button onClick={() => go(5)} className="px-2 text-sm font-semibold text-white/55">{s.skip}</button>}
                <div className="flex-1" />
                {step < 5
                  ? <Button variant="accent" size="lg" disabled={!canNext} onClick={() => go(step + 1)} className="min-w-36">{s.next}<ArrowRight className="size-5" /></Button>
                  : <Button variant="accent" size="lg" busy={busy} onClick={issue} className="w-full">{s.stamp}</Button>}
              </div>
            </motion.div>
          ) : (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <motion.div animate={reduce ? {} : { x: [0, -6, 5, -3, 0], rotate: [0, -0.6, 0.4, 0] }} transition={{ delay: 0.32, duration: 0.35 }}>
                <Page>
                  <div className="relative min-h-[460px]">
                    <DataPage f={f} cityLabel={cityLabel} styleLabel={(v) => t('v_' + v)} s={s} />
                    <motion.div
                      initial={reduce ? false : { scale: 3.2, opacity: 0, rotate: -28 }} animate={{ scale: 1, opacity: 0.92, rotate: -14 }}
                      transition={{ duration: 0.38, ease: [0.5, 0, 0.75, 0] }}
                      className="pointer-events-none absolute -right-2 bottom-16 grid size-44 place-items-center rounded-full border-[5px] border-double border-[#b4231f] text-center text-[#b4231f] mix-blend-multiply">
                      <div className="absolute inset-2.5 rounded-full border-2 border-[#b4231f]" />
                      <div className="px-4">
                        <div className="text-[9px] font-extrabold uppercase tracking-[.25em]">Sanchaari</div>
                        <div className="mt-0.5 font-display text-[24px] leading-none">{cityLabel(f.city) || 'India'}</div>
                        <div className="mt-1 text-[9px] font-extrabold uppercase tracking-[.18em]">{s.issued} {fmtDate(stamped.at, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                      </div>
                    </motion.div>
                  </div>
                </Page>
              </motion.div>
              <motion.div initial={reduce ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.7, ease: EASE }} className="mt-6 text-center">
                <div className="eyebrow text-marigold-400">{s.founding}</div>
                <div className="mt-1 font-display text-[56px] leading-none">№ <Ticker value={stamped.no} /></div>
                <Button variant="accent" size="lg" onClick={enter} className="mt-6 w-full">{s.enter}<ArrowRight className="size-5" /></Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function Leather() {
  return <>
    <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_30%_10%,#0d6e76_0%,#08454a_45%,#04272a_100%)]" />
    <div className="absolute inset-0 opacity-40 mix-blend-overlay [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='l'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='4'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 -.5'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23l)'/%3E%3C/svg%3E&quot;)]" />
    <div className="absolute inset-3 rounded-[14px] border border-marigold-400/25" />
    <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/45 to-transparent" />
  </>
}

function Emblem() {
  return (
    <svg viewBox="0 0 120 120" className="size-28 drop-shadow-[0_2px_0_rgba(0,0,0,.5)]" aria-hidden>
      <defs><linearGradient id="foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe2a6" /><stop offset=".5" stopColor="#f6b23e" /><stop offset="1" stopColor="#b97a1d" /></linearGradient></defs>
      <circle cx="60" cy="60" r="54" fill="none" stroke="url(#foil)" strokeWidth="2" />
      <circle cx="60" cy="60" r="46" fill="none" stroke="url(#foil)" strokeWidth=".8" strokeDasharray="2 3" />
      <path d="M26 76c13-24 23-34 34-34s21 10 34 34" fill="none" stroke="url(#foil)" strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="40" r="7" fill="url(#foil)" />
      {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="60" y1="18" x2="60" y2="24" stroke="url(#foil)" strokeWidth="1.5" transform={`rotate(${i * 30} 60 60)`} />)}
    </svg>
  )
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#f3ecdf] p-6 text-ink-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
      {/* security pattern, like the fine lines on banknotes */}
      <div className="pointer-events-none absolute inset-0 opacity-[.35] [background:repeating-radial-gradient(circle_at_100%_0%,transparent_0_9px,rgba(10,90,97,.13)_9px_10px)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[.25] [background:repeating-linear-gradient(115deg,transparent_0_14px,rgba(246,178,62,.18)_14px_15px)]" />
      <div className="relative">{children}</div>
      <style>{`.pp-input{width:100%;background:transparent;border:0;border-bottom:1.5px solid rgba(18,24,23,.25);padding:.4rem 0;font-size:20px;font-weight:700;outline:none;color:#121817}.pp-input:focus{border-color:#0a5a61}`}</style>
    </div>
  )
}

function PaperField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{label}</span>{children}</label>
}

function DataPage({ f, cityLabel, styleLabel, s }: { f: { name: string; handle: string; city: string; styles: string[]; free: string[] }; cityLabel: (c: string) => string; styleLabel: (v: string) => string; s: typeof L['en'] }) {
  const mrz = `SNCHR<<${(f.name || 'TRAVELLER').toUpperCase().replace(/[^A-Z]/g, '<').padEnd(26, '<').slice(0, 26)}`
  return (
    <div>
      <div className="flex gap-4">
        <div className="grid h-28 w-24 shrink-0 place-items-center rounded-xl bg-teal-800 font-display text-[40px] text-marigold-400 shadow-inner">{initials(f.name || '?')}</div>
        <div className="min-w-0 space-y-2">
          <Row k={s.name} v={f.name || '—'} big />
          <Row k={s.handle} v={'@' + (f.handle || '—')} />
          <Row k={s.c2} v={cityLabel(f.city) || '—'} />
        </div>
      </div>
      <div className="mt-5">
        <div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{s.c3}</div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">{f.styles.length ? f.styles.map((v) => <span key={v} className="rounded-full bg-ink-900 px-2.5 py-1 text-[12px] font-bold text-sand-50">{styleLabel(v)}</span>) : <span className="text-sm text-ink-500">{s.styles_none}</span>}</div>
      </div>
      <div className="mt-4"><Row k={s.c4} v={String(f.free.length)} /></div>
      <div className="mt-8 break-all font-mono text-[11px] leading-snug tracking-[.12em] text-ink-700/70">{mrz}<br />{(f.handle || 'SANCHAARI').toUpperCase().replace(/[^A-Z0-9]/g, '<').padEnd(18, '<').slice(0, 18)}{'TRAVEL<SOLO<<'}</div>
    </div>
  )
}
function Row({ k, v, big }: { k: string; v: string; big?: boolean }) {
  return <div><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{k}</div><div className={`truncate ${big ? 'font-display text-[26px] leading-tight' : 'text-[15px] font-bold'}`}>{v}</div></div>
}
