import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import maplibregl, { type GeoJSONSource, type Map as MLMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { motion, AnimatePresence } from 'motion/react'
import { ArrowLeft, Layers, Plus, ShieldAlert, Construction, CloudRain, Camera, Route, Ticket, X, LocateFixed, ArrowRight } from 'lucide-react'
import { AlertBody, ReportAlert } from '../../components/AlertKit'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/auth'
import { loadCities, findCity, type City } from '../../lib/cities'
import { ALERT_COLOR, loadMapData, type MapAlert, type MapData, type MapPlace } from '../../lib/mapdata'
import { img } from '../../lib/format'

/*
  The Sanchaari map: built from what travellers post and where they are going.
  Heat shows where the photos and people are, arcs show city-to-city travel, and pins show
  scam, road and weather alerts that expire on their own. Country borders from the base map are hidden.
*/

type LayerKey = 'travel' | 'photos' | 'trips' | 'scam' | 'road' | 'weather'
const ALL: LayerKey[] = ['travel', 'photos', 'trips', 'scam', 'road', 'weather']
const ICON = { travel: Route, photos: Camera, trips: Ticket, scam: ShieldAlert, road: Construction, weather: CloudRain }

function arc(a: [number, number], b: [number, number], steps = 32): [number, number][] {
  // a gentle curve above the straight line, so overlapping routes stay readable
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  const dx = b[0] - a[0], dy = b[1] - a[1]
  const c: [number, number] = [mx - dy * 0.22, my + dx * 0.22]
  const out: [number, number][] = []
  for (let i = 0; i <= steps; i++) { const t = i / steps; out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]) }
  return out
}

export default function MapPage() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate()
  const [sp] = useSearchParams()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const [data, setData] = useState<MapData | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [ready, setReady] = useState(false)
  const [on, setOn] = useState<Record<LayerKey, boolean>>(() => Object.fromEntries(ALL.map((k) => [k, true])) as Record<LayerKey, boolean>)
  const [panel, setPanel] = useState(false)
  const [place, setPlace] = useState<MapPlace | null>(null)
  const [alert, setAlert] = useState<MapAlert | null>(null)
  const [report, setReport] = useState(false)
  const [noGL, setNoGL] = useState(false)
  const dark = document.documentElement.classList.contains('dark')

  useEffect(() => { loadMapData().then(setData); loadCities().then(setCities) }, [])

  // flows need city coordinates from the shared city list
  const geo = useMemo(() => {
    if (!data || !cities.length) return null
    const byName = new Map(data.places.map((p) => [p.slug, p]))
    const flows = data.flows.map((f) => {
      const from = findCity(cities, f.from_city); if (!from) return null
      const toP = f.to_slug ? byName.get(f.to_slug) : null
      const to = toP ? { lat: toP.lat, lng: toP.lng } : findCity(cities, f.to_name); if (!to) return null
      return { type: 'Feature' as const, properties: { n: f.n, from: f.from_city, to: f.to_name }, geometry: { type: 'LineString' as const, coordinates: arc([from.lng, from.lat], [to.lng, to.lat]) } }
    }).filter(Boolean)
    const people = data.flows.reduce((x, f) => x + f.n, 0)
    const places = data.places.map((p) => ({ type: 'Feature' as const, properties: { slug: p.slug, name: lang === 'hi' ? p.name_hi || p.name : p.name, w: p.posts * 2 + p.travellers * 3 + p.trips * 2 + p.tips + 1, trips: p.trips }, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] } }))
    const alerts = data.alerts.filter((a) => a.lat != null).map((a) => ({ type: 'Feature' as const, properties: { id: a.id, kind: a.kind, color: ALERT_COLOR[a.kind] }, geometry: { type: 'Point' as const, coordinates: [a.lng!, a.lat!] } }))
    return { flows: { type: 'FeatureCollection' as const, features: flows }, places: { type: 'FeatureCollection' as const, features: places }, alerts: { type: 'FeatureCollection' as const, features: alerts }, people }
  }, [data, cities, lang])

  useEffect(() => {
    if (!box.current || map.current) return
    let m: MLMap
    try { m = new maplibregl.Map({
      container: box.current, style: `https://tiles.openfreemap.org/styles/${dark ? 'dark' : 'positron'}`,
      center: [79, 22.5], zoom: 3.6, minZoom: 3, maxZoom: 14, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
      maxBounds: [[60, 4], [100, 38]],
    }) } catch { setNoGL(true); return }
    m.touchZoomRotate.disableRotation()
    m.on('load', () => {
      // hide borders and place labels outside India from the base style
      for (const l of m.getStyle().layers ?? []) if (/boundary|admin/i.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none')
      if (dark) {
        const paint = (id: string, k: string, v: unknown) => { if (m.getLayer(id)) m.setPaintProperty(id, k as never, v as never) }
        paint('background', 'background-color', '#24262b')
        paint('water', 'fill-color', '#0d1420')
        paint('waterway', 'line-color', '#0d1420')
        paint('landuse_park', 'fill-color', '#2a2d31')
        paint('highway_major_subtle', 'line-color', '#3a3d44')
        paint('highway_motorway_subtle', 'line-color', '#3a3d44')
        for (const id of ['place_city', 'place_city_large', 'place_town', 'place_state', 'place_country_major', 'place_country_minor', 'place_country_other']) paint(id, 'text-color', '#9a9ca3')
      }
      m.resize()
      setReady(true)
    })
    map.current = m
    const ro = new ResizeObserver(() => m.resize()); if (box.current) ro.observe(box.current)
    return () => { ro.disconnect(); m.remove(); map.current = null }
  }, []) // eslint-disable-line

  // data layers
  useEffect(() => {
    const m = map.current; if (!m || !ready || !geo) return
    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent-500').trim() || '#ece8e0'
    const set = (id: string, d: unknown) => { const s = m.getSource(id) as GeoJSONSource | undefined; if (s) s.setData(d as never); else m.addSource(id, { type: 'geojson', data: d as never }) }
    set('flows', geo.flows); set('places', geo.places); set('alerts', geo.alerts)
    if (!m.getLayer('heat')) {
      m.addLayer({ id: 'heat', type: 'heatmap', source: 'places', paint: {
        'heatmap-weight': ['interpolate', ['linear'], ['get', 'w'], 0, 0.35, 15, 1],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 3, 1.6, 9, 3],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 3, 30, 9, 70],
        'heatmap-opacity': 0.85,
        'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(0,0,0,0)', 0.1, 'rgba(255,170,60,.35)', 0.3, 'rgba(255,120,40,.6)', 0.6, 'rgba(229,72,77,.85)', 1, 'rgba(255,240,210,1)'],
      } })
      m.addLayer({ id: 'flows', type: 'line', source: 'flows', layout: { 'line-cap': 'round' }, paint: { 'line-color': accent, 'line-opacity': 0.75, 'line-width': ['interpolate', ['linear'], ['get', 'n'], 1, 1.2, 10, 4], 'line-dasharray': [0.5, 2] } })
      m.addLayer({ id: 'places', type: 'circle', source: 'places', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 3.5, 9, 9], 'circle-color': dark ? '#ffffff' : '#111112', 'circle-stroke-width': 2, 'circle-stroke-color': accent } })
      m.addLayer({ id: 'trip-rings', type: 'circle', source: 'places', filter: ['>', ['get', 'trips'], 0], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 7, 9, 16], 'circle-color': 'transparent', 'circle-stroke-width': 1.5, 'circle-stroke-color': accent, 'circle-stroke-opacity': 0.7 } })
      m.addLayer({ id: 'place-labels', type: 'symbol', source: 'places', minzoom: 4.6, layout: { 'text-field': ['get', 'name'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': dark ? '#fff' : '#111', 'text-halo-color': dark ? '#000' : '#fff', 'text-halo-width': 1.2 } })
      m.addLayer({ id: 'alerts-halo', type: 'circle', source: 'alerts', paint: { 'circle-radius': 13, 'circle-color': ['get', 'color'], 'circle-opacity': 0.22 } })
      m.addLayer({ id: 'alerts', type: 'circle', source: 'alerts', paint: { 'circle-radius': 6.5, 'circle-color': ['get', 'color'], 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } })
      // dashes that travel along the routes
      let step = 0
      const seq = [[0, 0.5, 2], [0.5, 0.5, 1.5], [1, 0.5, 1], [1.5, 0.5, 0.5], [2, 0.5, 0]]
      const tick = () => { if (!map.current?.getLayer('flows')) return; step = (step + 1) % seq.length; const s = seq[step]; map.current.setPaintProperty('flows', 'line-dasharray', s[0] ? [s[0], s[1], s[2]] : [s[1], s[2]]) }
      const iv = setInterval(tick, 160); m.once('remove', () => clearInterval(iv))
      const pick = (layer: string, fn: (f: maplibregl.MapGeoJSONFeature) => void) => {
        m.on('click', layer, (e) => { const f = e.features?.[0]; if (f) fn(f) })
        m.on('mouseenter', layer, () => { m.getCanvas().style.cursor = 'pointer' }); m.on('mouseleave', layer, () => { m.getCanvas().style.cursor = '' })
      }
      pick('places', (f) => { const p = data?.places.find((x) => x.slug === f.properties.slug); if (p) { setAlert(null); setPlace(p); m.easeTo({ center: [p.lng, p.lat], zoom: Math.max(m.getZoom(), 6.5), duration: 700 }); try { navigator.vibrate?.(8) } catch { /* ignore */ } } })
      pick('alerts', (f) => { const a = data?.alerts.find((x) => x.id === f.properties.id); if (a) { setPlace(null); setAlert(a); try { navigator.vibrate?.([8, 30, 8]) } catch { /* ignore */ } } })
    }
  }, [ready, geo]) // eslint-disable-line

  // layer toggles
  useEffect(() => {
    const m = map.current; if (!m || !ready || !m.getLayer('heat')) return
    const vis = (id: string, v: boolean) => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none')
    vis('flows', on.travel); vis('heat', on.photos); vis('trip-rings', on.trips)
    const kinds = (['scam', 'road', 'weather'] as const).filter((k) => on[k])
    for (const id of ['alerts', 'alerts-halo']) m.setFilter(id, ['in', ['get', 'kind'], ['literal', kinds]])
  }, [on, ready, geo])

  // deep links: ?city= or ?place= fly there
  useEffect(() => {
    const m = map.current; if (!m || !ready || !data) return
    const slug = sp.get('place'); const city = sp.get('city')
    if (slug) { const p = data.places.find((x) => x.slug === slug); if (p) { m.flyTo({ center: [p.lng, p.lat], zoom: 8, duration: 1600 }); setPlace(p) } }
    else if (city && cities.length) {
      const c = findCity(cities, city)
      if (c) { m.flyTo({ center: [c.lng, c.lat], zoom: 8.5, duration: 1600 }); const el = document.createElement('div'); el.className = 'sn-pulse'; new maplibregl.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(m) }
    }
  }, [ready, data, cities, sp])

  const counts = useMemo(() => ({ scam: data?.alerts.filter((a) => a.kind === 'scam').length ?? 0, road: data?.alerts.filter((a) => a.kind === 'road').length ?? 0, weather: data?.alerts.filter((a) => a.kind === 'weather').length ?? 0 }), [data])
  const layerName: Record<LayerKey, string> = { travel: t('map_l_travel'), photos: t('map_l_photos'), trips: t('map_l_trips'), scam: t('map_l_scam'), road: t('map_l_road'), weather: t('map_l_weather') }

  if (noGL) return <MapFallback data={data} onBack={() => (history.length > 1 ? nav(-1) : nav('/app'))} />
  return (
    <div className="fixed inset-0 z-40 bg-night-950 lg:relative lg:h-dvh">
      <div className="absolute inset-0"><div ref={box} className="h-full w-full" /></div>
      <style>{`.sn-pulse{width:18px;height:18px;border-radius:50%;background:var(--accent-500);box-shadow:0 0 0 0 rgba(255,255,255,.6);animation:snp 1.6s infinite}@keyframes snp{to{box-shadow:0 0 0 22px rgba(255,255,255,0)}}.maplibregl-ctrl-attrib{font-size:10px}`}</style>

      <div className="safe-t pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 p-3">
        <button onClick={() => (history.length > 1 ? nav(-1) : nav('/app'))} className="glass pointer-events-auto grid size-11 place-items-center rounded-full text-white active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <div className="glass pointer-events-auto min-w-0 flex-1 rounded-2xl px-4 py-2 text-white">
          <div className="font-display text-[20px] leading-tight">{t('map_title')}</div>
          {geo && <div className="truncate text-[12px] text-white/65">{t('map_people_moving', { n: geo.people })}</div>}
        </div>
        <button onClick={() => setPanel((x) => !x)} className="glass pointer-events-auto grid size-11 place-items-center rounded-full text-white active:scale-90" aria-label={t('map_layers')} aria-expanded={panel}><Layers className="size-5" /></button>
      </div>

      <AnimatePresence>{panel && (
        <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.2 }}
          className="glass absolute right-3 top-[76px] z-20 w-60 rounded-3xl p-3 text-white">
          <div className="eyebrow mb-2 px-1 text-white/60">{t('map_layers')}</div>
          {ALL.map((k) => { const I = ICON[k]; const c = k === 'scam' || k === 'road' || k === 'weather' ? ALERT_COLOR[k] : undefined; return (
            <button key={k} onClick={() => setOn((x) => ({ ...x, [k]: !x[k] }))} aria-pressed={on[k]} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left text-[14px] font-semibold active:scale-[.98]">
              <span className="grid size-8 place-items-center rounded-full" style={{ background: c ? c + '33' : 'rgba(255,255,255,.1)', color: c ?? '#fff' }}><I className="size-4" /></span>
              <span className="flex-1">{layerName[k]}{c && <span className="ml-1 text-white/50">{counts[k as 'scam']}</span>}</span>
              <span className={`h-5 w-9 rounded-full p-0.5 transition ${on[k] ? 'bg-marigold-500' : 'bg-white/20'}`}><span className={`block size-4 rounded-full bg-white transition ${on[k] ? 'translate-x-4' : ''}`} /></span>
            </button>) })}
        </motion.div>)}
      </AnimatePresence>

      {/* legend */}
      {!place && !alert && <div className="pointer-events-none absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-10 flex items-end justify-between gap-2">
        <div className="glass pointer-events-auto rounded-2xl px-3 py-2 text-[11px] font-semibold text-white">
          <div className="flex items-center gap-3">
            {(['scam', 'road', 'weather'] as const).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full ring-2 ring-white" style={{ background: ALERT_COLOR[k] }} />{t('alert_' + k).split(' ')[0]}</span>)}
          </div>
          <div className="mt-1.5 flex items-center gap-3 text-white/70"><span className="inline-flex items-center gap-1.5"><span className="h-2 w-6 rounded-full bg-gradient-to-r from-amber-300/40 via-orange-500/70 to-red-500" />{t('map_l_photos')}</span><span className="inline-flex items-center gap-1.5"><span className="h-0 w-5 border-t-2 border-dashed border-white/80" />{t('map_l_travel')}</span></div>
        </div>
        <div className="pointer-events-auto flex flex-col gap-2">
          <button onClick={() => navigator.geolocation?.getCurrentPosition((p) => map.current?.flyTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 9 }))} className="glass grid size-11 place-items-center rounded-full text-white active:scale-90" aria-label="My location"><LocateFixed className="size-5" /></button>
          <button onClick={() => (me ? setReport(true) : nav('/app/login'))} className="plunk grid size-12 place-items-center rounded-2xl bg-marigold-500 text-ink-900" aria-label={t('map_report')}><Plus className="size-6" /></button>
        </div>
      </div>}

      <AnimatePresence>
        {place && <BottomCard key={place.slug} onClose={() => setPlace(null)}>
          <div className="flex gap-3">
            <div className="size-20 shrink-0 overflow-hidden rounded-2xl bg-night-800">{place.photo_url && <img src={img(place.photo_url, 300)} alt="" className="size-full object-cover" />}</div>
            <div className="min-w-0 flex-1">
              <div className="eyebrow text-marigold-400">{place.state}</div>
              <div className="font-display text-[28px] leading-none">{lang === 'hi' ? place.name_hi || place.name : place.name}</div>
              <div className="mt-2 flex flex-wrap gap-x-3 text-[12.5px] text-white/70"><span>{t('map_trips_n', { n: place.trips })}</span><span>{t('map_posts_n', { n: place.posts })}</span><span>{t('map_tips_n', { n: place.tips })}</span></div>
            </div>
          </div>
          {data && data.alerts.some((a) => a.place_slug === place.slug) && <div className="mt-3 space-y-1.5">{data.alerts.filter((a) => a.place_slug === place.slug).slice(0, 2).map((a) => (
            <button key={a.id} onClick={() => { setPlace(null); setAlert(a) }} className="flex w-full items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2 text-left text-[13px]"><span className="size-2 rounded-full" style={{ background: ALERT_COLOR[a.kind] }} /><span className="truncate">{a.title}</span></button>))}</div>}
          <Link to={`/app/place/${place.slug}`} viewTransition className="plunk mt-4 flex h-12 items-center justify-center gap-2 rounded-xl bg-marigold-500 font-bold text-ink-900">{t('map_place_open')}<ArrowRight className="size-4" /></Link>
        </BottomCard>}
        {alert && <BottomCard key={alert.id} onClose={() => setAlert(null)}><AlertBody a={alert} onVoted={(c) => setData((d) => d && { ...d, alerts: d.alerts.map((x) => (x.id === alert.id ? { ...x, ...c } : x)) })} /></BottomCard>}
      </AnimatePresence>

      {report && <ReportAlert onClose={() => setReport(false)} places={data?.places ?? []} />}
    </div>
  )
}

function BottomCard({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}
      drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => { if (i.offset.y > 80) onClose() }}
      className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-20 mx-auto max-w-md rounded-[28px] border border-white/10 bg-night-900/95 p-4 text-white shadow-2xl backdrop-blur-xl">
      <div className="mx-auto -mt-1 mb-3 h-1 w-10 rounded-full bg-white/20" />
      <button onClick={onClose} className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-white/10" aria-label="Close"><X className="size-4" /></button>
      {children}
    </motion.div>
  )
}


/** Shown on the rare device that cannot draw the map: the same places and alerts as a list. */
function MapFallback({ data, onBack }: { data: MapData | null; onBack: () => void }) {
  const { t, lang } = useT()
  const places = [...(data?.places ?? [])].sort((a, b) => b.posts + b.trips + b.travellers - (a.posts + a.trips + a.travellers))
  return (
    <div className="min-h-dvh bg-night-950 pb-10 text-white">
      <div className="safe-t flex h-14 items-center gap-2 px-3"><button onClick={onBack} className="grid size-10 place-items-center rounded-full bg-white/10" aria-label={t('back')}><ArrowLeft className="size-5" /></button><span className="font-display text-[22px]">{t('map_title')}</span></div>
      {data && data.alerts.length > 0 && <div className="space-y-2 px-4">{data.alerts.map((a) => <div key={a.id} className="rounded-3xl bg-night-900 p-4"><AlertBody a={a} /></div>)}</div>}
      <ul className="mt-4 divide-y divide-white/10 px-4">{places.map((p) => (
        <li key={p.slug}><Link to={`/app/place/${p.slug}`} className="flex items-center gap-3 py-3">
          <div className="size-12 shrink-0 overflow-hidden rounded-xl bg-night-800">{p.photo_url && <img src={img(p.photo_url, 200)} alt="" className="size-full object-cover" />}</div>
          <div className="min-w-0 flex-1"><div className="font-semibold">{lang === 'hi' ? p.name_hi || p.name : p.name}</div><div className="text-xs text-white/55">{p.state} · {t('map_trips_n', { n: p.trips })} · {t('map_posts_n', { n: p.posts })}</div></div>
          <ArrowRight className="size-4 text-white/40" />
        </Link></li>))}</ul>
    </div>
  )
}
