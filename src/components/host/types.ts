export type HReq = { booking_id: string; trip_id: string; trip_title: string; start_date: string; status: string; note: string; created_at: string; seat_type: string | null; user_id: string; handle: string; name: string; avatar_url: string | null; home_city: string; is_woman: boolean; trips_done: number; is_sample: boolean; total: number; pay_by: string | null }
export type Pay = { id: string; booking_id: string; trip_id?: string; amount: number; trip_amount: number; fee: number; margin_pct: number; host_payout: number; status: string; refund_amount: number; created_at: string; mode: string }
export type Summary = { trips_live: number; requests: number; travellers: number; gross: number; payout: number; margin_pct: number; rating: number | null; reviews: number }

/** Plain words for hosts, never database words. Keys map to the host copy file. */
export const STATUS_KEY: Record<string, string> = { published: 'h_st_live', draft: 'h_st_draft', cancelled: 'h_st_cancelled', completed: 'h_st_completed', requested: 'h_st_waiting', approved: 'h_st_approved', confirmed: 'h_st_confirmed', declined: 'h_st_declined', captured: 'h_st_paid', refunded: 'h_st_refunded', failed: 'h_st_failed', created: 'h_st_started', expired: 'h_st_expired', cancelled_by_user: 'h_st_cancelled' }
export const statusText = (t: (k: string) => string, s: string) => STATUS_KEY[s] ? t(STATUS_KEY[s]) : s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')

/** whole days from today (India) to a yyyy-mm-dd date */
export function daysUntil(date: string, today: string) { return Math.round((new Date(date + 'T00:00:00Z').getTime() - new Date(today + 'T00:00:00Z').getTime()) / 864e5) }
