import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useDragControls, useMotionValue, useReducedMotion, useTransform, animate, type PanInfo } from 'motion/react'
import { ArrowLeft, ArrowRight, Check, Mountain, Waves, Leaf, Wallet, Bike, Landmark, UtensilsCrossed, Trees, MountainSnow, ShieldCheck, ThumbsDown, Heart } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { fmtDate, initials, weekends } from '../../lib/format'
import { Button, Spinner } from '../../components/ui'
import { CityInput } from '../../components/CityInput'
import { Wordmark } from '../../components/Logo'
import { Meelu } from '../../components/Meelu'
import { VIBES } from './Explore'
import { EASE, WordReveal } from '../../components/fx'
import { RoadScene, RoadProgress, SoundToggle, StampScene, TickUp, CitySlam } from '../../components/onboarding'
import { play, buzz, unlockAudio } from '../../lib/sfx'
import { DISLIKES, LIKES, VIBE_QS, tasteLabel, type VibeAnswers } from '../../lib/vibe'

/*
  Onboarding as a real passport. Swipe the cover open, then swipe each page to turn it.
  The book keeps a little of the page's weight: the leaf lifts and curls with your finger and
  falls back if you let go early. The last page gets stamped with the real member number.
*/

const CITIES = [
  { en: 'Bengaluru', local: 'ಬೆಂಗಳೂರು', hi: 'बेंगलुरु' },
  { en: 'Chennai', local: 'சென்னை', hi: 'चेन्नई' },
  { en: 'Hyderabad', local: 'హైదరాబాద్', hi: 'हैदराबाद' },
  { en: 'Mumbai', local: 'मुंबई', hi: 'मुंबई' },
]
const VIBE_ICON: Record<string, typeof Mountain> = { trek: Mountain, beach: Waves, slow: Leaf, budget: Wallet, ride: Bike, culture: Landmark, food: UtensilsCrossed, nature: Trees, mountains: MountainSnow }

const L = {
  en: {
    cover_sub: 'Travel solo, never alone', open: 'Swipe to open', preview: 'Preview: nothing you enter here is saved',
    c1: 'The holder', c1q: 'What should people call you?', name: 'Your name', handle: 'Your handle',
    c2: 'Home base', c2q: 'Where do you usually set off from?', other_city: 'Or search any city in India',
    c3: 'Travel style', c3q: 'What pulls you out of the house? Pick up to six.',
    c4: 'Loves', c4q: 'What makes a trip for you? Pick up to six.',
    c5: 'Avoids', c5q: 'What would you rather skip? Pick up to four.',
    c6: 'Vibe check', c6q: 'Six quick ones. Swipe or tap your answer.',
    c7: 'Free weekends', c7q: 'Punch the weekends you could leave. People see only that you are free.', sat: 'Sat',
    c8: 'Safety', c8q: 'Someone we can point you to in an emergency. Only you see this.', em_name: 'Emergency contact name', em_phone: 'Their phone number',
    women_only: 'Show my profile only to my followers and to women', skip: 'Skip for now',
    c9: 'Ready to issue', c9q: 'Check your page, then stamp it.', stamp: 'Stamp my passport', issued: 'Issued', member: 'Member no.', founding: 'Founding member',
    enter: 'Enter Sanchaari', next: 'Next', back: 'Back', styles_none: 'No style picked yet', handle_bad: 'Use 3 to 24 small letters, numbers, dots or underscores', handle_taken: 'That handle is taken. Try another.',
    swipe: 'Swipe the page to turn it', vibe_done: 'Vibe check done', q_of: '{a} of {b}',
  },
  hi: {
    cover_sub: 'अकेले घूमें, पर अकेले नहीं', open: 'खोलने के लिए स्वाइप करें', preview: 'प्रीव्यू: यहाँ भरी जानकारी सेव नहीं होगी',
    c1: 'धारक', c1q: 'लोग आपको किस नाम से बुलाएँ?', name: 'आपका नाम', handle: 'आपका हैंडल',
    c2: 'घर', c2q: 'आप आमतौर पर कहाँ से निकलते हैं?', other_city: 'या भारत का कोई भी शहर खोजें',
    c3: 'घूमने का अंदाज़', c3q: 'आपको घर से बाहर क्या खींचता है? छह तक चुनें।',
    c4: 'पसंद', c4q: 'ट्रिप में आपको क्या सबसे अच्छा लगता है? छह तक।',
    c5: 'नापसंद', c5q: 'आप किससे बचना चाहेंगे? चार तक।',
    c6: 'वाइब चेक', c6q: 'छह छोटे सवाल। स्वाइप करें या जवाब पर टैप करें।',
    c7: 'खाली वीकेंड', c7q: 'जिन वीकेंड पर आप निकल सकते हैं, उन पर पंच करें।', sat: 'शनि',
    c8: 'सुरक्षा', c8q: 'इमरजेंसी में किससे संपर्क करें। यह सिर्फ़ आप देखते हैं।', em_name: 'इमरजेंसी संपर्क का नाम', em_phone: 'उनका फ़ोन नंबर',
    women_only: 'मेरी प्रोफ़ाइल सिर्फ़ मेरे फ़ॉलोअर्स और महिलाओं को दिखे', skip: 'अभी छोड़ें',
    c9: 'जारी करने को तैयार', c9q: 'अपना पेज देखें, फिर मुहर लगाएँ।', stamp: 'पासपोर्ट पर मुहर लगाएँ', issued: 'जारी', member: 'सदस्य संख्या', founding: 'फ़ाउंडिंग मेंबर',
    enter: 'संचारी में चलें', next: 'आगे', back: 'पीछे', styles_none: 'अभी कोई अंदाज़ नहीं चुना', handle_bad: '3 से 24 छोटे अक्षर, अंक, डॉट या अंडरस्कोर', handle_taken: 'यह हैंडल किसी और का है।',
    swipe: 'पन्ना पलटने के लिए स्वाइप करें', vibe_done: 'वाइब चेक पूरा', q_of: '{b} में से {a}',
  },
}

const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 20)
type Form = { name: string; handle: string; city: string; styles: string[]; likes: string[]; dislikes: string[]; vibe: VibeAnswers; free: string[]; em_name: string; em_phone: string; women: boolean }

export default function Passport() {
  const { me, refresh } = useAuth(); const { t, lang } = useT(); const nav = useNavigate()
  const [qs] = useSearchParams()
  const reduce = useReducedMotion()
  const s = L[lang]
  const preview = qs.get('preview') === '1' || !!me?.profile.is_sample
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [slam, setSlam] = useState<{ city: string; local?: string } | null>(null)
  const [f, setF] = useState<Form>({ name: '', handle: '', city: '', styles: [], likes: [], dislikes: [], vibe: {}, free: [], em_name: '', em_phone: '', women: false })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [stamped, setStamped] = useState<{ no: number; at: string } | null>(null)
  const sats = useMemo(() => weekends(8), [])

  useEffect(() => {
    if (!me || preview) return
    const p = me.profile
    setF((x) => ({ ...x, name: p.name ?? '', handle: p.handle ?? '', city: p.home_city ?? '', styles: p.travel_styles ?? [], likes: p.likes ?? [], dislikes: p.dislikes ?? [], vibe: (p.vibe ?? {}) as VibeAnswers, free: p.free_weekends ?? [], em_name: me.private?.emergency_name ?? '', em_phone: me.private?.emergency_phone ?? '', women: p.visibility === 'women_followers' }))
  }, [me?.profile.id]) // eslint-disable-line

  if (!me) return <div className="grid min-h-dvh place-items-center bg-night-950"><Spinner /></div>

  const chapters = [s.c1, s.c2, s.c3, s.c4, s.c5, s.c6, s.c7, s.c8, s.c9]
  const questions = [s.c1q, s.c2q, s.c3q, s.c4q, s.c5q, s.c6q, s.c7q, s.c8q, s.c9q]
  const last = chapters.length - 1
  const valid = [f.name.trim().length > 1 && /^[a-z0-9_.]{3,24}$/.test(f.handle), f.city.trim().length > 1, true, true, true, true, true, true, true]
  const go = (n: number) => { unlockAudio(); if (n < 0) { play('page', { pitch: 0.8 }); setOpen(false); return } if (n > last || (n > step && !valid[step])) { play('tap', { pitch: 0.6 }); buzz([10, 40, 10]); return } setErr(''); setDir(n > step ? 1 : -1); setStep(n); play('page', { pitch: n > step ? 1 : 0.85 }); buzz(8) }
  const toggle = (k: 'styles' | 'likes' | 'dislikes', v: string, max: number) => setF((x) => { const on = x[k].includes(v); buzz(on ? 4 : 10); play(on ? 'deselect' : x[k].length >= max ? 'tap' : 'select', { pitch: 0.9 + x[k].length * 0.05 }); return { ...x, [k]: on ? x[k].filter((y) => y !== v) : x[k].length >= max ? x[k] : [...x[k], v] } })

  async function issue() {
    setBusy(true); setErr('')
    let no = 0
    if (preview) {
      const { data } = await sb.rpc('sn_member_number'); no = (data as number) || 1
    } else {
      const { data, error } = await sb.rpc('sn_issue_passport_v13', { p_name: f.name, p_handle: f.handle, p_city: f.city, p_styles: f.styles, p_free: f.free, p_visibility: f.women ? 'women_followers' : 'everyone', p_em_name: f.em_name || null, p_em_phone: f.em_phone || null, p_likes: f.likes, p_dislikes: f.dislikes, p_vibe: f.vibe })
      if (error) { setBusy(false); const h = error.message.includes('handle_taken') ? s.handle_taken : error.message.includes('handle_bad') ? s.handle_bad : ''; setErr(h || t('something_wrong')); if (h) { setDir(-1); setStep(0) } return }
      no = (data as { member_no: number }).member_no
    }
    setBusy(false); buzz([12, 50, 40])
    setStamped({ no, at: new Date().toISOString() })
  }
  async function enter() { if (!preview) await refresh(); nav('/app', { replace: true }) }
  const cityLabel = (c: string) => { const x = CITIES.find((y) => y.en === c); return x ? (lang === 'hi' ? x.hi : x.en) : c }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-night-950 px-4 py-8 text-sand-50">
      <RoadScene step={stamped ? 99 : open ? step : -1} reduce={!!reduce} />
      <AnimatePresence>{slam && <CitySlam key={slam.city} city={slam.city} local={slam.local} onDone={() => setSlam(null)} />}</AnimatePresence>
      {!open && <div className="absolute right-4 top-4 z-20"><SoundToggle /></div>}
      {preview && <div className="absolute inset-x-0 top-3 z-20 mx-auto w-fit rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-white/60 backdrop-blur">{s.preview}</div>}

      <div className="relative w-full max-w-[400px] [perspective:1800px]">
        <AnimatePresence mode="wait">
          {!open ? <Cover key="cover" s={s} reduce={!!reduce} onOpen={() => { unlockAudio(); play('cover'); buzz([6, 30, 14]); setOpen(true) }} />
          : !stamped ? (
            <motion.div key="book" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
              <div className="mb-4 flex items-center gap-3">
                <button onClick={() => go(step - 1)} className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/5 active:scale-90" aria-label={s.back}><ArrowLeft className="size-5" /></button>
                <RoadProgress step={step} total={chapters.length} reduce={!!reduce} />
                <SoundToggle />
              </div>

              <div className="relative">
                {/* the page underneath, so turning a leaf reveals paper rather than darkness */}
                {step < last && <div className="absolute inset-0 translate-x-1 translate-y-1 rounded-[22px] bg-[#e9dfcc] shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)]" />}
                <AnimatePresence mode="popLayout" custom={dir} initial={false}>
                  <BookLeaf key={step} dir={dir} reduce={!!reduce} canNext={valid[step] && step < last} canBack={step > 0} onNext={() => go(step + 1)} onBack={() => go(step - 1)}>
                    <div className="flex min-h-[470px] flex-col">
                      <div className="flex items-baseline justify-between">
                        <span className="eyebrow text-teal-800">{String(step + 1).padStart(2, '0')} · {chapters[step]}</span>
                        <span className="font-mono text-[10px] text-ink-500">SN·{String(step + 1).padStart(3, '0')}</span>
                      </div>
                      <h1 className="mt-3 font-display text-[30px] leading-[1.05] text-ink-900">{reduce ? questions[step] : <WordReveal text={questions[step]} delay={0.25} />}</h1>
                      <div className="mt-5 flex-1">
                        {step === 0 && <div className="space-y-4">
                          <PaperField label={s.name}><input type="text" name="full-name" autoComplete="name" className="pp-input" value={f.name} maxLength={60} onChange={(e) => setF({ ...f, name: e.target.value, handle: f.handle && f.handle !== slug(f.name) ? f.handle : slug(e.target.value) })} /></PaperField>
                          <PaperField label={s.handle}><div className="flex items-center"><span className="text-ink-500">@</span><input type="text" name="handle" autoComplete="off" autoCapitalize="none" spellCheck={false} className="pp-input" value={f.handle} maxLength={24} onChange={(e) => setF({ ...f, handle: e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, '') })} /></div></PaperField>
                          {err && <p className="text-sm font-semibold text-red-700">{err}</p>}
                        </div>}
                        {step === 1 && <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2.5">
                            {CITIES.map((c) => { const on = f.city === c.en; return (
                              <motion.button key={c.en} type="button" onClick={() => { setF({ ...f, city: c.en }); if (f.city !== c.en) setSlam({ city: c.en, local: c.local }) }} whileTap={{ scale: 0.95 }}
                                className={`relative overflow-hidden rounded-2xl border p-3.5 text-left transition ${on ? 'border-ink-900 bg-ink-900 text-sand-50' : 'border-ink-900/15 bg-white/50 text-ink-900'}`}>
                                <div className={`font-display text-[24px] leading-none ${on ? 'text-marigold-400' : 'text-teal-800'}`}>{c.local}</div>
                                <div className="mt-2 text-[13px] font-bold">{lang === 'hi' ? c.hi : c.en}</div>
                                {on && <motion.span layoutId="city-check" className="absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full bg-marigold-500 text-ink-900"><Check className="size-3.5" strokeWidth={3} /></motion.span>}
                              </motion.button>) })}
                          </div>
                          <div className="pp-city"><span className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{s.other_city}</span>
                            <CityInput id="pp-city" value={CITIES.some((c) => c.en === f.city) ? '' : f.city} onChange={(v) => setF({ ...f, city: v })} onPick={(c) => setSlam({ city: c.name })} placeholder={t('city_hint')} className="mt-1" /></div>
                        </div>}
                        {step === 2 && <Chips items={VIBES} on={f.styles} label={(v) => t('v_' + v)} icon={(v) => VIBE_ICON[v]} onToggle={(v) => toggle('styles', v, 6)} />}
                        {step === 3 && <Chips items={LIKES} on={f.likes} label={(v) => tasteLabel(lang, 'l_' + v)} icon={() => Heart} onToggle={(v) => toggle('likes', v, 6)} />}
                        {step === 4 && <Chips items={DISLIKES} on={f.dislikes} label={(v) => tasteLabel(lang, 'd_' + v)} icon={() => ThumbsDown} onToggle={(v) => toggle('dislikes', v, 4)} dark />}
                        {step === 5 && <VibeCheck value={f.vibe} lang={lang} s={s} reduce={!!reduce} onAnswer={(k, a) => { buzz(12); play('select', { pitch: 1 + Object.keys(f.vibe).length * 0.06 }); setF((x) => ({ ...x, vibe: { ...x.vibe, [k]: a } })) }} />}
                        {step === 6 && <div className="grid grid-cols-4 gap-2">
                          {sats.map((d) => { const on = f.free.includes(d); return (
                            <motion.button key={d} type="button" whileTap={{ scale: 0.92 }} onClick={() => { buzz(on ? 4 : 14); play(on ? 'deselect' : 'select'); setF({ ...f, free: on ? f.free.filter((x) => x !== d) : [...f.free, d] }) }}
                              className={`relative flex aspect-[3/4] flex-col items-center justify-center rounded-xl border-2 border-dashed transition ${on ? 'border-teal-800 bg-teal-800 text-white' : 'border-ink-900/20 bg-white/40 text-ink-900'}`}>
                              <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">{s.sat}</span>
                              <span className="font-display text-[28px] leading-none">{fmtDate(d, lang, { day: 'numeric' })}</span>
                              <span className="text-[11px] font-semibold opacity-80">{fmtDate(d, lang, { month: 'short' })}</span>
                              <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 size-4 rounded-full bg-[#f4f1ea] ring-2 ring-teal-800" />}</AnimatePresence>
                            </motion.button>) })}
                        </div>}
                        {step === 7 && <div className="space-y-4">
                          <PaperField label={s.em_name}><input type="text" name="emergency-name" autoComplete="off" className="pp-input" value={f.em_name} maxLength={60} onChange={(e) => setF({ ...f, em_name: e.target.value })} /></PaperField>
                          <PaperField label={s.em_phone}><input type="tel" name="emergency-phone" autoComplete="off" className="pp-input" inputMode="tel" value={f.em_phone} maxLength={15} onChange={(e) => setF({ ...f, em_phone: e.target.value.replace(/[^0-9+ ]/g, '') })} /></PaperField>
                          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink-900/15 bg-white/50 p-3.5">
                            <input type="checkbox" className="mt-0.5 size-5 accent-teal-800" checked={f.women} onChange={(e) => setF({ ...f, women: e.target.checked })} />
                            <span className="text-[14px] font-semibold text-ink-900"><ShieldCheck className="mr-1 inline size-4 text-teal-800" />{s.women_only}</span>
                          </label>
                        </div>}
                        {step === last && <DataPage f={f} cityLabel={cityLabel} styleLabel={(v) => t('v_' + v)} s={s} lang={lang} />}
                      </div>
                      {step < last && <div className="mt-4 text-center text-[11px] font-semibold text-ink-500">{s.swipe}</div>}
                    </div>
                  </BookLeaf>
                </AnimatePresence>
              </div>

              {err && step !== 0 && <p role="alert" className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-center text-sm font-semibold text-red-200">{err}</p>}
              <div className="mt-5 flex items-center gap-3">
                {(step === 7 || step === 6) && <button onClick={() => go(step + 1)} className="px-2 text-sm font-semibold text-white/55">{s.skip}</button>}
                <div className="flex-1" />
                {step < last
                  ? <Button variant="accent" size="lg" disabled={!valid[step]} onClick={() => go(step + 1)} className="min-w-36">{s.next}<ArrowRight className="size-5" /></Button>
                  : <Button variant="accent" size="lg" busy={busy} onClick={issue} className="w-full">{s.stamp}</Button>}
              </div>
            </motion.div>
          ) : (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <StampScene reduce={!!reduce}
                page={<Paper><div className="relative min-h-[470px]"><DataPage f={f} cityLabel={cityLabel} styleLabel={(v) => t('v_' + v)} s={s} lang={lang} /></div></Paper>}
                impression={
                  <div className="relative grid size-44 rotate-[-14deg] place-items-center rounded-full border-[5px] border-double border-[#b8282d] text-center text-[#b8282d] mix-blend-multiply">
                    <div className="absolute inset-2.5 rounded-full border-2 border-[#b8282d]" />
                    <div className="px-4">
                      <div className="text-[9px] font-extrabold uppercase tracking-[.25em]">Sanchaari</div>
                      <div className="mt-0.5 font-display text-[24px] leading-none">{cityLabel(f.city) || 'India'}</div>
                      <div className="mt-1 text-[9px] font-extrabold uppercase tracking-[.18em]">{s.issued} {fmtDate(stamped.at, lang, { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                    </div>
                  </div>}
                second={
                  <div className="rounded-lg border-[3px] border-[#1d5fd1] px-3 py-1.5 text-center text-[#1d5fd1] mix-blend-multiply">
                    <div className="text-[9px] font-extrabold uppercase tracking-[.3em]">{s.founding}</div>
                    <div className="font-display text-[22px] leading-none">№ {String(stamped.no).padStart(4, '0')}</div>
                  </div>}
                after={(ready) => (
                  <AnimatePresence>{ready && <motion.div key="cta" initial={reduce ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }} className="mt-6 text-center">
                    <motion.div className="mx-auto mb-2 w-fit" initial={reduce ? false : { y: 80, scale: 0.6 }} animate={{ y: [80, -24, 0], scale: [0.6, 1.08, 1] }} transition={{ duration: 0.7, ease: EASE }} onAnimationStart={() => !reduce && play('hop')}>
                      <Meelu size={96} plate={String(stamped.no).padStart(4, '0')} bob={!reduce} label={`Meelu holds your founding member number, ${stamped.no}`} />
                    </motion.div>
                    <div className="eyebrow text-marigold-500">{s.founding}</div>
                    <div className="mt-1 font-display text-[56px] leading-none text-sand-50">№ {reduce ? stamped.no : <TickUp to={stamped.no} />}</div>
                    <Button variant="accent" size="lg" onClick={() => { play('select'); enter() }} className="mt-6 w-full">{s.enter}<ArrowRight className="size-5" /></Button>
                  </motion.div>}</AnimatePresence>
                )} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

/** The cover follows your finger as it swings open on its spine. Let go past a third and it opens. */
function Cover({ s, onOpen, reduce }: { s: typeof L['en']; onOpen: () => void; reduce: boolean }) {
  const x = useMotionValue(0)
  const rotateY = useTransform(x, [-260, 0], [-120, 0])
  const shade = useTransform(x, [-260, 0], [0.55, 0])
  const sheen = useTransform(x, [-260, 0], ['120%', '-20%'])
  const end = (_: unknown, i: PanInfo) => {
    if (i.offset.x < -90 || i.velocity.x < -500) animate(x, -300, { duration: 0.45, ease: EASE, onComplete: onOpen })
    else animate(x, 0, { type: 'spring', stiffness: 300, damping: 24 })
  }
  // the cover tilts towards your finger or mouse, and the foil catches the light
  const tx = useMotionValue(0); const ty = useMotionValue(0)
  const tiltX = useTransform(ty, [-1, 1], [9, -9]); const tiltY = useTransform(tx, [-1, 1], [-12, 12])
  const foil = useTransform(tx, [-1, 1], ['0%', '100%'])
  const move = (e: React.PointerEvent) => { if (reduce) return; const r = e.currentTarget.getBoundingClientRect(); tx.set(((e.clientX - r.left) / r.width) * 2 - 1); ty.set(((e.clientY - r.top) / r.height) * 2 - 1) }
  const leave = () => { animate(tx, 0, { duration: 0.6 }); animate(ty, 0, { duration: 0.6 }) }
  useEffect(() => {
    if (reduce) return
    const o = (e: DeviceOrientationEvent) => { if (e.gamma == null || e.beta == null) return; tx.set(Math.max(-1, Math.min(1, e.gamma / 25))); ty.set(Math.max(-1, Math.min(1, (e.beta - 45) / 25))) }
    window.addEventListener('deviceorientation', o); return () => window.removeEventListener('deviceorientation', o)
  }, [reduce]) // eslint-disable-line
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: -260, rotateX: 40, rotateZ: -8 }} animate={{ opacity: 1, y: 0, rotateX: 0, rotateZ: 0 }} exit={{ opacity: 0, scale: 1.05, transition: { duration: 0.25 } }} transition={{ type: 'spring', stiffness: 120, damping: 14, mass: 1.1 }}
      onPointerMove={move} onPointerLeave={leave}
      className="relative mx-auto aspect-[5/7] w-[min(82vw,340px)] [perspective:1400px]">
      <motion.div style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }} className="absolute inset-0">
      {/* the first page waits underneath */}
      <div className="absolute inset-0 rounded-[22px] bg-[#f4f1ea] p-6 text-ink-900"><div className="eyebrow text-teal-800">01</div><div className="mt-3 h-3 w-2/3 rounded bg-ink-900/10" /><div className="mt-2 h-3 w-1/2 rounded bg-ink-900/10" /></div>
      <motion.button type="button" aria-label={s.open} onClick={() => animate(x, -300, { duration: 0.6, ease: EASE, onComplete: onOpen })}
        drag="x" dragConstraints={{ left: -300, right: 0 }} dragElastic={0.04} dragMomentum={false} onDragEnd={end}
        style={{ x: 0, rotateY, transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
        className="absolute inset-0 block touch-pan-y overflow-hidden rounded-[22px] text-left shadow-[0_40px_80px_-30px_rgba(0,0,0,.9),inset_0_0_0_1px_rgba(255,255,255,.06)]">
        <Leather />
        <motion.div className="pointer-events-none absolute inset-0 bg-[linear-gradient(105deg,transparent_40%,rgba(255,255,255,.22)_50%,transparent_60%)]" style={{ backgroundPositionX: sheen, backgroundSize: '200% 100%' }} />
        <motion.div className="pointer-events-none absolute inset-0 mix-blend-soft-light bg-[linear-gradient(115deg,transparent_30%,rgba(255,226,126,.55)_45%,rgba(255,255,255,.35)_50%,rgba(255,196,0,.4)_55%,transparent_70%)]" style={{ backgroundPositionX: foil, backgroundSize: '250% 100%' }} />
        <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: shade }} />
        <div className="relative flex h-full flex-col items-center justify-between px-6 py-10 text-center">
          <div className="eyebrow mt-3 text-[10px] text-marigold-500">Traveller passport</div>
          <div className="flex flex-col items-center">
            <Meelu size={112} plate="0001" bob={!reduce} />
            <Wordmark light className="pp-foil mt-5 text-[34px]" />
            <div className="mt-1.5 text-[12px] font-extrabold uppercase tracking-[.5em] text-marigold-500/90">Passport</div>
            <div className="mt-3 text-[10.5px] font-semibold uppercase tracking-[.28em] text-marigold-400/60">{s.cover_sub}</div>
          </div>
          <motion.div animate={reduce ? {} : { x: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }} className="flex items-center gap-1.5 text-[12px] font-semibold text-white/60"><ArrowLeft className="size-4" />{s.open}</motion.div>
        </div>
      </motion.button>
      </motion.div>
      <style>{`.pp-foil{background:linear-gradient(100deg,#f4f1ea 0%,#f4f1ea 38%,#ffe27e 48%,#fff 50%,#ffc400 54%,#f4f1ea 64%,#f4f1ea 100%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ppfoil 4.5s ease-in-out infinite}@keyframes ppfoil{0%{background-position:100% 0}60%,100%{background-position:0% 0}}@media (prefers-reduced-motion: reduce){.pp-foil{animation:none;color:#f4f1ea;background:none}}`}</style>
    </motion.div>
  )
}

/** One page of the book. Drag left to turn forward, right to turn back. */
function BookLeaf({ children, dir, reduce, canNext, canBack, onNext, onBack, ref }: { children: ReactNode; dir: number; reduce: boolean; canNext: boolean; canBack: boolean; onNext: () => void; onBack: () => void; ref?: React.Ref<HTMLDivElement> }) {
  const controls = useDragControls()
  const x = useMotionValue(0)
  const rotateY = useTransform(x, [-220, 0, 220], [-28, 0, 14])
  const curl = useTransform(x, [-220, 0], [0.35, 0])
  const start = (e: React.PointerEvent) => {
    const el = e.target as HTMLElement
    if (el.closest('input,textarea,select,[role=listbox],.pp-city,[data-nodrag]')) return
    controls.start(e)
  }
  const end = (_: unknown, i: PanInfo) => {
    if ((i.offset.x < -80 || i.velocity.x < -600) && canNext) onNext()
    else if ((i.offset.x > 80 || i.velocity.x > 600) && canBack) onBack()
    else animate(x, 0, { type: 'spring', stiffness: 380, damping: 30 })
  }
  return (
    <motion.div ref={ref} custom={dir} onPointerDown={start} drag="x" dragControls={controls} dragListener={false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={end}
      style={{ x, rotateY, transformOrigin: 'left center', transformStyle: 'preserve-3d' }}
      variants={{
        enter: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { opacity: 1, scale: 0.985, rotateY: 0 } : { opacity: 1, rotateY: -100, x: 0 }),
        center: { opacity: 1, scale: 1, rotateY: 0, x: 0, transition: { duration: 0.55, ease: EASE } },
        exit: (d: number) => (reduce ? { opacity: 0 } : d > 0 ? { rotateY: -110, opacity: 0.2, transition: { duration: 0.6, ease: [0.45, 0, 0.2, 1] } } : { scale: 0.985, opacity: 0, transition: { duration: 0.35 } }),
      }}
      initial="enter" animate="center" exit="exit" className="relative z-10 touch-pan-y"
      onInput={(e) => { if ((e.target as HTMLElement).classList?.contains('pp-input')) play('tick', { pitch: 0.85 + Math.random() * 0.35 }) }}>
      <Paper>
        {children}
        <motion.div className="pointer-events-none absolute inset-0 rounded-[22px] bg-[linear-gradient(90deg,transparent_55%,rgba(0,0,0,.28))]" style={{ opacity: curl }} />
      </Paper>
    </motion.div>
  )
}

function Chips({ items, on, label, icon, onToggle, dark }: { items: readonly string[]; on: string[]; label: (v: string) => string; icon: (v: string) => typeof Mountain | undefined; onToggle: (v: string) => void; dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {items.map((v, i) => { const sel = on.includes(v); const Icon = icon(v) ?? Leaf; const rot = ((i * 37) % 9) - 4; return (
        <motion.button key={v} type="button" whileTap={{ scale: 0.9 }} aria-pressed={sel}
          initial={{ opacity: 0, y: 14 }}
          animate={sel ? { rotate: rot, scale: [1.2, 1], opacity: 1, y: 0 } : { rotate: 0, scale: 1, opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 14, opacity: { delay: 0.2 + i * 0.03 }, y: { delay: 0.2 + i * 0.03, type: 'spring', stiffness: 300, damping: 18 } }}
          onClick={() => onToggle(v)}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-extrabold transition ${sel ? (dark ? 'bg-ink-900 text-sand-50' : 'bg-marigold-500 text-ink-900') + ' shadow-[0_6px_0_-1px_rgba(0,0,0,.25)]' : 'border border-ink-900/15 bg-white/40 text-ink-700'}`}>
          <Icon className="size-4" />{label(v)}
        </motion.button>) })}
    </div>
  )
}

/** One question at a time on a card you can flick left or right, or tap. */
function VibeCheck({ value, onAnswer, lang, s, reduce }: { value: VibeAnswers; onAnswer: (k: string, a: string) => void; lang: 'en' | 'hi'; s: typeof L['en']; reduce: boolean }) {
  const idx = VIBE_QS.findIndex((q) => !value[q.k])
  const [view, setView] = useState(idx === -1 ? VIBE_QS.length : idx)
  const q = VIBE_QS[view]
  const answer = (a: string) => { onAnswer(q.k, a); setTimeout(() => setView((v) => v + 1), 180) }
  if (!q) return (
    <div className="space-y-2">
      <div className="eyebrow text-teal-800">{s.vibe_done}</div>
      {VIBE_QS.map((x, i) => <button key={x.k} type="button" onClick={() => setView(i)} className="flex w-full items-center justify-between rounded-xl border border-ink-900/10 bg-white/50 px-3.5 py-2.5 text-left text-[14px]"><span className="text-ink-500">{tasteLabel(lang, 'q_' + x.k)}</span><b>{value[x.k] ? tasteLabel(lang, x.k + '_' + value[x.k]) : '—'}</b></button>)}
    </div>
  )
  return (
    <div>
      <div className="text-[11px] font-bold text-ink-500">{s.q_of.replace('{a}', String(view + 1)).replace('{b}', String(VIBE_QS.length))}</div>
      <AnimatePresence mode="wait">
        <motion.div key={q.k} initial={reduce ? false : { opacity: 0, y: 16, rotate: -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, x: -60, rotate: -6 }} transition={{ duration: 0.3, ease: EASE }}
          drag={q.a.length === 2 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.6}
          onDragEnd={(_, i) => { if (i.offset.x < -70) answer(q.a[0]); else if (i.offset.x > 70) answer(q.a[1]) }}
          data-nodrag className="mt-2 rounded-3xl bg-ink-900 p-5 text-sand-50 shadow-[0_18px_30px_-18px_rgba(0,0,0,.6)]">
          <p className="font-display text-[26px] leading-tight">{tasteLabel(lang, 'q_' + q.k)}</p>
          <div className={`mt-5 grid gap-2 ${q.a.length === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {q.a.map((a, i) => { const sel = value[q.k] === a; return (
              <button key={a} type="button" onClick={() => answer(a)} className={`rounded-2xl px-3 py-3.5 text-[14px] font-extrabold transition active:scale-95 ${sel ? 'bg-marigold-500 text-ink-900' : 'bg-white/10 text-white'}`}>
                {q.a.length === 2 && i === 0 && '← '}{tasteLabel(lang, q.k + '_' + a)}{q.a.length === 2 && i === 1 && ' →'}
              </button>) })}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Leather() {
  return <>
    <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 80% at 30% 10%, #2a271f 0%, #17150f 55%, #0f0e0a 100%)' }} />
    <div className="absolute inset-x-0 top-0 h-[22px] bg-[var(--accent-500)]" />
    <div className="absolute inset-0 opacity-40 mix-blend-overlay [background-image:url(&quot;data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='l'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='4'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 -.5'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23l)'/%3E%3C/svg%3E&quot;)]" />
    <div className="absolute inset-3 top-8 rounded-[14px] border border-marigold-500/25" />
    <div className="absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/50 to-transparent" />
  </>
}

function Paper({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#f4f1ea] p-6 text-ink-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.9)]">
      <div className="pointer-events-none absolute inset-0 opacity-[.3] [background:repeating-radial-gradient(circle_at_100%_0%,transparent_0_9px,rgba(0,0,0,.08)_9px_10px)]" />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/10 to-transparent" />
      <div className="relative">{children}</div>
      <style>{`.pp-input{width:100%;background:transparent;border:0;border-bottom:1.5px solid rgba(23,21,15,.25);padding:.4rem 0;font-size:20px;font-weight:700;outline:none;color:#17150f}.pp-input:focus{border-color:#17150f}.pp-city .field{background:rgba(255,255,255,.6);color:#17150f;border-color:rgba(23,21,15,.15)}`}</style>
    </div>
  )
}

function PaperField({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{label}</span>{children}</label>
}

function DataPage({ f, cityLabel, styleLabel, s, lang }: { f: Form; cityLabel: (c: string) => string; styleLabel: (v: string) => string; s: typeof L['en']; lang: 'en' | 'hi' }) {
  const mrz = `SNCHR<<${(f.name || 'TRAVELLER').toUpperCase().replace(/[^A-Z]/g, '<').padEnd(26, '<').slice(0, 26)}`
  return (
    <div>
      <div className="flex gap-4">
        <div className="grid h-28 w-24 shrink-0 place-items-center rounded-xl bg-ink-900 font-display text-[40px] text-marigold-400 shadow-inner">{initials(f.name || '?')}</div>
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
      {f.likes.length > 0 && <div className="mt-3"><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{s.c4}</div><p className="mt-1 text-[13px] font-semibold">{f.likes.map((v) => tasteLabel(lang, 'l_' + v)).join(' · ')}</p></div>}
      <div className="mt-3 grid grid-cols-2 gap-3"><Row k={s.c7} v={String(f.free.length)} /><Row k={s.c6} v={`${Object.keys(f.vibe).length}/${VIBE_QS.length}`} /></div>
      <div className="mt-6 break-all font-mono text-[11px] leading-snug tracking-[.12em] text-ink-700/70">{mrz}<br />{(f.handle || 'SANCHAARI').toUpperCase().replace(/[^A-Z0-9]/g, '<').padEnd(18, '<').slice(0, 18)}{'TRAVEL<SOLO<<'}</div>
    </div>
  )
}
function Row({ k, v, big }: { k: string; v: string; big?: boolean }) {
  return <div><div className="text-[10px] font-extrabold uppercase tracking-[.2em] text-ink-500">{k}</div><div className={`truncate ${big ? 'font-display text-[26px] leading-tight' : 'text-[15px] font-bold'}`}>{v}</div></div>
}
