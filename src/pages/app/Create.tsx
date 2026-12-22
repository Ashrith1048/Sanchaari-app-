import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ImagePlus, X, Film } from 'lucide-react'
import { sb, type Place, type Media } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { useT } from '../../lib/i18n'
import { uploadMedia, videoDuration } from '../../lib/upload'
import { Button, Field, Seg, TopBar, useToast } from '../../components/ui'
import { TripForm } from '../../components/TripForm'

type Pick = { file: File; url: string; type: 'image' | 'video' }

export default function Create() {
  const { t, lang } = useT(); const { me } = useAuth(); const nav = useNavigate(); const toast = useToast()
  const [sp] = useSearchParams()
  const [mode, setMode] = useState<'post' | 'story' | 'trip'>((sp.get('mode') as 'post') ?? 'post')
  const [picks, setPicks] = useState<Pick[]>([])
  const [caption, setCaption] = useState(''); const [place, setPlace] = useState('')
  const [places, setPlaces] = useState<Place[]>([]); const [busy, setBusy] = useState(false)
  useEffect(() => { sb.from('sn_places').select('*').order('sort').then(({ data }) => setPlaces((data ?? []) as Place[])) }, [])
  useEffect(() => () => picks.forEach((p) => URL.revokeObjectURL(p.url)), []) // eslint-disable-line

  if (!me) return <div className="p-8 text-center"><p className="muted">{t('guest_join')}</p><Link to="/app/login" className="mt-3 inline-block font-semibold text-teal-800 dark:text-marigold-400">{t('land_cta')}</Link></div>
  if (me.profile.account_type === 'host') { nav('/host/trips/new', { replace: true }); return null }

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

  return (
    <div className="mx-auto max-w-2xl pb-10">
      <TopBar title={t('create_title')} />
      <div className="p-5">
        <Seg value={mode} onChange={(m) => { setMode(m); setPicks([]) }} options={[{ v: 'post', l: t('new_post') }, { v: 'story', l: t('new_story') }, { v: 'trip', l: t('new_trip') }]} />
        {mode === 'trip' ? <div className="mt-5"><TripForm canPaid={false} onSaved={(id) => nav(`/app/trip/${id}`)} /></div> : (
          <div className="mt-5 space-y-5">
            <p className="muted text-sm">{mode === 'story' ? t('story_note') : t('post_media')}</p>
            <div className="grid grid-cols-3 gap-2">
              {picks.map((p, i) => (
                <div key={p.url} className="relative aspect-square overflow-hidden rounded-xl bg-sand-100 dark:bg-night-800">
                  {p.type === 'video' ? <video src={p.url} className="size-full object-cover" muted playsInline /> : <img src={p.url} alt="" className="size-full object-cover" />}
                  {p.type === 'video' && <Film className="absolute left-2 top-2 size-5 text-white drop-shadow" />}
                  <button onClick={() => setPicks(picks.filter((_, k) => k !== i))} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-black/55 text-white" aria-label={t('remove')}><X className="size-4" /></button>
                </div>
              ))}
              {(mode === 'story' ? picks.length === 0 : picks.length < 10 && !picks.some((p) => p.type === 'video')) && (
                <label className="grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed hairline text-teal-800 dark:text-teal-500">
                  <input type="file" hidden accept="image/*,video/mp4,video/quicktime,video/webm" multiple={mode === 'post'} onChange={(e) => { choose(e.target.files); e.target.value = '' }} />
                  <span className="flex flex-col items-center gap-1 text-center text-xs font-semibold"><ImagePlus className="size-7" />{t('choose_files')}</span>
                </label>
              )}
            </div>
            {mode === 'post' && <Field label={t('caption')}><textarea className="field min-h-24" placeholder={t('caption_ph')} maxLength={2200} value={caption} onChange={(e) => setCaption(e.target.value)} /></Field>}
            <Field label={t('tag_place')}><select className="field" value={place} onChange={(e) => setPlace(e.target.value)}><option value="">{t('pick_place')}</option>{places.map((p) => <option key={p.slug} value={p.slug}>{lang === 'hi' ? p.name_hi || p.name : p.name}</option>)}</select></Field>
            <Button className="w-full" size="lg" disabled={!picks.length} busy={busy} onClick={publish}>{busy ? t('posting') : t('publish')}</Button>
          </div>
        )}
      </div>
    </div>
  )
}
