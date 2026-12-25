import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Check, X, Undo2, MapPin, Footprints, Sparkles, CalendarDays, Inbox } from 'lucide-react'
import { sb } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { ago, fmtDate, left } from '../../lib/format'
import { tasteLabel, type VibeAnswers } from '../../lib/vibe'
import { Avatar, Button, Empty, useToast } from '../ui'
import { statusText, type HReq } from './types'

type Taste = { id: string; travel_styles?: string[] | null; likes?: string[] | null; vibe?: VibeAnswers | null }
const UNDO_MS = 5000

function askedText(t: (k: string, v?: Record<string, string | number>) => string, lang: 'en' | 'hi', at: string) {
  const s = (Date.now() - new Date(at).getTime()) / 1000
  if (s < 60) return t('h_req_asked_now')
  if (s < 604800) return t('h_req_asked', { ago: ago(at, lang) })
  return t('h_req_asked_on', { d: fmtDate(at, lang) })
}

/** Loads the vibe answers and likes of the travellers on screen, so a host can see who they are approving. */
function useTastes(ids: string[]) {
  const [map, setMap] = useState<Record<string, Taste>>({})
  const key = [...new Set(ids)].sort().join(',')
  useEffect(() => {
    if (!key) return
    let live = true
    sb.from('sn_profiles').select('id,travel_styles,likes,vibe').in('id', key.split(',')).then(({ data, error }) => {
      if (!live || error) return
      const m: Record<string, Taste> = {}
      for (const r of (data ?? []) as Taste[]) m[r.id] = r
      setMap(m)
    })
    return () => { live = false }
  }, [key])
  return map
}

function vibeChips(lang: 'en' | 'hi', x?: Taste) {
  if (!x) return []
  const out: string[] = []
  const v = x.vibe ?? {}
  for (const k of ['clock', 'social', 'pace', 'stay'] as const) { const a = v[k]; if (a) out.push(tasteLabel(lang, `${k}_${a}`)) }
  for (const l of (x.likes ?? []).slice(0, 2)) out.push(tasteLabel(lang, `l_${l}`))
  return out.slice(0, 4)
}

/**
 * Requests as cards. Approve and decline are one tap, and each decision waits five seconds with an Undo
 * button before it is sent, so a slip of the thumb costs nothing. Leaving the screen sends what is waiting.
 */
export function RequestCards({ rows, onChange, compact, limit }: { rows: HReq[]; onChange: () => void; compact?: boolean; limit?: number }) {
  const { t, lang } = useT(); const toast = useToast(); const reduce = useReducedMotion()
  const [pending, setPending] = useState<Record<string, boolean>>({})
  const [done, setDone] = useState<Record<string, string>>({})
  const timers = useRef<Record<string, { ok: boolean; h: number }>>({})
  const tastes = useTastes(rows.map((r) => r.user_id))

  const send = async (id: string, ok: boolean) => {
    delete timers.current[id]
    const { data, error } = await sb.rpc('sn_decide_request', { p_booking: id, p_approve: ok })
    setPending((p) => { const n = { ...p }; delete n[id]; return n })
    if (error) { toast(error.message.includes('full') ? t('h_req_full') : t('h_wrong')); return }
    setDone((d) => ({ ...d, [id]: typeof data === 'string' ? data : ok ? 'approved' : 'declined' }))
    toast(data === 'approved' ? t('h_req_ok_pay') : data === 'confirmed' ? t('h_req_ok_conf') : t('h_req_declined'))
    onChange()
  }
  const decide = (id: string, ok: boolean) => {
    if (timers.current[id]) return
    setPending((p) => ({ ...p, [id]: ok }))
    timers.current[id] = { ok, h: window.setTimeout(() => send(id, ok), UNDO_MS) }
  }
  const undo = (id: string) => {
    const x = timers.current[id]; if (x) window.clearTimeout(x.h)
    delete timers.current[id]
    setPending((p) => { const n = { ...p }; delete n[id]; return n })
  }
  // decisions still waiting are sent if the host leaves the screen
  useEffect(() => () => {
    for (const [id, x] of Object.entries(timers.current)) { window.clearTimeout(x.h); sb.rpc('sn_decide_request', { p_booking: id, p_approve: x.ok }).then(() => {}) }
    timers.current = {}
  }, [])

  const shown = (limit ? rows.slice(0, limit) : rows)
  if (!shown.length) return <Empty icon={<Inbox className="size-8" />} text={t('h_req_none')} />
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      <AnimatePresence initial={false}>
        {shown.map((r) => {
          const p = pending[r.booking_id]; const isWaiting = r.status === 'requested' && !done[r.booking_id]
          const chips = vibeChips(lang, tastes[r.user_id])
          return (
            <motion.li key={r.booking_id} layout={!reduce} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
              className={`card relative overflow-hidden p-4 ${p === true ? 'ring-2 ring-marigold-500' : p === false ? 'ring-2 ring-red-400/70' : ''}`}>
              <div className="flex items-start gap-3">
                <Link to={`/app/u/${r.handle}`} target="_blank" className="shrink-0" aria-label={t('h_req_profile', { name: r.name })}><Avatar url={r.avatar_url} name={r.name} size={48} /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link to={`/app/u/${r.handle}`} target="_blank" className="truncate font-semibold hover:underline">{r.name}</Link>
                    {r.is_woman && <span className="rounded bg-marigold-100 px-1.5 py-0.5 text-[10px] font-bold text-ink-900">{t('h_req_woman')}</span>}
                    {r.seat_type === 'women' && <span className="rounded bg-sand-100 px-1.5 py-0.5 text-[10px] font-bold text-ink-700 dark:bg-white/10 dark:text-sand-100">{t('h_req_womens_seat')}</span>}
                  </div>
                  <div className="muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                    {r.home_city && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{r.home_city}</span>}
                    {r.status === 'requested' && <span>{askedText(t, lang, r.created_at)}</span>}
                    <span className="inline-flex items-center gap-1"><Footprints className="size-3.5" />{r.trips_done ? t(r.trips_done === 1 ? 'h_req_trip1' : 'h_req_tripsN', { n: r.trips_done }) : t('h_req_first')}</span>
                  </div>
                  {!compact && <Link to={`/host/trips/${r.trip_id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-teal-800 hover:underline dark:text-marigold-400"><CalendarDays className="size-3.5" />{r.trip_title} · {fmtDate(r.start_date, lang)}</Link>}
                </div>
                {!isWaiting && <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${['confirmed', 'approved'].includes(done[r.booking_id] ?? r.status) ? 'bg-teal-50 text-teal-800 dark:bg-white/10 dark:text-sand-50' : 'bg-sand-100 text-ink-500 dark:bg-white/[.06] dark:text-sand-200'}`}>
                  {done[r.booking_id] ? statusText(t, done[r.booking_id]) : r.status === 'approved' && r.pay_by ? t('h_req_awaiting_pay', { left: left(r.pay_by, lang) }) : statusText(t, r.status)}</span>}
              </div>
              {chips.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5"><Sparkles className="size-3.5 text-marigold-500" aria-hidden />{chips.map((c) => <span key={c} className="rounded-full border hairline px-2 py-0.5 text-[11px] font-medium">{c}</span>)}</div>}
              {r.note && <p className="mt-3 rounded-xl bg-sand-100/70 px-3 py-2 text-sm dark:bg-white/[.04]">“{r.note}”</p>}
              {isWaiting && (p === undefined
                ? <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => decide(r.booking_id, true)}><Check className="size-4" />{t('h_approve')}</Button>
                    <Button size="sm" variant="outline" onClick={() => decide(r.booking_id, false)}><X className="size-4" />{t('h_decline')}</Button>
                  </div>
                : <div className="mt-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{p ? t('h_req_approving') : t('h_req_declining')}</span>
                      <Button size="sm" variant="outline" onClick={() => undo(r.booking_id)}><Undo2 className="size-4" />{t('h_undo')}</Button>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-sand-200 dark:bg-white/10">
                      <motion.div className={`h-full ${p ? 'bg-marigold-500' : 'bg-red-500'}`} initial={{ width: '100%' }} animate={{ width: reduce ? '100%' : '0%' }} transition={{ duration: UNDO_MS / 1000, ease: 'linear' }} />
                    </div>
                  </div>)}
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}
