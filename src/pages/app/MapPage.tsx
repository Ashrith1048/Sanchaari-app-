import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import maplibregl, { type GeoJSONSource, type Map as MLMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { ArrowLeft, ArrowRight, Layers, List, LocateFixed, MapPin, Plus, Compass } from 'lucide-react'
import { AlertBody, ReportAlert } from '../../components/AlertKit'
import { useT } from '../../lib/i18n'
import { useAuth } from '../../lib/auth'
import { loadCities, findCity, type City } from '../../lib/cities'
import { ALERT_COLOR, loadMapData, type MapAlert, type MapData, type MapPlace } from '../../lib/mapdata'
import { img } from '../../lib/format'
import { useToast } from '../../components/ui'
import { Ticker } from '../../components/fx'
import { MapSheet } from '../../components/map/MapSheet'
import { MapList } from '../../components/map/MapList'
import { ALL_LAYERS, LayerPanel, MiniLegend, type LayerKey } from '../../components/map/LayerPanel'
import { arc, cometGradient, HEAT_STOPS, INDIA_BOUNDS, isLive, kmBetween, reducedMotion, webglOK } from '../../components/map/geo'

/*
  The Sanchaari map: built from what travellers post and where they are going.
  Heat shows where the photos and people are, arcs show city-to-city travel, and pins show
  scam, road and weather alerts that expire on their own. Country borders from the base map are hidden.
  The map container always fills a fixed or full-height parent, so it can never collapse to zero height.
*/

const ACCENT = '#FFC400'
const CHALK = '#F4F1EA'
const TARMAC = '#17150F'
// routes are split into a few groups whose comets run out of step, so the country feels alive rather than drilled
const COMETS = 3
const cometIds = Array.from({ length: COMETS }, (_, i) => 'flows-comet-' + i)

export default function MapPage() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const still = useReducedMotion()
  const [sp, setSp] = useSearchParams()
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const [data, setData] = useState<MapData | null>(null)
  const dataRef = useRef<MapData | null>(null); dataRef.current = data
  const placeRef = useRef<MapPlace | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [ready, setReady] = useState(false)
  const [introDone, setIntroDone] = useState(false)
  const [slow, setSlow] = useState(false)
  const [on, setOn] = useState<Record<LayerKey, boolean>>(() => Object.fromEntries(ALL_LAYERS.map((k) => [k, true])) as Record<LayerKey, boolean>)
  const [panel, setPanel] = useState(false)
  const [place, setPlace] = useState<MapPlace | null>(null)
  placeRef.current = place
  const [alert, setAlert] = useState<MapAlert | null>(null)
  const [focus, setFocus] = useState<City | null>(null)
  const [report, setReport] = useState(false)
  const [list, setList] = useState(false)
  const [hover, setHover] = useState<{ x: number; y: number; p: MapPlace } | null>(null)
  const [noGL, setNoGL] = useState(() => !webglOK())
  const cityMarker = useRef<maplibregl.Marker | null>(null)
  const meMarker = useRef<maplibregl.Marker | null>(null)

  useEffect(() => { loadMapData().then(setData); loadCities().then(setCities).catch(() => setCities([])) }, [])
  // alerts expire on their own: once a minute, drop any that ran out while the map was open
  useEffect(() => {
    const iv = window.setInterval(() => setData((d) => (d && d.alerts.some((a) => !isLive(a)) ? { ...d, alerts: d.alerts.filter(isLive) } : d)), 60000)
    return () => window.clearInterval(iv)
  }, [])
  useEffect(() => { if (alert && !isLive(alert)) setAlert(null) }, [data, alert])
  const goBack = useCallback(() => (history.length > 1 ? nav(-1) : nav('/app')), [nav])

  // flows need city coordinates from the shared city list
  const geo = useMemo(() => {
    if (!data) return null
    const bySlug = new Map(data.places.map((p) => [p.slug, p]))
    const flows = cities.length ? data.flows.map((f) => {
      const from = findCity(cities, f.from_city); if (!from) return null
      const toP = f.to_slug ? bySlug.get(f.to_slug) : null
      const to = toP ? { lat: toP.lat, lng: toP.lng } : findCity(cities, f.to_name); if (!to) return null
      if (Math.abs(from.lat - to.lat) + Math.abs(from.lng - to.lng) < 0.05) return null
      return { type: 'Feature' as const, properties: { n: f.n, from: f.from_city, to: f.to_name }, geometry: { type: 'LineString' as const, coordinates: arc([from.lng, from.lat], [to.lng, to.lat]) } }
    }).filter((x): x is NonNullable<typeof x> => !!x).map((f, i) => ({ ...f, properties: { ...f.properties, g: i % COMETS } })) : []
    const ends = flows.map((f) => ({ type: 'Feature' as const, properties: { n: f.properties.n }, geometry: { type: 'Point' as const, coordinates: f.geometry.coordinates[f.geometry.coordinates.length - 1] } }))
    const people = data.flows.reduce((x, f) => x + f.n, 0)
    const places = data.places.map((p) => ({ type: 'Feature' as const, properties: { slug: p.slug, name: lang === 'hi' ? p.name_hi || p.name : p.name, w: p.posts * 2 + p.travellers * 3 + p.trips * 2 + p.tips + 1, trips: p.trips }, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] } }))
    const alerts = data.alerts.filter((a) => a.lat != null && a.lng != null).map((a) => ({ type: 'Feature' as const, properties: { id: a.id, kind: a.kind, color: ALERT_COLOR[a.kind], official: a.source === 'official' ? 1 : 0 }, geometry: { type: 'Point' as const, coordinates: [a.lng!, a.lat!] } }))
    const fc = <T,>(features: T[]) => ({ type: 'FeatureCollection' as const, features })
    return { flows: fc(flows), ends: fc(ends), places: fc(places), alerts: fc(alerts), people }
  }, [data, cities, lang])

  // create the map once
  useEffect(() => {
    if (noGL || !box.current || map.current) return
    const calm = reducedMotion()
    let m: MLMap
    try {
      m = new maplibregl.Map({
        container: box.current, style: 'https://tiles.openfreemap.org/styles/dark',
        center: calm ? [79, 22.5] : [84, 6], zoom: calm ? 3.6 : 2.4, pitch: calm ? 0 : 58, bearing: calm ? 0 : -28,
        minZoom: 2, maxZoom: 14, maxPitch: 60, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
        fadeDuration: 200,
      })
    } catch { setNoGL(true); return }
    m.touchZoomRotate.disableRotation()
    m.on('webglcontextlost', () => setNoGL(true))
    const slowTimer = window.setTimeout(() => setSlow(true), 12000)
    m.on('load', () => {
      window.clearTimeout(slowTimer); setSlow(false)
      // hide borders from the base style and repaint it in Tarmac tones
      for (const l of m.getStyle().layers ?? []) if (/boundary|admin/i.test(l.id)) m.setLayoutProperty(l.id, 'visibility', 'none')
      const paint = (id: string, k: string, v: unknown) => { if (m.getLayer(id)) { try { m.setPaintProperty(id, k as never, v as never) } catch { /* layer type differs */ } } }
      paint('background', 'background-color', '#1f1c15')
      paint('water', 'fill-color', '#0c0f12')
      paint('waterway', 'line-color', '#0c0f12')
      paint('landuse_park', 'fill-color', '#24211a')
      paint('landcover_wood', 'fill-color', '#22201a')
      paint('highway_major_subtle', 'line-color', '#3a352a')
      paint('highway_motorway_subtle', 'line-color', '#4d4430')
      for (const id of ['place_city', 'place_city_large', 'place_town', 'place_state', 'place_country_major', 'place_country_minor', 'place_country_other']) paint(id, 'text-color', '#a39d8e')
      m.resize()
      setReady(true)
      // the opening shot: sweep in from the Indian Ocean and settle over the whole country
      const cam = m.cameraForBounds(INDIA_BOUNDS, { padding: { top: 90, bottom: 150, left: 16, right: 16 } })
      const finish = () => { m.setMinZoom(2.8); m.setMaxBounds([[50, -4], [110, 44]]); setIntroDone(true) }
      if (!cam || calm) { if (cam) m.jumpTo({ ...cam, pitch: 0, bearing: 0 }); finish(); return }
      m.once('moveend', finish)
      m.flyTo({ ...cam, pitch: 0, bearing: 0, duration: 3400, curve: 1.3, essential: false })
    })
    map.current = m
    const ro = new ResizeObserver(() => m.resize()); ro.observe(box.current)
    return () => { window.clearTimeout(slowTimer); ro.disconnect(); m.remove(); map.current = null }
  }, [noGL])

  // data layers, added once and then updated in place
  useEffect(() => {
    const m = map.current; if (!m || !ready || !geo) return
    const set = (id: string, d: unknown, extra: Record<string, unknown> = {}) => { const s = m.getSource(id) as GeoJSONSource | undefined; if (s) s.setData(d as never); else m.addSource(id, { type: 'geojson', data: d as never, ...extra } as never) }
    set('flows', geo.flows, { lineMetrics: true }); set('flow-ends', geo.ends); set('places', geo.places); set('alerts', geo.alerts)
    if (m.getLayer('heat')) return
    m.addLayer({ id: 'heat', type: 'heatmap', source: 'places', maxzoom: 12, paint: {
      'heatmap-weight': ['interpolate', ['linear'], ['get', 'w'], 0, 0.3, 20, 1],
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 3, 1.5, 9, 3],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 3, 28, 6, 46, 9, 72],
      'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.9, 11, 0.5],
      'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], ...HEAT_STOPS.flat()] as never,
    } })
    m.addLayer({ id: 'flows-base', type: 'line', source: 'flows', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ACCENT, 'line-opacity': 0.26, 'line-width': ['interpolate', ['linear'], ['get', 'n'], 1, 1, 10, 3] } })
    cometIds.forEach((id, g) => m.addLayer({ id, type: 'line', source: 'flows', filter: ['==', ['get', 'g'], g], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': ['interpolate', ['linear'], ['get', 'n'], 1, 2.2, 10, 5], 'line-blur': 0.6, 'line-gradient': cometGradient(0.35 + g * 0.25, ACCENT) as never } }))
    m.addLayer({ id: 'flow-ends', type: 'circle', source: 'flow-ends', paint: { 'circle-radius': 2.5, 'circle-color': ACCENT, 'circle-opacity': 0.8 } })
    m.addLayer({ id: 'trip-rings', type: 'circle', source: 'places', filter: ['>', ['get', 'trips'], 0], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 7, 9, 16], 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-width': 1.5, 'circle-stroke-color': ACCENT, 'circle-stroke-opacity': 0.75 } })
    m.addLayer({ id: 'places', type: 'circle', source: 'places', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 3.5, 9, 9], 'circle-color': CHALK, 'circle-stroke-width': 2, 'circle-stroke-color': TARMAC } })
    m.addLayer({ id: 'place-sel', type: 'circle', source: 'places', filter: ['==', ['get', 'slug'], ''], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 3, 10, 9, 20], 'circle-color': 'rgba(255,196,0,.18)', 'circle-stroke-width': 2.5, 'circle-stroke-color': ACCENT } })
    m.addLayer({ id: 'place-labels', type: 'symbol', source: 'places', minzoom: 4.6, layout: { 'text-field': ['get', 'name'], 'text-size': 12.5, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': CHALK, 'text-halo-color': TARMAC, 'text-halo-width': 1.4 } })
    m.addLayer({ id: 'alerts-halo', type: 'circle', source: 'alerts', paint: { 'circle-radius': 14, 'circle-color': ['get', 'color'], 'circle-opacity': 0.22 } })
    m.addLayer({ id: 'alerts', type: 'circle', source: 'alerts', paint: { 'circle-radius': 7, 'circle-color': ['get', 'color'], 'circle-stroke-width': ['case', ['==', ['get', 'official'], 1], 3, 2], 'circle-stroke-color': ['case', ['==', ['get', 'official'], 1], '#9fd3ff', '#ffffff'] } })

    const pick = (layer: string, fn: (f: maplibregl.MapGeoJSONFeature) => void) => {
      m.on('click', layer, (e) => { const f = e.features?.[0]; if (f) fn(f) })
      m.on('mouseenter', layer, () => { m.getCanvas().style.cursor = 'pointer' }); m.on('mouseleave', layer, () => { m.getCanvas().style.cursor = '' })
    }
    // alerts sit on top, so a tap on an alert wins over the place under it
    let lastAlertTap = 0
    pick('alerts', (f) => { const a = dataRef.current?.alerts.find((x) => x.id === f.properties.id); if (a) { lastAlertTap = Date.now(); setPanel(false); setPlace(null); setFocus(null); setAlert(a); try { navigator.vibrate?.([8, 30, 8]) } catch { /* ignore */ } } })
    pick('places', (f) => {
      if (Date.now() - lastAlertTap < 300) return
      const p = dataRef.current?.places.find((x) => x.slug === f.properties.slug); if (!p) return
      // a second tap on the chosen place opens its page with photos
      if (placeRef.current?.slug === p.slug) { nav(`/app/place/${p.slug}`, { viewTransition: true }); return }
      selectPlace(p)
    })
    // on a computer, hovering a place shows its photo before you click
    if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
      m.on('mousemove', 'places', (e) => { const f = e.features?.[0]; const p = f && dataRef.current?.places.find((x) => x.slug === f.properties.slug); setHover(p ? { x: e.point.x, y: e.point.y, p } : null) })
      m.on('mouseleave', 'places', () => setHover(null))
      m.on('movestart', () => setHover(null))
    }
    // a tap on open map closes the place or alert card
    m.on('click', (e) => {
      const hit = m.queryRenderedFeatures(e.point, { layers: ['places', 'alerts', 'trip-rings'].filter((id) => m.getLayer(id)) })
      if (!hit.length) { setPlace(null); setAlert(null) }
    })
  }, [ready, geo]) // eslint-disable-line react-hooks/exhaustive-deps

  // motion on the map: comets run along the routes, the heat breathes and alert pins pulse
  useEffect(() => {
    const m = map.current; if (!m || !ready || !geo || still || reducedMotion()) return
    let raf = 0, frame = 0
    const t0 = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden || (frame++ & 1)) return // about 30 updates a second is plenty
      const s = (now - t0) / 1000
      try {
        cometIds.forEach((id, g) => {
          if (m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none') m.setPaintProperty(id, 'line-gradient', cometGradient((((s + g * 1.1) / 3.2) % 1) * 1.3 - 0.05, ACCENT) as never)
        })
        if (m.getLayer('heat') && frame % 4 === 0) { const k = 1 + 0.16 * Math.sin(s * 1.6); m.setPaintProperty('heat', 'heatmap-intensity', ['interpolate', ['linear'], ['zoom'], 3, 1.5 * k, 9, 3 * k]) }
        if (m.getLayer('alerts-halo')) { const ph = (s / 1.8) % 1; m.setPaintProperty('alerts-halo', 'circle-radius', 9 + ph * 16); m.setPaintProperty('alerts-halo', 'circle-opacity', 0.42 * (1 - ph)) }
      } catch { /* the map is being torn down */ }
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [ready, geo, still])

  // layer toggles
  useEffect(() => {
    const m = map.current; if (!m || !ready || !m.getLayer('heat')) return
    const vis = (id: string, v: boolean) => { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none') }
    vis('flows-base', on.travel); cometIds.forEach((id) => vis(id, on.travel)); vis('flow-ends', on.travel); vis('heat', on.photos); vis('trip-rings', on.trips)
    const kinds = (['scam', 'road', 'weather'] as const).filter((k) => on[k])
    for (const id of ['alerts', 'alerts-halo']) m.setFilter(id, ['in', ['get', 'kind'], ['literal', kinds]])
  }, [on, ready, geo])

  // highlight the chosen place
  useEffect(() => {
    const m = map.current; if (!m || !ready || !m.getLayer('place-sel')) return
    m.setFilter('place-sel', ['==', ['get', 'slug'], place?.slug ?? ''])
  }, [place, ready, geo])

  const sheetOffset = (): [number, number] => [0, -Math.round(Math.min(window.innerHeight * 0.22, 190))]
  function selectPlace(p: MapPlace) {
    setPanel(false); setAlert(null); setFocus(null); setPlace(p)
    const m = map.current
    if (m) m.easeTo({ center: [p.lng, p.lat], zoom: Math.max(m.getZoom(), 6.2), offset: sheetOffset(), duration: reducedMotion() ? 0 : 900 })
    try { navigator.vibrate?.(8) } catch { /* ignore */ }
  }

  const handled = useRef<string | null>(null)
  // deep links: ?place= opens that place, ?city= flies to the city and shows what is around it
  useEffect(() => {
    const m = map.current; if (!m || !ready || !introDone || !data) return
    const slug = sp.get('place'); const city = sp.get('city')
    // run once per link, so a vote or a data refresh never moves the camera again
    const key = sp.toString()
    if (handled.current === key) return
    if (city && !slug && !cities.length) return // wait for the city list
    handled.current = key
    cityMarker.current?.remove(); cityMarker.current = null
    const dur = reducedMotion() ? 0 : 2200
    if (slug) {
      const p = data.places.find((x) => x.slug === slug)
      if (p) { setPlace(p); setAlert(null); setFocus(null); m.flyTo({ center: [p.lng, p.lat], zoom: 8, offset: sheetOffset(), duration: dur, curve: 1.5 }) }
    } else if (city && cities.length) {
      const c = findCity(cities, city)
      if (c) {
        setPlace(null); setAlert(null); setFocus(c)
        m.flyTo({ center: [c.lng, c.lat], zoom: 7.2, offset: sheetOffset(), duration: dur, curve: 1.5 })
        const el = document.createElement('div'); el.className = 'sn-pulse'; el.setAttribute('aria-hidden', 'true')
        cityMarker.current = new maplibregl.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(m)
      }
    }
  }, [ready, introDone, data, cities, sp])

  const nearby = useMemo(() => {
    const c = focus ?? place; if (!c || !data) return []
    return data.places.filter((p) => !place || p.slug !== place.slug).map((p) => ({ p, d: kmBetween(c, p) })).filter((x) => x.d <= (focus ? 450 : 300)).sort((a, b) => a.d - b.d).slice(0, 8)
  }, [focus, place, data])
  const focusAlerts = useMemo(() => (focus && data ? data.alerts.filter((a) => a.lat != null && a.lng != null && kmBetween(focus, { lat: a.lat, lng: a.lng }) <= 150) : []), [focus, data])

  function showIndia() {
    setFocus(null); setPlace(null); setAlert(null)
    cityMarker.current?.remove(); cityMarker.current = null
    if (sp.get('city') || sp.get('place')) { const n = new URLSearchParams(sp); n.delete('city'); n.delete('place'); setSp(n, { replace: true }) }
    const m = map.current; if (!m) return
    const cam = m.cameraForBounds(INDIA_BOUNDS, { padding: { top: 90, bottom: 150, left: 16, right: 16 } })
    if (cam) m.flyTo({ ...cam, pitch: 0, bearing: 0, duration: reducedMotion() ? 0 : 1600 })
  }

  function locate() {
    if (!navigator.geolocation) { toast(t('map_locate_fail')); return }
    navigator.geolocation.getCurrentPosition((p) => {
      const m = map.current; if (!m) return
      const ll: [number, number] = [p.coords.longitude, p.coords.latitude]
      meMarker.current?.remove()
      const el = document.createElement('div'); el.className = 'sn-me'; el.setAttribute('aria-label', t('map_you'))
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(m)
      m.flyTo({ center: ll, zoom: 9, duration: reducedMotion() ? 0 : 1600 })
    }, () => toast(t('map_locate_fail')), { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 })
  }

  const counts = useMemo(() => ({ scam: data?.alerts.filter((a) => a.kind === 'scam').length ?? 0, road: data?.alerts.filter((a) => a.kind === 'road').length ?? 0, weather: data?.alerts.filter((a) => a.kind === 'weather').length ?? 0 }), [data])
  const nm = (p: { name: string; name_hi: string }) => (lang === 'hi' ? p.name_hi || p.name : p.name)
  const alertPlace = alert?.place_slug ? data?.places.find((p) => p.slug === alert.place_slug) : null
  const sheetOpen = !!(place || alert || focus)

  const cityParam = sp.get('city')
  const near = focus ?? (cityParam && cities.length ? findCity(cities, cityParam) : null)
  const jump = (c: string | null) => { const n = new URLSearchParams(sp); n.delete('place'); if (c) n.set('city', c); else n.delete('city'); if (c) setSp(n, { replace: true }); else showIndia() }

  if (noGL) return <MapList data={data} people={geo?.people ?? 0} onBack={goBack} note={t('map_nogl')} near={near} />
  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-night-950 lg:relative lg:h-dvh">
      {/* the map box is absolutely sized by a fixed or full-height parent, with a floor so it can never collapse */}
      <div className="absolute inset-0 min-h-[320px]"><div ref={box} className="h-full min-h-[320px] w-full" aria-label={t('map_title')} role="region" /></div>
      <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: 'radial-gradient(120% 80% at 50% 45%, transparent 55%, rgba(10,9,6,.65) 100%)' }} />
      <style>{`.sn-pulse{width:18px;height:18px;border-radius:50%;background:${ACCENT};border:3px solid ${TARMAC};box-shadow:0 0 0 0 rgba(255,196,0,.65);animation:snp 1.6s infinite}
.sn-me{width:16px;height:16px;border-radius:50%;background:#3e9bff;border:3px solid #fff;box-shadow:0 0 0 6px rgba(62,155,255,.25)}
@keyframes snp{to{box-shadow:0 0 0 26px rgba(255,196,0,0)}}
@media (prefers-reduced-motion: reduce){.sn-pulse{animation:none}}
.maplibregl-ctrl-attrib{font-size:10px;background:rgba(23,21,15,.6)!important;color:rgba(244,241,234,.6)}.maplibregl-ctrl-attrib a{color:rgba(244,241,234,.7)!important}.maplibregl-ctrl-attrib-button{filter:invert(1)}`}</style>

      {/* opening veil: the brand mark while the tiles arrive */}
      <AnimatePresence>{!ready && (
        <motion.div key="veil" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.8 }} className="absolute inset-0 z-[2] grid place-items-center bg-night-950">
          <div className="text-center">
            <Compass className="mx-auto size-10 text-marigold-500 motion-safe:animate-[spin_3s_linear_infinite]" />
            <div className="mt-3 font-display text-[22px] text-white">{t('map_drawing')}</div>
            {slow && <button type="button" onClick={() => setList(true)} className="mt-4 rounded-full bg-white/10 px-4 py-2 text-[13px] font-semibold text-white">{t('map_slow')}</button>}
          </div>
        </motion.div>)}
      </AnimatePresence>

      <div className="safe-t pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start gap-2 p-3">
        <button type="button" onClick={goBack} className="pointer-events-auto grid size-11 place-items-center rounded-full border border-white/12 bg-night-950/70 text-white backdrop-blur-xl active:scale-90" aria-label={t('back')}><ArrowLeft className="size-5" /></button>
        <motion.div initial={{ opacity: 0, y: still ? 0 : -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: still ? 0 : 0.4 }} className="pointer-events-auto min-w-0 flex-1 rounded-2xl border border-white/12 bg-night-950/70 px-4 py-2 text-white backdrop-blur-xl">
          <div className="flex items-center gap-2"><span className="relative grid size-2 place-items-center"><span className="absolute size-2 rounded-full bg-marigold-500 opacity-70 motion-safe:animate-ping" /><span className="size-2 rounded-full bg-marigold-500" /></span><span className="truncate font-display text-[20px] leading-tight">{focus ? t('map_near_city', { city: focus.name }) : t('map_title')}</span></div>
          {geo && geo.people > 0 && <div className="truncate text-[12px] text-white/65">{t('map_people_moving_a')} <Ticker value={geo.people} className="font-bold text-marigold-400" /> {t('map_people_moving_b')}</div>}
        </motion.div>
        <button type="button" onClick={() => setList(true)} className="pointer-events-auto grid size-11 place-items-center rounded-full border border-white/12 bg-night-950/70 text-white backdrop-blur-xl active:scale-90" aria-label={t('map_list')}><List className="size-5" /></button>
        <button type="button" onClick={() => setPanel((x) => !x)} className={`pointer-events-auto grid size-11 place-items-center rounded-full border backdrop-blur-xl active:scale-90 ${panel ? 'border-marigold-500 bg-marigold-500 text-ink-900' : 'border-white/12 bg-night-950/70 text-white'}`} aria-label={t('map_layers')} aria-expanded={panel}><Layers className="size-5" /></button>
      </div>

      {hover && hover.p.slug !== place?.slug && (
        <div className="pointer-events-none absolute z-20 w-44 overflow-hidden rounded-2xl border border-white/12 bg-night-950/85 text-white shadow-2xl backdrop-blur-xl" style={{ left: hover.x, top: hover.y - 14, transform: 'translate(-50%, -100%)' }}>
          {hover.p.photo_url && <img src={img(hover.p.photo_url, 360)} alt="" className="h-24 w-full object-cover" />}
          <div className="px-3 py-2"><div className="truncate text-[13.5px] font-bold">{nm(hover.p)}</div><div className="text-[11px] text-white/55">{t('map_trips_n', { n: hover.p.trips })} · {t('map_posts_n', { n: hover.p.posts })}</div></div>
        </div>)}

      {/* quick jumps to the launch cities */}
      <AnimatePresence>{introDone && !place && !alert && !panel && (
        <motion.div key="chips" initial={{ opacity: 0, y: still ? 0 : -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.3 }}
          className="absolute inset-x-0 top-[calc(env(safe-area-inset-top)+70px)] z-10 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
          {([null, 'Bengaluru', 'Hyderabad', 'Chennai', 'Mumbai'] as const).map((c) => {
            const active = c ? focus?.name === c || cityParam === c : !focus && !cityParam
            return (
              <button type="button" key={c ?? 'all'} onClick={() => jump(c)} aria-pressed={active}
                className={`h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold backdrop-blur-xl transition active:scale-95 ${active ? 'border-marigold-500 bg-marigold-500 text-ink-900' : 'border-white/12 bg-night-950/70 text-white'}`}>
                {c ? t('map_city_' + c.toLowerCase()) : t('map_all_india_short')}
              </button>)
          })}
        </motion.div>)}
      </AnimatePresence>

      <AnimatePresence>{panel && <LayerPanel on={on} setOn={(k) => setOn((x) => ({ ...x, [k]: !x[k] }))} counts={counts} onClose={() => setPanel(false)} />}</AnimatePresence>

      {/* legend and actions */}
      <AnimatePresence>{!sheetOpen && ready && (
        <motion.div key="foot" initial={{ opacity: 0, y: still ? 0 : 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: still ? 0 : 20 }} transition={{ delay: still ? 0 : introDone ? 0 : 1.2 }}
          className="pointer-events-none absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-10 flex items-end justify-between gap-2">
          <MiniLegend onOpen={() => setPanel(true)} />
          <div className="pointer-events-auto flex flex-col items-end gap-2">
            <button type="button" onClick={locate} className="grid size-11 place-items-center rounded-full border border-white/12 bg-night-950/70 text-white backdrop-blur-xl active:scale-90" aria-label={t('map_locate')}><LocateFixed className="size-5" /></button>
            <button type="button" onClick={() => (me ? setReport(true) : nav('/app/login'))} className="plunk flex h-12 items-center gap-2 rounded-2xl bg-marigold-500 px-4 font-bold text-ink-900" aria-label={t('map_report')}><Plus className="size-5" /><span className="text-[14px]">{t('map_report_short')}</span></button>
          </div>
        </motion.div>)}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {place && <MapSheet key={'p' + place.slug} onClose={() => setPlace(null)} label={nm(place)}>
          <Link to={`/app/place/${place.slug}`} viewTransition className="group relative -mx-1 block overflow-hidden rounded-[22px] bg-night-800">
            <div className="aspect-[16/10] w-full">{place.photo_url && <img src={img(place.photo_url, 800)} alt={nm(place)} className="size-full object-cover transition duration-700 group-hover:scale-105" />}</div>
            <div className="absolute inset-0 bg-gradient-to-t from-night-950/95 via-night-950/20 to-transparent" />
            <div className="absolute inset-x-4 bottom-3">
              <div className="eyebrow text-marigold-400">{place.state}</div>
              <div className="font-display text-[32px] leading-none">{nm(place)}</div>
            </div>
          </Link>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {([['map_stat_trips', place.trips], ['map_stat_posts', place.posts], ['map_stat_tips', place.tips]] as const).map(([k, n]) => (
              <div key={k} className="rounded-2xl bg-white/[.06] px-2 py-2.5"><div className="font-display text-[22px] leading-none text-marigold-400">{n}</div><div className="mt-1 text-[11.5px] text-white/60">{t(k)}</div></div>))}
          </div>
          <Link to={`/app/place/${place.slug}`} viewTransition className="plunk mt-3 flex h-12 items-center justify-center gap-2 rounded-xl bg-marigold-500 font-bold text-ink-900">{t('map_explore_place')}<ArrowRight className="size-4" /></Link>
          {data && data.alerts.some((a) => a.place_slug === place.slug) && <div className="mt-4">
            <div className="eyebrow mb-2 text-white/50">{t('map_alerts_here')}</div>
            <div className="space-y-1.5">{data.alerts.filter((a) => a.place_slug === place.slug).slice(0, 3).map((a) => (
              <button type="button" key={a.id} onClick={() => { setPlace(null); setAlert(a) }} className="flex w-full items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2.5 text-left text-[13px]"><span className="size-2 shrink-0 rounded-full" style={{ background: ALERT_COLOR[a.kind] }} /><span className="min-w-0 flex-1 truncate">{a.title}</span><ArrowRight className="size-3.5 text-white/40" /></button>))}</div>
          </div>}
          {nearby.length > 0 && <Strip title={t('map_nearby')} items={nearby} onPick={selectPlace} nm={nm} t={t} />}
          <p className="mt-3 text-center text-[11px] text-white/40">{t('map_drag_more')}</p>
        </MapSheet>}

        {alert && <MapSheet key={'a' + alert.id} onClose={() => setAlert(null)} label={alert.title} accent={ALERT_COLOR[alert.kind]}>
          <AlertBody a={alert} onVoted={(c) => { setData((d) => d && { ...d, alerts: d.alerts.map((x) => (x.id === alert.id ? { ...x, ...c } : x)) }); setAlert((x) => x && { ...x, ...c }) }} />
          {alertPlace && <button type="button" onClick={() => selectPlace(alertPlace)} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-white/[.06] p-2 text-left">
            <span className="size-12 shrink-0 overflow-hidden rounded-xl bg-night-800">{alertPlace.photo_url && <img src={img(alertPlace.photo_url, 200)} alt="" className="size-full object-cover" />}</span>
            <span className="min-w-0 flex-1"><span className="block text-[11px] text-white/50">{t('map_alert_at')}</span><span className="block truncate font-semibold">{nm(alertPlace)}</span></span>
            <ArrowRight className="mr-2 size-4 text-white/40" />
          </button>}
        </MapSheet>}

        {focus && !place && !alert && <MapSheet key={'c' + focus.name} onClose={showIndia} label={t('map_near_city', { city: focus.name })}>
          <div className="eyebrow text-marigold-400">{focus.state}</div>
          <div className="pr-10 font-display text-[30px] leading-none">{t('map_near_city', { city: focus.name })}</div>
          <p className="mt-2 text-[13.5px] text-white/65">{nearby.length ? t('map_near_n', { n: nearby.length }) : t('map_near_none')}</p>
          {focusAlerts.length > 0 && <div className="mt-3 space-y-1.5">{focusAlerts.slice(0, 3).map((a) => (
            <button type="button" key={a.id} onClick={() => setAlert(a)} className="flex w-full items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2.5 text-left text-[13px]"><span className="size-2 shrink-0 rounded-full" style={{ background: ALERT_COLOR[a.kind] }} /><span className="min-w-0 flex-1 truncate">{a.title}</span><ArrowRight className="size-3.5 text-white/40" /></button>))}</div>}
          {nearby.length > 0 && <Strip title={t('map_nearby')} items={nearby} onPick={selectPlace} nm={nm} t={t} />}
          <button type="button" onClick={showIndia} className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white/10 text-[14px] font-semibold">{t('map_all_india')}</button>
        </MapSheet>}
      </AnimatePresence>

      <AnimatePresence>{list && (
        <motion.div key="list" initial={{ opacity: 0, y: still ? 0 : 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: still ? 0 : 30 }} transition={{ duration: still ? 0 : 0.3 }} className="absolute inset-0 z-50 overflow-y-auto bg-night-950">
          <MapList data={data} people={geo?.people ?? 0} onBack={() => setList(false)} onMap={() => setList(false)} near={near} />
        </motion.div>)}
      </AnimatePresence>

      {report && <ReportAlert onClose={() => setReport(false)} places={data?.places ?? []} defaultPlace={place?.slug} />}
    </div>
  )
}

/** A row of nearby places with real photos. Tapping one moves the map and opens its card. */
function Strip({ title, items, onPick, nm, t }: { title: string; items: { p: MapPlace; d: number }[]; onPick: (p: MapPlace) => void; nm: (p: MapPlace) => string; t: (k: string, v?: Record<string, string | number>) => string }) {
  return (
    <div className="mt-4">
      <div className="eyebrow mb-2 text-white/50">{title}</div>
      <div className="-mx-4 flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {items.map(({ p, d }) => (
          <button type="button" key={p.slug} onClick={() => onPick(p)} className="relative h-36 w-32 shrink-0 snap-start overflow-hidden rounded-2xl bg-night-800 text-left active:scale-[.97]">
            {p.photo_url && <img src={img(p.photo_url, 320)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />}
            <span className="absolute inset-0 bg-gradient-to-t from-night-950/95 via-night-950/10 to-transparent" />
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-night-950/70 px-2 py-0.5 text-[10.5px] font-semibold backdrop-blur"><MapPin className="size-3" />{t('map_km', { n: d })}</span>
            <span className="absolute inset-x-2 bottom-2 line-clamp-2 text-[13px] font-bold leading-tight">{nm(p)}</span>
          </button>))}
      </div>
    </div>
  )
}
