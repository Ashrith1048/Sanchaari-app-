// Small helpers that get counts and plurals right in both languages.
type T = (k: string, v?: Record<string, string | number>) => string

export const seatsText = (t: T, n: number) => (n === 0 ? t('full') : n === 1 ? t('seat_left_1') : t('seats_left', { n }))
export const womenText = (t: T, n: number) => (n === 1 ? t('women_left_1') : t('women_left', { n }))
/** Honest urgency: only when three or fewer seats are really left. */
export const urgencyText = (t: T, n: number) => (n > 0 && n <= 3 ? (n === 1 ? t('only_left_1') : t('only_left', { n })) : null)
export const nightsText = (t: T, n: number) => (n <= 0 ? t('tp_day_trip') : n === 1 ? t('tp_night_1') : t('tp_nights', { n }))
export const daysText = (t: T, n: number) => (n === 1 ? t('tp_day_1') : t('tp_days', { n }))

/** "3 women · 2 men · 1 other", leaving out groups of zero. */
export function crowdMix(t: T, c: { women: number; men: number; other: number }) {
  const parts: string[] = []
  if (c.women) parts.push(`${c.women} ${t(c.women === 1 ? 'c_woman' : 'c_women')}`)
  if (c.men) parts.push(`${c.men} ${t(c.men === 1 ? 'c_man' : 'c_men')}`)
  if (c.other) parts.push(`${c.other} ${t(c.other === 1 ? 'c_other' : 'c_others')}`)
  return parts.join(' · ')
}
