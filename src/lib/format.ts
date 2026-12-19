import type { Lang } from './i18n'

export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
const loc = (l: Lang) => (l === 'hi' ? 'hi-IN' : 'en-IN')
const IST = 'Asia/Kolkata'

export function fmtDate(d: string, l: Lang, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  const dt = d.length === 10 ? new Date(d + 'T00:00:00+05:30') : new Date(d)
  return dt.toLocaleDateString(loc(l), { timeZone: IST, ...opts })
}
export function fmtRange(a: string, b: string, l: Lang) {
  if (a === b) return fmtDate(a, l, { weekday: 'short', day: 'numeric', month: 'short' })
  const sameMonth = a.slice(0, 7) === b.slice(0, 7)
  return sameMonth
    ? `${fmtDate(a, l, { day: 'numeric' })}–${fmtDate(b, l, { day: 'numeric', month: 'short' })}`
    : `${fmtDate(a, l)} – ${fmtDate(b, l)}`
}
export function fmtDateTime(d: string, l: Lang) {
  return new Date(d).toLocaleString(loc(l), { timeZone: IST, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}
export function fmtTime(d: string, l: Lang) {
  return new Date(d).toLocaleTimeString(loc(l), { timeZone: IST, hour: 'numeric', minute: '2-digit' })
}
export function ago(d: string, l: Lang) {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  const hi = l === 'hi'
  if (s < 60) return hi ? 'अभी' : 'now'
  if (s < 3600) return Math.floor(s / 60) + (hi ? ' मि' : 'm')
  if (s < 86400) return Math.floor(s / 3600) + (hi ? ' घं' : 'h')
  if (s < 604800) return Math.floor(s / 86400) + (hi ? ' दि' : 'd')
  return fmtDate(d, l)
}
export function left(d: string, l: Lang) {
  const s = Math.max(0, (new Date(d).getTime() - Date.now()) / 1000)
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return l === 'hi' ? `${h} घंटे ${m} मिनट` : `${h}h ${m}m`
}
export function nights(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000)
}
/** today's date in India as YYYY-MM-DD */
export function todayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: IST })
}
export function addDays(d: string, n: number) {
  const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10)
}
/** upcoming Saturdays starting from this week's (if today is Sunday, this weekend's Saturday is yesterday) */
export function weekends(count = 8) {
  const t = todayIST()
  const dow = new Date(t + 'T12:00:00Z').getUTCDay() // 0 Sun
  let sat = addDays(t, dow === 0 ? -1 : 6 - dow)
  const out: string[] = []
  for (let i = 0; i < count; i++) { out.push(sat); sat = addDays(sat, 7) }
  return out
}
/** trip overlaps weekend starting Saturday s (Fri-Sun window) */
export function fitsWeekend(start: string, end: string, sat: string) {
  return start <= addDays(sat, 1) && end >= addDays(sat, -1)
}
/** next Friday 5 PM IST as ISO string */
export function nextFriday5pm() {
  const now = new Date()
  const t = todayIST()
  const dow = new Date(t + 'T12:00:00Z').getUTCDay()
  let fri = addDays(t, (5 - dow + 7) % 7)
  let iso = new Date(fri + 'T17:00:00+05:30')
  if (iso <= now) { fri = addDays(fri, 7); iso = new Date(fri + 'T17:00:00+05:30') }
  return iso.toISOString()
}
export function img(url: string | null | undefined, w = 900) {
  if (!url) return ''
  if (url.includes('images.pexels.com')) return `${url.split('?')[0]}?auto=compress&cs=tinysrgb&w=${w}`
  return url
}
export function initials(name: string) {
  const p = name.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase() || '·'
}

/** Credit line for a Pexels photo. Some photographers' names were not recorded, so those read 'Photo via Pexels'. */
export function photoCredit(name: string | null | undefined, hi = false) {
  const known = name && name.trim() && name !== 'Pexels photographer'
  if (hi) return known ? `फ़ोटो: ${name} · Pexels` : 'फ़ोटो: Pexels'
  return known ? `Photo: ${name} · Pexels` : 'Photo via Pexels'
}
