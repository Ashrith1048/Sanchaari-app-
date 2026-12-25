import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { MapPin, CalendarDays, Users, Phone, Link as LinkIcon } from 'lucide-react'
import { sb } from '../lib/supabase'
import { useT } from '../lib/i18n'
import { ago, fmtDateTime, fmtRange } from '../lib/format'
import { Logo } from '../components/Logo'
import { LangSwitch } from '../components/LangSwitch'
import { Spinner } from '../components/ui'

type F = { traveller: string; trip: { title: string; status: string; start_date: string; end_date: string; place: string; start_city: string; pickup_points: { place: string; time: string }[]; stay: string; transport: string; host: string; host_brand: string | null; members: number }; days: { day_no: number; title: string; details: string }[]; location: { lat: number; lng: number; at: string } | null }

export default function Family() {
  const { token } = useParams(); const { t, lang } = useT()
  const [d, setD] = useState<F | null | undefined>(undefined)
  useEffect(() => { sb.rpc('sn_family_view', { p_token: token }).then(({ data }) => setD((data as F) ?? null)) }, [token])
  const hi = lang === 'hi'
  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-10">
      <div className="flex items-center justify-between py-4"><Logo to="/" /><LangSwitch /></div>
      {d === undefined ? <Spinner /> : d === null ? <div className="card mt-6 p-6 text-center"><div className="mx-auto grid size-12 place-items-center rounded-2xl bg-marigold-500/15 text-marigold-600 dark:text-marigold-400"><LinkIcon className="size-5" /></div><p className="mt-3 font-semibold">{hi ? 'यह लिंक अब काम नहीं करता।' : 'This link is no longer active.'}</p><p className="muted mt-1 text-sm">{hi ? 'यात्री ने इसे बंद कर दिया होगा या ट्रिप ख़त्म हो गई होगी। नया लिंक माँगें।' : 'The traveller may have turned it off, or the trip may have ended. Ask them for a new link.'}</p></div> : <>
        <p className="muted text-sm">{hi ? `${d.traveller} ने यह पेज आपके साथ शेयर किया है।` : `${d.traveller} shared this page with you.`}</p>
        <h1 className="mt-1 font-display text-2xl font-semibold">{d.trip.title}</h1>
        {d.trip.status === 'cancelled' && <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{hi ? 'यह यात्रा रद्द हो गई है।' : 'This trip has been cancelled.'}</p>}
        <div className="mt-3 space-y-1.5 text-[15px]">
          <p className="flex items-center gap-2"><MapPin className="size-4 text-teal-700 dark:text-marigold-400" />{d.trip.place}{d.trip.start_city ? ` · ${t('from_city', { city: d.trip.start_city })}` : ''}</p>
          <p className="flex items-center gap-2"><CalendarDays className="size-4 text-teal-700 dark:text-marigold-400" />{fmtRange(d.trip.start_date, d.trip.end_date, lang)}</p>
          <p className="flex items-center gap-2"><Users className="size-4 text-teal-700 dark:text-marigold-400" />{hi ? `${d.trip.members} लोग · होस्ट ${d.trip.host_brand || d.trip.host}` : `${d.trip.members} people · hosted by ${d.trip.host_brand || d.trip.host}`}</p>
        </div>
        <div className="card mt-5 p-4">
          <div className="flex items-center gap-2 font-semibold">{d.location && Date.now() - new Date(d.location.at).getTime() < 3600000 && <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" /><span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" /></span>}{hi ? 'आख़िरी शेयर की गई लोकेशन' : 'Last shared location'}</div>
          {d.location ? <><p className="muted text-sm">{fmtDateTime(d.location.at, lang)} ({ago(d.location.at, lang)})</p>
            <a href={`https://maps.google.com/?q=${d.location.lat},${d.location.lng}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-marigold-500 px-4 py-2.5 font-semibold text-ink-900"><MapPin className="size-4" />{hi ? 'मैप पर देखें' : 'Open in Maps'}</a></>
            : <p className="muted text-sm">{hi ? 'अभी कोई लोकेशन शेयर नहीं की गई।' : 'No location shared yet.'}</p>}
        </div>
        {d.trip.pickup_points?.length > 0 && <div className="mt-5"><h2 className="mb-2 font-semibold">{t('pickup')}</h2>{d.trip.pickup_points.map((p, i) => <p key={i} className="flex justify-between border-b hairline py-2 text-[15px]"><span>{p.place}</span><span className="muted">{p.time}</span></p>)}</div>}
        {d.trip.stay && <p className="mt-4"><b>{t('stay')}:</b> {d.trip.stay}</p>}
        {d.trip.transport && <p className="mt-1"><b>{t('transport')}:</b> {d.trip.transport}</p>}
        {d.days.length > 0 && <div className="mt-5"><h2 className="mb-2 font-semibold">{t('trip_plan')}</h2><ol className="space-y-2">{d.days.map((x) => <li key={x.day_no} className="card p-3"><div className="text-sm font-semibold text-teal-800 dark:text-marigold-400">{t('t_day', { n: x.day_no })}{x.title ? ` · ${x.title}` : ''}</div><p className="text-[15px]">{x.details}</p></li>)}</ol></div>}
        <a href="tel:112" className="mt-6 flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-red-600 font-semibold text-red-600"><Phone className="size-4" />{hi ? 'आपातकाल में 112 पर कॉल करें' : 'In an emergency, call 112'}</a>
        <p className="muted mt-6 text-center text-xs">{hi ? 'यह पेज सिर्फ़ इस लिंक वालों को दिखता है। यात्री कभी भी इसे बंद कर सकते हैं।' : 'Only people with this link can see this page. The traveller can turn it off at any time.'}</p>
      </>}
    </div>
  )
}
