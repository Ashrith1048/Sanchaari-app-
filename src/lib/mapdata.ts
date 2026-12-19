import { sb } from './supabase'
export type MapPlace = { slug: string; name: string; name_hi: string; state: string; lat: number; lng: number; photo_url: string | null; posts: number; trips: number; travellers: number; tips: number }
export type MapFlow = { from_city: string; to_slug: string | null; to_name: string; n: number }
export type MapAlert = { id: string; kind: 'scam' | 'road' | 'weather'; title: string; body: string; lat: number | null; lng: number | null; place_slug: string | null; source: 'traveller' | 'official'; source_name: string | null; confirms: number; denies: number; created_at: string; expires_at: string | null }
export type MapData = { places: MapPlace[]; flows: MapFlow[]; alerts: MapAlert[] }
export async function loadMapData(): Promise<MapData> {
  const { data } = await sb.rpc('sn_map_data')
  return (data as MapData) ?? { places: [], flows: [], alerts: [] }
}
export const ALERT_COLOR: Record<string, string> = { scam: '#e5484d', road: '#f5a524', weather: '#3e9bff' }
