import { motion, useReducedMotion } from 'motion/react'
import { Camera, CloudRain, Construction, Route, ShieldAlert, Ticket, type LucideIcon } from 'lucide-react'
import { useT } from '../../lib/i18n'
import { ALERT_COLOR } from '../../lib/mapdata'
import { HEAT_CSS } from './geo'

export type LayerKey = 'travel' | 'photos' | 'trips' | 'scam' | 'road' | 'weather'
export const ALL_LAYERS: LayerKey[] = ['photos', 'travel', 'trips', 'scam', 'road', 'weather']
export const LAYER_ICON: Record<LayerKey, LucideIcon> = { travel: Route, photos: Camera, trips: Ticket, scam: ShieldAlert, road: Construction, weather: CloudRain }
const isAlert = (k: LayerKey): k is 'scam' | 'road' | 'weather' => k === 'scam' || k === 'road' || k === 'weather'

/** The layer switches, each with its own small legend, so a traveller learns what each colour means. */
export function LayerPanel({ on, setOn, counts, onClose }: { on: Record<LayerKey, boolean>; setOn: (k: LayerKey) => void; counts: Record<'scam' | 'road' | 'weather', number>; onClose: () => void }) {
  const { t } = useT(); const still = useReducedMotion()
  const sub: Record<LayerKey, string> = { photos: t('map_sub_photos'), travel: t('map_sub_travel'), trips: t('map_sub_trips'), scam: t('map_sub_scam'), road: t('map_sub_road'), weather: t('map_sub_weather') }
  const name: Record<LayerKey, string> = { travel: t('map_l_travel'), photos: t('map_l_photos'), trips: t('map_l_trips'), scam: t('map_l_scam'), road: t('map_l_road'), weather: t('map_l_weather') }
  return (
    <>
      <button type="button" aria-label={t('map_close')} onClick={onClose} className="absolute inset-0 z-20 cursor-default bg-black/20" />
      <motion.div role="dialog" aria-label={t('map_layers')}
        initial={{ opacity: 0, y: still ? 0 : -10, scale: still ? 1 : 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: still ? 0 : -10, scale: still ? 1 : 0.96 }}
        transition={{ duration: still ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }} style={{ transformOrigin: 'top right' }}
        className="absolute right-3 top-[calc(env(safe-area-inset-top)+68px)] z-30 w-[min(300px,calc(100vw-24px))] overflow-hidden rounded-[26px] border border-white/12 bg-night-950/80 p-2 text-white shadow-2xl backdrop-blur-2xl backdrop-saturate-150">
        <div className="flex items-baseline justify-between px-2.5 pb-1 pt-1.5">
          <span className="eyebrow text-white/55">{t('map_layers')}</span>
          <button type="button" className="text-[12px] font-semibold text-marigold-400" onClick={() => ALL_LAYERS.forEach((k) => { if (!on[k]) setOn(k) })}>{t('map_all_on')}</button>
        </div>
        {ALL_LAYERS.map((k, i) => {
          const I = LAYER_ICON[k]; const c = isAlert(k) ? ALERT_COLOR[k] : undefined
          return (
            <motion.button key={k} type="button" onClick={() => setOn(k)} aria-pressed={on[k]}
              initial={{ opacity: 0, x: still ? 0 : 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: still ? 0 : 0.03 * i }}
              className={`flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition active:scale-[.98] ${on[k] ? '' : 'opacity-55'}`}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: c ? c + '2e' : 'rgba(255,196,0,.14)', color: c ?? 'var(--accent-400)' }}><I className="size-[18px]" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[14px] font-semibold">{name[k]}{c && <span className="rounded-full bg-white/10 px-1.5 text-[11px] tabular-nums text-white/70">{counts[k as 'scam']}</span>}</span>
                <span className="mt-1 flex items-center gap-2 text-[11.5px] leading-tight text-white/55"><Swatch k={k} />{sub[k]}</span>
              </span>
              <span className={`h-[22px] w-10 shrink-0 rounded-full p-[3px] transition-colors ${on[k] ? 'bg-marigold-500' : 'bg-white/15'}`}><span className={`block size-4 rounded-full shadow transition-transform ${on[k] ? 'translate-x-[18px] bg-night-950' : 'bg-white'}`} /></span>
            </motion.button>
          )
        })}
        <div className="mx-2.5 mt-1 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/[.08] pt-2 text-[11.5px] text-white/65">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-2 border-white bg-white/20" />{t('map_ring_traveller')}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded-full border-[3px] border-[#9fd3ff] bg-white/20" />{t('map_ring_official')}</span>
        </div>
        <p className="px-2.5 pb-1.5 pt-1.5 text-[11px] leading-snug text-white/45">{t('map_layers_note')}</p>
      </motion.div>
    </>
  )
}

function Swatch({ k }: { k: LayerKey }) {
  if (k === 'photos') return <span className="h-2 w-7 shrink-0 rounded-full" style={{ background: HEAT_CSS }} />
  if (k === 'travel') return <span className="relative h-2 w-7 shrink-0 overflow-hidden"><span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-marigold-500/50" /><span className="absolute right-0 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-white" /></span>
  if (k === 'trips') return <span className="grid size-3 shrink-0 place-items-center rounded-full border border-marigold-500"><span className="size-1 rounded-full bg-sand-100" /></span>
  return <span className="size-2.5 shrink-0 rounded-full ring-2 ring-white/90" style={{ background: ALERT_COLOR[k] }} />
}

/** The always-visible legend chip at the bottom left. */
export function MiniLegend({ onOpen }: { onOpen: () => void }) {
  const { t } = useT()
  return (
    <button type="button" onClick={onOpen} className="pointer-events-auto rounded-2xl border border-white/12 bg-night-950/70 px-3 py-2 text-left text-[11px] font-semibold text-white shadow-xl backdrop-blur-xl transition active:scale-[.97]" aria-label={t('map_legend')}>
      <div className="flex items-center gap-3">
        {(['scam', 'road', 'weather'] as const).map((k) => <span key={k} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full ring-2 ring-white/90" style={{ background: ALERT_COLOR[k] }} />{t('map_k_' + k)}</span>)}
      </div>
      <div className="mt-1.5 flex items-center gap-2 text-white/65">
        <span className="text-[10px]">{t('map_heat_low')}</span><span className="h-2 w-14 rounded-full" style={{ background: HEAT_CSS }} /><span className="text-[10px]">{t('map_heat_high')}</span>
      </div>
    </button>
  )
}
