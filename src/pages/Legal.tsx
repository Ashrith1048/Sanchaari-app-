import { photoCredit } from '../lib/format'
import { useEffect, useState } from 'react'
import { sb } from '../lib/supabase'
import { FileText } from 'lucide-react'
import { TopBar } from '../components/ui'

type Sec = { h: string; p: string }
function Doc({ title, note, intro, secs }: { title: string; note: string; intro?: string; secs: Sec[] }) {
  return <div className="mx-auto max-w-2xl pb-16"><TopBar title={title} />
    <div className="space-y-5 p-5 text-[15px] leading-relaxed">
      <p className="flex items-start gap-2 rounded-2xl bg-marigold-100 p-3.5 text-sm text-ink-900"><FileText className="mt-0.5 size-4 shrink-0" />{note}</p>
      {intro && <p>{intro}</p>}
      <nav aria-label="Contents" className="card p-4"><div className="eyebrow muted mb-2">Contents</div><ol className="space-y-1 text-sm">{secs.map((x, i) => <li key={x.h}><a href={`#s${i}`} className="font-medium text-teal-800 underline-offset-4 hover:underline dark:text-marigold-400">{i + 1}. {x.h}</a></li>)}</ol></nav>
      {secs.map((x, i) => <section key={x.h} id={`s${i}`} className="scroll-mt-24"><h2 className="font-display text-[20px] leading-tight">{i + 1}. {x.h}</h2><p className="mt-1.5">{x.p}</p></section>)}
    </div></div>
}

export function Terms() {
  return <Doc title="Community rules and terms" note="Draft for the prototype. Have a lawyer review this before launch." secs={[
    { h: 'Who can use Sanchaari', p: 'You must be 18 or older. One person, one traveller account. Hosts use a separate host account.' },
    { h: 'Be kind and honest', p: 'No harassment, hate, nudity, scams or fake profiles. Do not use Sanchaari as a dating app. Report anything that feels wrong; our team reviews every report.' },
    { h: 'Trips and payments', p: 'Hosts describe their trips honestly, including what is included and excluded. Payments for paid trips are made to Sanchaari and released to the host after the trip starts. If a host cancels, travellers get a full refund. If a traveller cancels 7 or more days before the start, the trip price is refunded and the platform fee is kept.' },
    { h: 'Safety', p: 'SOS shares your location with your trip group and shows a button to call 112. It does not contact the police for you.' },
  ]} />
}
export function Privacy() {
  return <Doc title="Privacy notice" note="Draft for the prototype. Have a lawyer review this against India's Digital Personal Data Protection Act before launch." secs={[
    { h: 'What we keep', p: 'We keep your email, profile, posts, messages and trip bookings so the app works.' },
    { h: 'What stays private', p: 'Your gender and emergency contact are private and never shown to other people.' },
    { h: 'Your location', p: 'Your location is shared only when you press share or SOS, and only with your trip group or people who have your family link.' },
    { h: 'Your choices', p: 'You can delete posts at any time. You can delete your whole account yourself from Settings, under Danger zone.' },
  ]} />
}
export function Credits() {
  const [rows, setRows] = useState<{ name: string; photo_credit: string; photo_link: string }[]>([])
  useEffect(() => { sb.from('sn_places').select('name,photo_credit,photo_link').not('photo_url', 'is', null).order('sort').then(({ data }) => setRows((data ?? []) as typeof rows)) }, [])
  return <div className="mx-auto max-w-2xl pb-16"><TopBar title="Photo credits" />
    <div className="p-5"><p className="muted text-sm">Photos of places come from Pexels and are used under the Pexels licence. We link every photo to its page on Pexels and name the photographer where we have it.</p>
      <ul className="mt-4 divide-y hairline">{rows.map((r) => <li key={r.name} className="flex justify-between py-2.5 text-[15px]"><span>{r.name}</span><a className="text-teal-800 underline" href={r.photo_link} target="_blank" rel="noopener noreferrer">{photoCredit(r.photo_credit).replace(/^Photo(: | via )/, '')}</a></li>)}</ul></div></div>
}
