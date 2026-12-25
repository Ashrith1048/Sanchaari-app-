/** Draws the shareable year card (1080 x 1350) in the Milestone look: tarmac, chalk and highway yellow. Returns a PNG blob. */
export async function recapCard(o: { year: number; title: string; km: number; kmLabel: string; stats: { n: number; l: string }[]; name: string; handle: string; foot?: string }): Promise<Blob> {
  const W = 1080, H = 1350
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!
  try { await document.fonts?.ready } catch { /* fonts are optional */ }
  const D = '"Anek Latin", "Anek Devanagari", "Inter", system-ui, sans-serif', B = '"Inter", "Anek Devanagari", system-ui, sans-serif'
  const TAR = '#17150F', CHALK = '#F4F1EA', YEL = '#FFC400'
  g.fillStyle = TAR; g.fillRect(0, 0, W, H)
  const glow = g.createRadialGradient(W / 2, 380, 40, W / 2, 380, 720); glow.addColorStop(0, 'rgba(255,196,0,.22)'); glow.addColorStop(1, 'rgba(255,196,0,0)')
  g.fillStyle = glow; g.fillRect(0, 0, W, H)
  // the road: a yellow centre line running down the card
  g.save(); g.strokeStyle = 'rgba(255,196,0,.18)'; g.lineWidth = 14; g.setLineDash([60, 46]); g.beginPath(); g.moveTo(W - 120, 0); g.bezierCurveTo(W - 40, 420, W - 300, 760, W - 140, H); g.stroke(); g.restore()
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  g.fillStyle = YEL; g.font = `800 34px ${B}`; g.fillText('SANCHAARI', 90, 130)
  g.fillStyle = 'rgba(244,241,234,.6)'; g.font = `600 34px ${B}`; g.fillText(o.title, 90, 186)
  g.fillStyle = CHALK; g.font = `700 300px ${D}`; g.fillText(o.km.toLocaleString('en-IN'), 80, 500)
  g.fillStyle = YEL; g.font = `700 52px ${D}`; g.fillText(o.kmLabel, 90, 576)
  // four stat tiles
  const tw = (W - 180 - 30) / 2, th = 210
  o.stats.slice(0, 4).forEach((s, k) => {
    const x = 90 + (k % 2) * (tw + 30), y = 650 + Math.floor(k / 2) * (th + 30)
    g.fillStyle = 'rgba(244,241,234,.06)'; rr(g, x, y, tw, th, 36); g.fill()
    g.strokeStyle = 'rgba(244,241,234,.12)'; g.lineWidth = 2; rr(g, x, y, tw, th, 36); g.stroke()
    g.fillStyle = CHALK; g.font = `700 110px ${D}`; g.fillText(s.n.toLocaleString('en-IN'), x + 36, y + 128)
    g.fillStyle = 'rgba(244,241,234,.65)'; g.font = `600 34px ${B}`; g.fillText(s.l, x + 38, y + 178)
  })
  if (o.foot) { g.fillStyle = 'rgba(244,241,234,.75)'; g.font = `600 34px ${B}`; g.fillText(o.foot.slice(0, 48), 90, 1170) }
  g.fillStyle = YEL; rr(g, 90, 1215, 8, 60, 4); g.fill()
  g.fillStyle = CHALK; g.font = `700 40px ${D}`; g.fillText(o.name.slice(0, 28), 120, 1245)
  g.fillStyle = 'rgba(244,241,234,.55)'; g.font = `600 30px ${B}`; g.fillText('@' + o.handle, 120, 1282)
  g.textAlign = 'right'; g.fillStyle = YEL; g.font = `700 64px ${D}`; g.fillText(String(o.year), W - 90, 1278)
  return await new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
