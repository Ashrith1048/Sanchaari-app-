import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, X, MapPin } from 'lucide-react'
import { sb, PROFILE_COLS, type Profile } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useT } from '../lib/i18n'
import { ago, img, photoCredit } from '../lib/format'
import { Avatar } from './ui'

type Story = { id: string; user_id: string; media_url: string; media_type: string; place_slug: string | null; credit: string | null; created_at: string; author: Profile; place: { name: string; name_hi: string } | null }
type Group = { user: Profile; items: Story[] }

export function StoryBar() {
  const { t, lang } = useT(); const { me } = useAuth()
  const [groups, setGroups] = useState<Group[]>([])
  const [open, setOpen] = useState<number | null>(null)
  useEffect(() => {
    sb.from('sn_stories').select(`*, author:sn_profiles!sn_stories_user_id_fkey(${PROFILE_COLS}), place:sn_places(name,name_hi)`).gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(60)
      .then(({ data }) => {
        const m = new Map<string, Group>()
        for (const s of (data ?? []) as Story[]) { if (!m.has(s.user_id)) m.set(s.user_id, { user: s.author, items: [] }); m.get(s.user_id)!.items.unshift(s) }
        const arr = [...m.values()]
        arr.sort((a, b) => (a.user.id === me?.profile.id ? -1 : b.user.id === me?.profile.id ? 1 : 0))
        setGroups(arr)
      })
  }, [me?.profile.id])
  const mineHas = groups.some((g) => g.user.id === me?.profile.id)
  return (
    <>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-4 py-3">
        {me && !mineHas && (
          <Link to="/app/create?mode=story" className="flex w-16 shrink-0 flex-col items-center gap-1">
            <span className="relative"><Avatar url={me.profile.avatar_url} name={me.profile.name || me.profile.handle} size={60} /><span className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-sand-50 bg-teal-800 text-white dark:border-night-950"><Plus className="size-3" /></span></span>
            <span className="w-full truncate text-center text-xs">{t('your_story')}</span>
          </Link>
        )}
        {groups.map((g, i) => (
          <button key={g.user.id} onClick={() => setOpen(i)} className="flex w-16 shrink-0 flex-col items-center gap-1">
            <Avatar url={g.user.avatar_url} name={g.user.name} size={60} ring />
            <span className="w-full truncate text-center text-xs">{g.user.id === me?.profile.id ? t('your_story') : g.user.handle}</span>
          </button>
        ))}
      </div>
      {open !== null && groups[open] && <StoryViewer groups={groups} start={open} onClose={() => setOpen(null)} lang={lang} />}
    </>
  )
}

function StoryViewer({ groups, start, onClose, lang }: { groups: Group[]; start: number; onClose: () => void; lang: 'en' | 'hi' }) {
  const [gi, setGi] = useState(start); const [ii, setIi] = useState(0); const [paused, setPaused] = useState(false)
  const g = groups[gi]; const s = g?.items[ii]
  const next = () => { if (ii < g.items.length - 1) setIi(ii + 1); else if (gi < groups.length - 1) { setGi(gi + 1); setIi(0) } else onClose() }
  const prev = () => { if (ii > 0) setIi(ii - 1); else if (gi > 0) { setGi(gi - 1); setIi(0) } }
  useEffect(() => { if (paused || !s || s.media_type === 'video') return; const tm = setTimeout(next, 5000); return () => clearTimeout(tm) }, [gi, ii, paused]) // eslint-disable-line
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  if (!s) return null
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black">
      <div className="relative h-full w-full max-w-md" onPointerDown={() => setPaused(true)} onPointerUp={() => setPaused(false)}>
        {s.media_type === 'video' ? <video src={s.media_url} autoPlay playsInline className="size-full object-contain" onEnded={next} /> : <img src={img(s.media_url, 1080)} alt="" className="size-full object-cover" />}
        <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent p-3 pt-4">
          <div className="flex gap-1">{g.items.map((_, k) => <span key={k} className="h-0.5 flex-1 overflow-hidden rounded bg-white/35"><span className={`block h-full bg-white ${k < ii ? 'w-full' : k === ii ? 'w-full origin-left' : 'w-0'}`} style={k === ii && !paused ? { animation: 'grow 5s linear' } : undefined} /></span>)}</div>
          <div className="mt-3 flex items-center gap-2 text-white">
            <Avatar url={g.user.avatar_url} name={g.user.name} size={32} />
            <Link to={`/app/u/${g.user.handle}`} onClick={onClose} className="text-sm font-semibold">{g.user.handle}</Link>
            <span className="text-xs text-white/70">{ago(s.created_at, lang)}</span>
            <button onClick={onClose} className="ml-auto grid size-9 place-items-center" aria-label="Close"><X className="size-6" /></button>
          </div>
        </div>
        {s.place_slug && <Link to={`/app/place/${s.place_slug}`} onClick={onClose} className="absolute bottom-16 left-4 flex items-center gap-1 rounded-full bg-white/90 px-3 py-1.5 text-sm font-semibold text-ink-900"><MapPin className="size-4" />{(lang === 'hi' && s.place?.name_hi) || s.place?.name || s.place_slug}</Link>}
        {s.credit && <span className="absolute bottom-6 left-4 text-[11px] text-white/80">{photoCredit(s.credit, lang === 'hi')}</span>}
        <button className="absolute inset-y-16 left-0 w-1/3" onClick={prev} aria-label="Previous" />
        <button className="absolute inset-y-16 right-0 w-1/3" onClick={next} aria-label="Next" />
      </div>
      <style>{`@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
    </div>
  )
}
