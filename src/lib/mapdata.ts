import { sb } from './supabase'
export type MapPlace = { slug: string; name: string; name_hi: string; state: string; lat: number; lng: number; photo_url: string | null; posts: number; trips: number; travellers: number; tips: number }
export type MapFlow = { from_city: string; to_slug: string | null; to_name: string; n: number }
export type MapAlert = { id: string; kind: 'scam' | 'road' | 'weather'; title: string; body: string; lat: number | null; lng: number | null; place_slug: string | null; source: 'traveller' | 'official'; source_name: string | null; confirms: number; denies: number; created_at: string; expires_at: string | null }
export type MapData = { places: MapPlace[]; flows: MapFlow[]; alerts: MapAlert[] }
const EMPTY: MapData = { places: [], flows: [], alerts: [] }
export async function loadMapData(): Promise<MapData> {
  try {
    const { data } = await sb.rpc('sn_map_data')
    const d = (data as Partial<MapData> | null) ?? EMPTY
    const now = Date.now()
    return {
      places: (d.places ?? []).filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng)),
      flows: d.flows ?? [],
      // alerts expire on their own; drop any that ran out since the server answered
      alerts: (d.alerts ?? []).filter((a) => !a.expires_at || new Date(a.expires_at).getTime() > now),
    }
  } catch { return EMPTY }
}
export const ALERT_COLOR: Record<string, string> = { scam: '#e5484d', road: '#f5a524', weather: '#3e9bff' }
