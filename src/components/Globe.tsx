import { useEffect, useRef } from 'react'
import createGlobe from 'cobe'
import { useReducedMotion } from 'motion/react'

/** A slowly turning globe that settles on India, with a dot for every city people travel from. Drag to spin it. */
export function Globe({ markers, className = '' }: { markers: { location: [number, number]; size: number }[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  const drag = useRef<number | null>(null)
  const extra = useRef(0)
  useEffect(() => {
    const c = ref.current; if (!c) return
    let w = c.offsetWidth
    const onResize = () => { w = c.offsetWidth }
    addEventListener('resize', onResize)
    const css = getComputedStyle(document.documentElement)
    const hex = (v: string, f: string) => { const h = (css.getPropertyValue(v).trim() || f).replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255] as [number, number, number] }
    // India sits around 78°E; phi turns the globe, theta tilts it toward the north
    let phi = 4.6
    const target = 4.75
    let g: { destroy: () => void } | null = null
    try { g = createGlobe(c, {
      devicePixelRatio: Math.min(2, devicePixelRatio), width: w * 2, height: w * 2, phi, theta: 0.32,
      dark: 1, diffuse: 1.15, mapSamples: 22000, mapBrightness: 5.5, mapBaseBrightness: 0.02,
      baseColor: hex('--night-700', '#232327'), markerColor: hex('--accent-500', '#ece8e0'), glowColor: hex('--brand-700', '#3a3a40'),
      markers, scale: 1, opacity: 0.95,
      onRender: (s) => {
        if (drag.current == null && !reduce) phi += (target - phi) * 0.02 + 0.0009
        s.phi = phi + extra.current; s.width = w * 2; s.height = w * 2
      },
    }) } catch { /* no 3D graphics on this device: the page works without the globe */ }
    if (g) c.style.opacity = '1'
    return () => { g?.destroy(); removeEventListener('resize', onResize) }
  }, [markers.length]) // eslint-disable-line
  return (
    <canvas ref={ref} className={`aspect-square w-full cursor-grab touch-pan-y opacity-0 transition-opacity duration-1000 active:cursor-grabbing ${className}`}
      onPointerDown={(e) => { drag.current = e.clientX - extra.current * 200 }}
      onPointerUp={() => { drag.current = null }} onPointerOut={() => { drag.current = null }}
      onPointerMove={(e) => { if (drag.current != null) extra.current = (e.clientX - drag.current) / 200 }} />
  )
}
