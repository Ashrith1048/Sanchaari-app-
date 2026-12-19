// Indian cities for search and maps. The list (4,200+ places with state and coordinates) loads once, on first use.
export type City = { name: string; state: string; lat: number; lng: number }

// Popular names people type, mapped to the name in the list. Both are searched.
const ALIASES: Record<string, string> = {
  bangalore: 'Bengaluru', bengaluru: 'Bengaluru', bombay: 'Mumbai', madras: 'Chennai', calcutta: 'Kolkata',
  kochi: 'Cochin', cochin: 'Cochin', mysore: 'Mysuru', mysuru: 'Mysuru', pondicherry: 'Puducherry', pondy: 'Puducherry',
  gurugram: 'Gurgaon', trivandrum: 'Thiruvananthapuram', vizag: 'Visakhapatnam', prayagraj: 'Allahabad',
  alleppey: 'Alappuzha', coorg: 'Madikeri', ooty: 'Ooty', panjim: 'Panaji', benares: 'Varanasi', banaras: 'Varanasi',
  baroda: 'Vadodara', poona: 'Pune', mangalore: 'Mangaluru', hubli: 'Hubballi', belgaum: 'Belagavi', gulbarga: 'Kalaburagi',
  shimoga: 'Shivamogga', tumkur: 'Tumakuru', calicut: 'Kozhikode', trichy: 'Tiruchirappalli', tanjore: 'Thanjavur', cuttack: 'Cuttack',
}
// Big cities first in suggestions.
const TOP = ['Bengaluru', 'Mumbai', 'Delhi', 'New Delhi', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Ahmedabad', 'Jaipur', 'Cochin', 'Goa', 'Panaji',
  'Lucknow', 'Chandigarh', 'Indore', 'Bhopal', 'Visakhapatnam', 'Coimbatore', 'Mysuru', 'Surat', 'Nagpur', 'Thiruvananthapuram', 'Vadodara', 'Guwahati',
  'Bhubaneswar', 'Dehradun', 'Varanasi', 'Udaipur', 'Mangaluru', 'Madurai', 'Kozhikode', 'Vijayawada', 'Noida', 'Gurgaon', 'Rishikesh', 'Manali', 'Shimla',
  'Leh', 'Darjeeling', 'Gangtok', 'Shillong', 'Puducherry', 'Ooty', 'Munnar', 'Madikeri', 'Hampi', 'Gokarna', 'Alappuzha', 'Amritsar', 'Agra', 'Jodhpur']
const rank = new Map(TOP.map((n, i) => [n, i]))

let cache: City[] | null = null
let loading: Promise<City[]> | null = null
export function loadCities(): Promise<City[]> {
  if (cache) return Promise.resolve(cache)
  if (!loading) loading = fetch('/data/in-cities.json').then((r) => r.json()).then((rows: [string, string, number, number][]) => {
    cache = rows.map(([name, state, lat, lng]) => ({ name, state, lat, lng }))
    // a few extra travel names that are not municipal towns
    for (const c of EXTRA) if (!cache.some((x) => x.name === c.name)) cache.push(c)
    return cache
  })
  return loading
}
const EXTRA: City[] = [
  { name: 'Goa', state: 'Goa', lat: 15.4909, lng: 73.8278 }, { name: 'Munnar', state: 'Kerala', lat: 10.0889, lng: 77.0595 },
  { name: 'Hampi', state: 'Karnataka', lat: 15.335, lng: 76.46 }, { name: 'Gokarna', state: 'Karnataka', lat: 14.5479, lng: 74.3188 },
  { name: 'Ooty', state: 'Tamil Nadu', lat: 11.4102, lng: 76.695 }, { name: 'Spiti', state: 'Himachal Pradesh', lat: 32.2461, lng: 78.0349 },
  { name: 'Varkala', state: 'Kerala', lat: 8.7379, lng: 76.7163 }, { name: 'Wayanad', state: 'Kerala', lat: 11.6854, lng: 76.132 },
  { name: 'Coorg', state: 'Karnataka', lat: 12.4244, lng: 75.7382 }, { name: 'Ladakh', state: 'Ladakh', lat: 34.1526, lng: 77.5771 },
  { name: 'Andaman', state: 'Andaman and Nicobar Islands', lat: 11.6234, lng: 92.7265 }, { name: 'Meghalaya', state: 'Meghalaya', lat: 25.5788, lng: 91.8933 },
  { name: 'Kolukkumalai', state: 'Tamil Nadu', lat: 10.0713, lng: 77.2375 }, { name: 'Kanyakumari', state: 'Tamil Nadu', lat: 8.0883, lng: 77.5385 },
]

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, '').trim()

export function searchCities(all: City[], q: string, limit = 8): City[] {
  const n = norm(q)
  if (n.length < 2) return []
  const alias = Object.entries(ALIASES).filter(([k]) => k.startsWith(n)).map(([, v]) => v)
  const scored: { c: City; s: number }[] = []
  for (const c of all) {
    const cn = norm(c.name)
    let s = -1
    if (alias.includes(c.name)) s = 0
    else if (cn.startsWith(n)) s = 1
    else if (cn.split(' ').some((w) => w.startsWith(n))) s = 2
    else if (n.length >= 3 && cn.includes(n)) s = 3
    if (s >= 0) scored.push({ c, s: s * 1000 + (rank.get(c.name) ?? 500) })
  }
  scored.sort((a, b) => a.s - b.s || a.c.name.localeCompare(b.c.name))
  const seen = new Set<string>(); const out: City[] = []
  for (const { c } of scored) { const k = c.name + c.state; if (!seen.has(k)) { seen.add(k); out.push(c) } if (out.length >= limit) break }
  return out
}

/** best coordinates for a city name as people write it */
export function findCity(all: City[], name: string): City | null {
  if (!name) return null
  const n = norm(name)
  const target = ALIASES[n] ?? name
  const tn = norm(target)
  const exact = all.filter((c) => norm(c.name) === tn)
  if (exact.length) return exact.sort((a, b) => (rank.get(a.name) ?? 500) - (rank.get(b.name) ?? 500))[0]
  return searchCities(all, name, 1)[0] ?? null
}

/** straight-line distance in km */
export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180, R = 6371
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}
