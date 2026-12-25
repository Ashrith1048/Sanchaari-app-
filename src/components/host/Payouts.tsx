import { Link } from 'react-router-dom'
import { ChevronRight, Hourglass, CircleCheck, RotateCcw, FlaskConical } from 'lucide-react'
import type { Trip } from '../../lib/supabase'
import { useT } from '../../lib/i18n'
import { fmtDate, inr, todayIST } from '../../lib/format'
import { HostStat } from './CountUp'
import { statusText, type Pay } from './types'

export function TestModeNote() {
  const { t } = useT()
  return <p className="mt-3 flex items-start gap-2 rounded-xl bg-marigold-100 px-3.5 py-2.5 text-sm text-ink-900"><FlaskConical className="mt-0.5 size-4 shrink-0" />{t('h_pay_test')}</p>
}

/** One real payment, split into what the traveller paid, the platform fee, the Sanchaari margin and the host's share. */
function SplitExample({ p }: { p: Pay }) {
  const { t } = useT()
  const margin = Math.max(0, p.trip_amount - p.host_payout)
  const parts = [
    { l: t('h_split_payout'), v: p.host_payout, c: 'bg-marigold-500' },
    { l: t('h_split_margin', { pct: p.margin_pct }), v: margin, c: 'bg-ink-500 dark:bg-sand-300' },
    { l: t('h_split_fee'), v: p.fee, c: 'bg-sand-300 dark:bg-white/25' },
  ]
  const total = p.amount || parts.reduce((a, x) => a + x.v, 0) || 1
  return (
    <div className="card mt-5 p-4 sm:p-5">
      <p className="font-semibold">{t('h_split_h')}</p>
      <p className="muted text-sm">{t('h_split_p', { paid: inr(p.amount), price: inr(p.trip_amount) })}</p>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full">{parts.map((x) => <div key={x.l} className={x.c} style={{ width: `${(x.v / total) * 100}%` }} />)}</div>
      <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-3">{parts.map((x) => <li key={x.l} className="flex items-center gap-2"><span className={`size-2.5 rounded-full ${x.c}`} /><span className="muted">{x.l}</span><b className="ml-auto sm:ml-1">{inr(x.v)}</b></li>)}</ul>
    </div>
  )
}

/** Payouts grouped by trip, with whether each share is held until the trip starts or due for release. */
export function PayoutOverview({ rows, trips }: { rows: Pay[]; trips: Trip[] }) {
  const { t, lang } = useT(); const today = todayIST()
  const byId = new Map(trips.map((x) => [x.id, x]))
  const paid = rows.filter((p) => p.status === 'captured')
  let held = 0, due = 0
  const groups = new Map<string, { trip?: Trip; n: number; payout: number }>()
  for (const p of paid) {
    const trip = p.trip_id ? byId.get(p.trip_id) : undefined
    const started = trip ? trip.start_date <= today : false
    if (started) due += p.host_payout; else held += p.host_payout
    const k = p.trip_id ?? 'other'; const g = groups.get(k) ?? { trip, n: 0, payout: 0 }
    g.n += 1; g.payout += p.host_payout; groups.set(k, g)
  }
  const refunded = rows.reduce((a, p) => a + (p.refund_amount || 0), 0)
  const list = [...groups.entries()].sort((a, b) => (a[1].trip?.start_date ?? '').localeCompare(b[1].trip?.start_date ?? ''))
  return (
    <>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <HostStat label={t('h_pay_due')} value={due} money icon={<CircleCheck className="size-4" />} accent hint={t('h_pay_due_hint')} />
        <HostStat label={t('h_pay_held')} value={held} money icon={<Hourglass className="size-4" />} hint={t('h_pay_held_hint')} />
        <HostStat label={t('h_pay_count')} value={paid.length} hint={t('h_pay_count_hint')} />
        <HostStat label={t('h_pay_refunded')} value={refunded} money icon={<RotateCcw className="size-4" />} hint={t('h_pay_refunded_hint')} />
      </div>
      {paid[0] && <SplitExample p={paid[0]} />}
      {list.length > 0 && <>
        <h2 className="mt-8 text-lg font-semibold">{t('h_pay_by_trip')}</h2>
        <ul className="card mt-3 divide-y hairline overflow-hidden">{list.map(([k, g]) => {
          const started = g.trip ? g.trip.start_date <= today : false
          const body = <>
            <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{g.trip?.title ?? t('h_pay_other')}</span>
              <span className="muted block text-sm">{t(g.n === 1 ? 'h_pay_trav1' : 'h_pay_travN', { n: g.n })}{g.trip ? ` · ${started ? t('h_pay_started', { d: fmtDate(g.trip.start_date, lang) }) : t('h_pay_releases', { d: fmtDate(g.trip.start_date, lang) })}` : ''}</span></span>
            <span className="text-right"><b className="block">{inr(g.payout)}</b><span className={`text-[11px] font-bold ${started ? 'text-marigold-600 dark:text-marigold-400' : 'muted'}`}>{started ? t('h_pay_tag_due') : t('h_pay_tag_held')}</span></span>
            {g.trip && <ChevronRight className="muted size-4 shrink-0" />}
          </>
          return <li key={k}>{g.trip ? <Link to={`/host/trips/${g.trip.id}`} className="flex items-center gap-3 p-3.5 hover:bg-sand-100/60 dark:hover:bg-white/[.04]">{body}</Link> : <div className="flex items-center gap-3 p-3.5">{body}</div>}</li>
        })}</ul>
      </>}
    </>
  )
}

/** Every payment. Cards on a phone, a table on a wide screen. */
export function PayList({ rows }: { rows: Pay[] }) {
  const { t, lang } = useT()
  const payout = (p: Pay) => p.status === 'captured' ? inr(p.host_payout) : t('h_pay_none')
  const st = (p: Pay) => statusText(t, p.status) + (p.refund_amount > 0 ? ` · ${t('h_pay_back', { amt: inr(p.refund_amount) })}` : '')
  return <>
    <ul className="mt-3 space-y-2 md:hidden">{rows.map((p) => (
      <li key={p.id} className="card p-3.5">
        <div className="flex items-center justify-between"><span className="muted text-xs">{fmtDate(p.created_at, lang)}</span><span className="rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-semibold dark:bg-white/[.06]">{st(p)}</span></div>
        <div className="mt-2 flex items-end justify-between"><div className="muted text-xs">{t('h_pay_col_paid')} {inr(p.amount)} · {t('h_pay_col_fee')} {inr(p.fee)} · {t('h_pay_col_margin')} {p.margin_pct}%</div><b>{payout(p)}</b></div>
      </li>))}</ul>
    <div className="card mt-3 hidden overflow-x-auto md:block"><table className="w-full text-sm"><thead className="muted text-left text-xs uppercase"><tr>
      <th className="p-3">{t('h_pay_col_date')}</th><th className="p-3">{t('h_pay_col_paid')}</th><th className="p-3">{t('h_pay_col_price')}</th><th className="p-3">{t('h_pay_col_fee')}</th><th className="p-3">{t('h_pay_col_margin')}</th><th className="p-3">{t('h_pay_col_payout')}</th><th className="p-3">{t('h_pay_col_status')}</th></tr></thead>
      <tbody className="divide-y hairline">{rows.map((p) => <tr key={p.id}><td className="p-3">{fmtDate(p.created_at, lang)}</td><td className="p-3">{inr(p.amount)}</td><td className="p-3">{inr(p.trip_amount)}</td><td className="p-3">{inr(p.fee)}</td><td className="p-3">{p.margin_pct}%</td><td className="p-3 font-semibold">{payout(p)}</td><td className="p-3">{st(p)}</td></tr>)}</tbody></table></div>
  </>
}
