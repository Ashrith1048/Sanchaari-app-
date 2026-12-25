import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { ImagePlus, X, Film, Plus, Image as ImageIcon, CircleDot, Map as MapIcon } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { PillTabs } from '../../components/social/PillTabs'
import { sb, type Place, type Media } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { uploadMedia, videoDuration } from '../../lib/upload'
import { Button, Field, TopBar, useToast } from '../../components/ui'
import { TripForm } from '../../components/TripForm'

type Pick = { file: File; url: string; type: 'image' | 'video' }

export default function Create() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [sp] = useSearchParams()
  const [mode, setMode] = useState<'post' | 'story' | 'trip'>(() => { const m = sp.get('mode'); return m === 'story' || m === 'trip' ? m : 'post' })
  const [picks, setPicks] = useState<Pick[]>([])
  const [caption, setCaption] = useState(''); const [place, setPlace] = useState('')
  const [places, setPlaces] = useState<Place[]>([]); const [busy, setBusy] = useState(false)
  const [sel, setSel] = useState(0); const reduce = useReducedMotion()
  useEffect(() => { sb.from('sn_places').select('*').order('sort').then(({ data }) => setPlaces((data ?? []) as Place[])) }, [])
  const live = useRef<Pick[]>([]); live.current = picks
  useEffect(() => () => live.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

  if (!me) return <div className="p-8 text-center"><p className="muted">{t('guest_join')}</p><Link to="/app/login" className="mt-3 inline-block font-semibold text-teal-800 dark:text-marigold-400">{t('land_cta')}</Link></div>
  if (me.profile.account_type === 'host') return <Navigate to="/host/trips/new" replace />

  const choose = async (files: FileList | null) => {
    if (!files) return
    const arr = Array.from(files)
    const vids = arr.filter((f) => f.type.startsWith('video/'))
    if (mode === 'story') {
      const f = arr[0]; if (!f) return
      if (f.type.startsWith('video/') && (await videoDuration(f)) > 30.5) { toast(t('video_too_long')); return }
      setPicks([{ file: f, url: URL.createObjectURL(f), type: f.type.startsWith('video/') ? 'video' : 'image' }]); return
    }
    if (vids.length) {
      if (vids.length > 1 || arr.length > 1 || picks.length) { toast(t('one_video')); return }
      if ((await videoDuration(vids[0])) > 30.5) { toast(t('video_too_long')); return }
      setPicks([{ file: vids[0], url: URL.createObjectURL(vids[0]), type: 'video' }]); return
    }
    if (picks.some((p) => p.type === 'video')) { toast(t('one_video')); return }
    const next = [...picks, ...arr.map((f) => ({ file: f, url: URL.createObjectURL(f), type: 'image' as const }))]
    if (next.length > 10) toast(t('max_ten'))
    setPicks(next.slice(0, 10))
  }
  const publish = async () => {
    if (!picks.length) return
    setBusy(true)
    try {
      const media: Media[] = []
      for (const p of picks) media.push({ url: await uploadMedia(me.profile.id, p.file, mode === 'story' ? 'stories' : 'posts'), type: p.type })
      if (mode === 'story') {
        const { error } = await sb.from('sn_stories').insert({ user_id: me.profile.id, media_url: media[0].url, media_type: media[0].type, place_slug: place || null })
        if (error) throw error
        toast(t('posted')); nav('/app')
      } else {
        const { data, error } = await sb.from('sn_posts').insert({ user_id: me.profile.id, caption: caption.trim(), place_slug: place || null, media }).select('id').single()
        if (error) throw error
        toast(t('posted')); nav(`/app/p/${data.id}`)
      }
    } catch { toast(t('something_wrong')) } finally { setBusy(false) }
  }

  const switchMode = (m: 'post' | 'story' | 'trip') => { if (m === mode) return; picks.forEach((p) => URL.revokeObjectURL(p.url)); setPicks([]); setSel(0); setMode(m) }
  const removeAt = (i: number) => { URL.revokeObjectURL(picks[i].url); setPicks(picks.filter((_, k) => k !== i)); setSel((s) => Math.max(0, Math.min(s, picks.length - 2))) }
  const canAdd = mode === 'story' ? picks.length === 0 : picks.length < 10 && !picks.some((p) => p.type === 'video')
  const cur = picks[Math.min(sel, picks.length - 1)]
  const picker = (big: boolean) => (
    <label className={big ? 'press grid cursor-pointer place-items-center rounded-3xl border-2 border-dashed border-ink-900/15 bg-white/60 text-center dark:border-white/15 dark:bg-white/[.03] ' + (mode === 'story' ? 'aspect-[9/16] max-h-[60vh] mx-auto w-full max-w-xs' : 'aspect-[4/5]') : 'press grid size-16 shrink-0 cursor-pointer place-items-center rounded-xl border-2 border-dashed hairline'}
      onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files) }}>
      <input type="file" hidden accept="image/*,video/mp4,video/quicktime,video/webm" multiple={mode === 'post'} onChange={(e) => { choose(e.target.files); e.target.value = '' }} />
      {big ? <span className="flex flex-col items-center gap-3 px-6"><span className="grid size-16 place-items-center rounded-full bg-marigold-500 text-ink-900"><ImagePlus className="size-7" /></span><span className="text-[15px] font-bold">{t('so_drop')}</span><span className="muted text-[12.5px]">{mode === 'story' ? t('so_create_story_hint') : t('so_create_post_hint')}</span></span>
        : <span className="flex flex-col items-center text-[10px] font-bold"><Plus className="size-5" />{t('so_add_more')}</span>}
    </label>
  )

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <TopBar title={t('create_title')} />
      <div className="p-5">
        <PillTabs id="create" value={mode} onChange={switchMode} options={[{ v: 'post', l: t('new_post'), icon: <ImageIcon className="size-4" /> }, { v: 'story', l: t('new_story'), icon: <CircleDot className="size-4" /> }, { v: 'trip', l: t('new_trip'), icon: <MapIcon className="size-4" /> }]} />
        <AnimatePresence mode="wait" initial={false}>
        <motion.div key={mode} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? undefined : { opacity: 0, y: -8 }} transition={{ duration: 0.22 }}>
        {mode === 'trip' ? <div className="mt-5"><TripForm canPaid={false} onSaved={(id) => nav(`/app/trip/${id}`)} /></div> : (
          <div className="mt-5 space-y-5">
            {!cur ? picker(true) : (
              <div className="space-y-3">
                <div className={`relative mx-auto overflow-hidden rounded-3xl bg-night-950 ${mode === 'story' ? 'aspect-[9/16] max-h-[64vh] w-full max-w-xs' : 'aspect-[4/5] w-full'}`}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.div key={cur.url} className="absolute inset-0" initial={reduce ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.25 }}>
                      {cur.type === 'video' ? <video src={cur.url} className="size-full object-cover" muted playsInline autoPlay loop /> : <img src={cur.url} alt="" className="size-full object-cover" />}
                    </motion.div>
                  </AnimatePresence>
                  <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">{t('so_preview')}{picks.length > 1 ? ` · ${sel + 1}/${picks.length}` : ''}</span>
                  {cur.type === 'video' && <Film className="absolute bottom-3 left-3 size-5 text-white drop-shadow" />}
                  <button onClick={() => removeAt(sel)} className="press absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur" aria-label={t('remove')}><X className="size-4" /></button>
                  {mode === 'post' && caption.trim() && <p className="absolute inset-x-0 bottom-0 line-clamp-2 bg-gradient-to-t from-black/75 to-transparent px-4 pb-3 pt-10 text-[13.5px] text-white">{caption}</p>}
                </div>
                {mode === 'post' && <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {picks.map((p, i) => (
                    <button key={p.url} onClick={() => setSel(i)} className={`press relative size-16 shrink-0 overflow-hidden rounded-xl ring-2 transition ${i === sel ? 'ring-marigold-500' : 'ring-transparent opacity-70'}`} aria-label={`${i + 1}`}>
                      {p.type === 'video' ? <video src={p.url} className="size-full object-cover" muted playsInline /> : <img src={p.url} alt="" className="size-full object-cover" />}
                      {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-black/60 text-center text-[9px] font-bold uppercase text-white">{t('so_cover')}</span>}
                    </button>))}
                  {canAdd && picker(false)}
                </div>}
              </div>
            )}
            {mode === 'post' && <Field label={t('caption')}><textarea className="field min-h-24" placeholder={t('caption_ph')} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} /><span className="muted mt-1 block text-right text-[11px]">{t('so_chars', { n: caption.length })}</span></Field>}
            <Field label={t('tag_place')}><select className="field" value={place} onChange={(e) => setPlace(e.target.value)}><option value="">{t('pick_place')}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{lang === 'hi' ? p.name_hi || p.name : p.name}</option>)}</select></Field>
            <Button className="w-full" size="lg" disabled={!picks.length} busy={busy} onClick={publish}>{busy ? t('posting') : t('publish')}</Button>
          </div>
        )}
        </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
