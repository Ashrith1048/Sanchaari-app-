import { sb } from './supabase'
// Public half of the web push key pair. The private half lives only in the push server function.
export const VAPID_PUBLIC = 'BBN-Uf9gDGAW7AsXc-Qn6v6RLFmaagmB9lvmiiC6_473WyajJ2ozhhVO-w6cQVbdv_F3rtlu90tl2ucU7GwlGwA'
const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map((c) => c.charCodeAt(0))) }

export type PushState = 'unsupported' | 'blocked' | 'off' | 'on'
export async function pushState(): Promise<PushState> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window) || !VAPID_PUBLIC) return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  return sub && Notification.permission === 'granted' ? 'on' : 'off'
}
export async function enablePush(uid: string): Promise<PushState> {
  if ((await pushState()) === 'unsupported') return 'unsupported'
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') return perm === 'denied' ? 'blocked' : 'off'
  const reg = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) }))
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
  await sb.from('sn_push_subs').upsert({ endpoint: j.endpoint, user_id: uid, p256dh: j.keys.p256dh, auth: j.keys.auth })
  return 'on'
}
export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub) { await sb.from('sn_push_subs').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe() }
}
