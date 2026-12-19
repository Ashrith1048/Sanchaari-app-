import { Award, Footprints, Map, Mountain, Lightbulb, HeartHandshake, ShieldAlert, Construction, BookOpen } from 'lucide-react'
export const BADGES: Record<string, { icon: typeof Award; tone: string }> = {
  passport: { icon: BookOpen, tone: '#8a8a92' },
  first_trip: { icon: Footprints, tone: '#f5a524' },
  trips_3: { icon: Mountain, tone: '#2fb67c' },
  trips_10: { icon: Award, tone: '#c084fc' },
  states_3: { icon: Map, tone: '#3e9bff' },
  first_tip: { icon: Lightbulb, tone: '#f5c518' },
  helpful_10: { icon: HeartHandshake, tone: '#ff7a59' },
  scam_spotter: { icon: ShieldAlert, tone: '#e5484d' },
  road_reporter: { icon: Construction, tone: '#f5a524' },
}
export const ALL_BADGES = Object.keys(BADGES)

/** Draws a shareable badge card (1080 x 1350) with the traveller's own photo. Returns a PNG blob. */
export async function badgeCard(o: { badge: string; title: string; sub: string; name: string; handle: string; member: number; photo?: string | null; tone: string }): Promise<Blob> {
  const W = 1080, H = 1350
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const night = css.getPropertyValue('--night-950').trim() || '#070708'
  const accent = css.getPropertyValue('--accent-500').trim() || '#ece8e0'
  g.fillStyle = night; g.fillRect(0, 0, W, H)
  const grad = g.createRadialGradient(W / 2, 420, 50, W / 2, 420, 700); grad.addColorStop(0, o.tone + '55'); grad.addColorStop(1, 'transparent')
  g.fillStyle = grad; g.fillRect(0, 0, W, H)
  // photo in a stamp
  const cx = W / 2, cy = 470, r = 260
  g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.closePath(); g.clip()
  let drew = false
  if (o.photo) {
    try {
      const im = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = o.photo! })
      const s = Math.max((r * 2) / im.width, (r * 2) / im.height)
      g.drawImage(im, cx - (im.width * s) / 2, cy - (im.height * s) / 2, im.width * s, im.height * s); drew = true
    } catch { /* fall back to initials */ }
  }
  if (!drew) { g.fillStyle = '#1b1b1f'; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.fillStyle = accent; g.font = '700 200px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.name.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase(), cx, cy + 10) }
  g.restore()
  g.lineWidth = 14; g.strokeStyle = o.tone; g.beginPath(); g.arc(cx, cy, r + 18, 0, Math.PI * 2); g.stroke()
  g.setLineDash([6, 14]); g.lineWidth = 4; g.strokeStyle = accent; g.beginPath(); g.arc(cx, cy, r + 44, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
  // ribbon
  g.fillStyle = o.tone; roundRect(g, cx - 300, cy + r - 20, 600, 96, 48); g.fill()
  g.fillStyle = '#111'; g.font = '800 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.title.toUpperCase(), cx, cy + r + 28)
  g.fillStyle = '#fff'; g.font = '600 46px Georgia, serif'; g.fillText(o.sub, cx, 960)
  g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '600 36px system-ui, sans-serif'; g.fillText(`${o.name} · @${o.handle}`, cx, 1030)
  g.fillStyle = accent; g.font = '800 30px system-ui, sans-serif'; g.fillText('SANCHAARI PASSPORT', cx, 1180)
  g.fillStyle = 'rgba(255,255,255,.5)'; g.font = '600 28px ui-monospace, monospace'; g.fillText(`MEMBER № ${o.member}`, cx, 1228)
  return await new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
