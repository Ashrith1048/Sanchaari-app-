import { sb } from './supabase'

/** compress an image in the browser to keep uploads small on mobile data */
async function shrink(file: File, max = 1600): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale)
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
    return await new Promise((res) => c.toBlob((b) => res(b ?? file), 'image/jpeg', 0.84))
  } catch { return file }
}

export async function uploadMedia(uid: string, file: File, folder = 'posts'): Promise<string> {
  const isImg = file.type.startsWith('image/')
  const body = isImg ? await shrink(file) : file
  const ext = isImg ? 'jpg' : (file.name.split('.').pop() || 'mp4').toLowerCase()
  const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await sb.storage.from('sn-media').upload(path, body, { contentType: isImg ? 'image/jpeg' : file.type, upsert: false })
  if (error) throw error
  return sb.storage.from('sn-media').getPublicUrl(path).data.publicUrl
}

export function videoDuration(file: File): Promise<number> {
  return new Promise((res) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); res(v.duration) }
    v.onerror = () => res(0)
    v.src = URL.createObjectURL(file)
  })
}
