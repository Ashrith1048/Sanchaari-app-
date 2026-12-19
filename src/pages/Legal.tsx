import { photoCredit } from '../lib/format'
import { useEffect, useState } from 'react'
import { sb } from '../lib/supabase'
import { TopBar } from '../components/ui'

export function Terms() {
  return <div className="mx-auto max-w-2xl pb-16"><TopBar title="Community rules and terms" />
    <div className="space-y-4 p-5 text-[15px] leading-relaxed">
      <p className="rounded-xl bg-marigold-100 p-3 text-sm text-ink-900">Draft for the prototype. Have a lawyer review this before launch.</p>
      <h2 className="font-semibold">Who can use Sanchaari</h2><p>You must be 18 or older. One person, one traveller account. Hosts use a separate host account.</p>
      <h2 className="font-semibold">Be kind and honest</h2><p>No harassment, hate, nudity, scams or fake profiles. Do not use Sanchaari as a dating app. Report anything that feels wrong; our team reviews every report.</p>
      <h2 className="font-semibold">Trips and payments</h2><p>Hosts describe their trips honestly, including what is included and excluded. Payments for paid trips are made to Sanchaari and released to the host after the trip starts. If a host cancels, travellers get a full refund. If a traveller cancels 7 or more days before the start, the trip price is refunded and the platform fee is kept.</p>
      <h2 className="font-semibold">Safety</h2><p>SOS shares your location with your trip group and shows a button to call 112. It does not contact the police for you.</p>
    </div></div>
}
export function Privacy() {
  return <div className="mx-auto max-w-2xl pb-16"><TopBar title="Privacy notice" />
    <div className="space-y-4 p-5 text-[15px] leading-relaxed">
      <p className="rounded-xl bg-marigold-100 p-3 text-sm text-ink-900">Draft for the prototype. Have a lawyer review this against India's Digital Personal Data Protection Act before launch.</p>
      <p>We keep your email, profile, posts, messages and trip bookings so the app works. Your gender and emergency contact are private and never shown to other people. Your location is shared only when you press share or SOS, and only with your trip group or people who have your family link.</p>
      <p>You can delete posts at any time and ask us to delete your account.</p>
    </div></div>
}
export function Credits() {
  const [rows, setRows] = useState<{ name: string; photo_credit: string; photo_link: string }[]>([])
  useEffect(() => { sb.from('sn_places').select('name,photo_credit,photo_link').not('photo_url', 'is', null).order('sort').then(({ data }) => setRows((data ?? []) as typeof rows)) }, [])
  return <div className="mx-auto max-w-2xl pb-16"><TopBar title="Photo credits" />
    <div className="p-5"><p className="muted text-sm">Photos of places come from Pexels and are used under the Pexels licence. We link every photo to its page on Pexels and name the photographer where we have it.</p>
      <ul className="mt-4 divide-y hairline">{rows.map((r) => <li key={r.name} className="flex justify-between py-2.5 text-[15px]"><span>{r.name}</span><a className="text-teal-800 underline" href={r.photo_link} target="_blank" rel="noopener noreferrer">{photoCredit(r.photo_credit).replace(/^Photo(: | via )/, '')}</a></li>)}</ul></div></div>
}
