import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { Play, Layers } from 'lucide-react'
import { img } from '../../lib/format'
import type { Post } from '../../lib/supabase'

/** One square in the profile photo grid. Shimmers until the photo arrives, then fades in with a soft zoom. */
export function PhotoTile({ post, i }: { post: Post; i: number }) {
  const [ok, setOk] = useState(false); const reduce = useReducedMotion()
  const m = post.media[0]
  return (
    <motion.div initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.03, duration: 0.35 }}>
      <Link to={`/app/p/${post.id}`} className="group relative block aspect-square overflow-hidden bg-sand-100 dark:bg-night-800">
        {!ok && <span className="absolute inset-0 animate-pulse bg-gradient-to-br from-sand-100 to-sand-200 dark:from-night-800 dark:to-night-900" />}
        {m?.type === 'video'
          ? <video src={m.url + '#t=0.1'} className={`size-full object-cover transition duration-500 ${ok ? 'opacity-100' : 'opacity-0'}`} muted playsInline preload="metadata" onLoadedData={() => setOk(true)} />
          : <img src={img(m?.url, 400)} alt="" loading="lazy" decoding="async" onLoad={() => setOk(true)} onError={() => setOk(true)}
              className={`size-full object-cover transition duration-500 group-hover:scale-105 ${ok ? 'scale-100 opacity-100' : 'scale-110 opacity-0'}`} />}
        {m?.type === 'video' && <Play className="absolute right-1.5 top-1.5 size-4 fill-white text-white drop-shadow" />}
        {m?.type !== 'video' && post.media.length > 1 && <Layers className="absolute right-1.5 top-1.5 size-4 text-white drop-shadow" />}
      </Link>
    </motion.div>
  )
}

export function GridSkeleton({ n = 9 }: { n?: number }) {
  return <div className="grid grid-cols-3 gap-0.5">{Array.from({ length: n }, (_, k) => <span key={k} className="aspect-square animate-pulse bg-sand-100 dark:bg-night-800" style={{ animationDelay: `${k * 60}ms` }} />)}</div>
}
