/* Small helpers for the India map: curves, colour ramps and device checks. */

/** A gentle curve above the straight line, so overlapping routes stay readable. */
export function arc(a: [number, number], b: [number, number], steps = 48): [number, number][] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const c: [number, number] = [mx - dy * 0.22, my + dx * 0.22]
  const out: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]])
  }
  return out
}

/** True when the browser can draw a WebGL map. */
export function webglOK(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')))
  } catch { return false }
}

export const reducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** India's mainland plus the islands, used for the opening camera. */
export const INDIA_BOUNDS: [[number, number], [number, number]] = [[68.0, 7.0], [97.5, 35.6]]

/*
  The Sanchaari heat ramp: road at night warming into Highway Yellow, with a Chalk white core
  where the most photos are. Kept here so the legend always matches the map.
*/
export const HEAT_STOPS: [number, string][] = [
  [0, 'rgba(23,21,15,0)'],
  [0.08, 'rgba(120,84,0,0.22)'],
  [0.22, 'rgba(204,140,0,0.48)'],
  [0.42, 'rgba(255,196,0,0.72)'],
  [0.68, 'rgba(255,221,102,0.9)'],
  [1, 'rgba(244,241,234,1)'],
]
export const HEAT_CSS = `linear-gradient(90deg, ${HEAT_STOPS.slice(1).map(([s, c]) => `${c} ${Math.round(s * 100)}%`).join(', ')})`

/** A line-gradient with a bright comet head at progress p (0 to 1) and a fading tail behind it. */
export function cometGradient(p: number, color: string): unknown[] {
  const tail = 0.28
  const raw: [number, string][] = [
    [0, 'rgba(255,255,255,0)'],
    [p - tail, 'rgba(255,255,255,0)'],
    [p - 0.04, color],
    [p, '#ffffff'],
    [p + 0.012, 'rgba(255,255,255,0)'],
    [1, 'rgba(255,255,255,0)'],
  ]
  const stops: [number, string][] = []
  for (const [s, c] of raw) {
    const v = Math.min(1, Math.max(0, s))
    if (stops.length && v <= stops[stops.length - 1][0]) continue
    stops.push([v, c])
  }
  if (stops[stops.length - 1][0] < 1) stops.push([1, 'rgba(255,255,255,0)'])
  return ['interpolate', ['linear'], ['line-progress'], ...stops.flat()]
}

/** Distance in km between two points, rounded. */
export function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, r = Math.PI / 180
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)))
}

/** Alerts that have run past their expiry are dropped on the client too. */
export const isLive = (a: { expires_at: string | null }) => !a.expires_at || new Date(a.expires_at).getTime() > Date.now()
