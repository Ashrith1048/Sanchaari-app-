import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://kkhlnlswxnujbmrkfcuv.supabase.co'
// Publishable key: safe to ship in the browser. Row level security protects the data.
export const SUPABASE_KEY = 'sb_publishable_vz7iE3x-NXZHm9oIcTabgw_RQLgXlcn'

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'sn-auth' },
})

export const PROFILE_COLS = 'id,account_type,handle,name,avatar_url,home_city,visibility,verified_at,is_sample,created_at'

export type Profile = {
  id: string; account_type: 'traveller' | 'host' | 'admin'; handle: string; name: string; avatar_url: string | null
  home_city: string; visibility: 'everyone' | 'women_followers'; verified_at: string | null; is_sample: boolean; created_at: string
}
export type FullProfile = Profile & { bio: string; travel_styles: string[]; prompts: { q: string; a: string }[]; snoozed_until: string | null; free_weekends: string[]; lang: 'en' | 'hi'; suspended: boolean; onboarded_at: string | null; likes?: string[]; dislikes?: string[]; vibe?: Record<string, string> | null }
export type Me = {
  profile: FullProfile
  private: { gender: string; emergency_name: string; emergency_phone: string; adult: boolean }
  host: { status: string; brand_name: string; instagram: string; phone: string; city: string; experience: string; margin_pct: number | null; admin_note: string } | null
  is_admin: boolean; unread: number; dm_unread: number
}
export type Place = { slug: string; name: string; name_hi: string; state: string; photo_url: string | null; photo_credit: string | null; photo_link: string | null; vibes: string[]; near_city: string | null; sort: number; lat?: number | null; lng?: number | null }
export type Trip = {
  id: string; host_id: string; kind: 'free' | 'paid'; title: string; summary: string; place_slug: string | null; start_city: string
  start_date: string; end_date: string; seats_total: number; seats_women: number; price_per_head: number; early_bird_price: number | null
  early_bird_seats: number; pickup_points: { place: string; time: string }[]; inclusions: string[]; exclusions: string[]; dos: string[]; donts: string[]
  stay: string; transport: string; vibes: string[]; cancel_policy: string; cover_url: string | null; cover_credit: string | null; cover_link: string | null
  status: 'draft' | 'published' | 'cancelled' | 'completed'; drop_at: string | null; followers_early: boolean; cancelled_reason: string | null; is_sample: boolean; created_at: string
  host?: Profile; place?: Place | null
}
export type Counts = { trip_id: string; open_taken: number; women_taken: number; confirmed: number; requested: number; early_left: number }
export type Media = { url: string; type: 'image' | 'video'; credit?: string; link?: string; alt?: string }
export type Post = { id: string; user_id: string; caption: string; place_slug: string | null; media: Media[]; trip_id: string | null; removed_at: string | null; is_sample: boolean; created_at: string; author?: Profile; place?: Place | null }
export type Booking = { id: string; trip_id: string; user_id: string; status: string; note: string; seat_type: string | null; price: number; fee: number; total: number; pay_by: string | null; decided_at: string | null; confirmed_at: string | null; created_at: string }

export const TRIP_SELECT = `*, host:sn_profiles!sn_trips_host_id_fkey(${PROFILE_COLS}), place:sn_places(*)`
export const POST_SELECT = `*, author:sn_profiles!sn_posts_user_id_fkey(${PROFILE_COLS}), place:sn_places(*)`

export async function seatCounts(ids: string[]): Promise<Record<string, Counts>> {
  if (!ids.length) return {}
  const { data } = await sb.rpc('sn_seat_counts', { p_trips: ids })
  const out: Record<string, Counts> = {}
  for (const c of (data ?? []) as Counts[]) out[c.trip_id] = c
  return out
}

export function errText(e: unknown): string {
  const m = (e as { message?: string })?.message ?? String(e)
  return m
}
