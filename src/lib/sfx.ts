/*
  Ashrith asked for sound only on the stamps (Dec 21): the passport stamp in the opening animation
  and the stamp at the end of passport onboarding. Every other sound is switched off below, so a
  stray call elsewhere stays silent. The stamp is our own synthesised sound, built to hit like a
  film title stamp: a deep boom, a hard crack, a wooden knock and a long hall tail.

  Sanchaari sound effects, made live with the Web Audio API (no audio files to download,
  nothing licensed). Every sound plays only after the person has tapped, as browsers require.
  The person can switch sound off; the choice is kept on this device.
*/
type Sfx = 'tap' | 'select' | 'deselect' | 'page' | 'cover' | 'stamp' | 'stampSmall' | 'ink' | 'chime' | 'tick' | 'whoosh' | 'pop' | 'hop'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let noiseBuf: AudioBuffer | null = null
let hall: ConvolverNode | null = null
const KEY = 'sn-sound'

export function soundOn() { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
export function setSoundOn(on: boolean) { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode */ } }

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!C) return null
    ctx = new C()
    master = ctx.createGain(); master.gain.value = 0.9
    // a gentle compressor keeps the stamp punchy without clipping on phone speakers
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.15
    master.connect(comp).connect(ctx.destination)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    // a large hall: 2.8 seconds of decaying stereo noise as the reverb's impulse
    const len = Math.floor(ctx.sampleRate * 2.8)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) }
    hall = ctx.createConvolver(); hall.buffer = ir
    const wet = ctx.createGain(); wet.gain.value = 0.42
    hall.connect(wet).connect(master)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/** Call from the first tap so later sounds start without delay. */
export function unlockAudio() { ac() }

function noise(c: AudioContext, t: number, dur: number, type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, attack = 0.004, send = 0) {
  const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true
  const flt = c.createBiquadFilter(); flt.type = type; flt.Q.value = q
  flt.frequency.setValueAtTime(f0, t); flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(flt).connect(g).connect(master!)
  if (send && hall) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg).connect(hall) }
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05)
}
function tone(c: AudioContext, t: number, dur: number, type: OscillatorType, f0: number, f1: number, peak: number, attack = 0.005, send = 0) {
  const o = c.createOscillator(); o.type = type
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(master!)
  if (send && hall) { const sg = c.createGain(); sg.gain.value = send; g.connect(sg).connect(hall) }
  o.start(t); o.stop(t + dur + 0.05)
}

const ALLOWED: Sfx[] = ['stamp']
export function play(name: Sfx, opts: { delay?: number; pitch?: number } = {}) {
  if (!soundOn() || !ALLOWED.includes(name)) return
  const c = ac(); if (!c || !master || !noiseBuf) return
  const t = c.currentTime + 0.005 + (opts.delay ?? 0)
  const p = opts.pitch ?? 1
  switch (name) {
    case 'tap': // a dry paper click
      noise(c, t, 0.035, 'bandpass', 3200 * p, 2400 * p, 1.2, 0.35, 0.001)
      tone(c, t, 0.05, 'sine', 1400 * p, 900 * p, 0.08, 0.001)
      break
    case 'select': // a bright two-note pluck
      tone(c, t, 0.12, 'triangle', 880 * p, 870 * p, 0.22, 0.003)
      tone(c, t + 0.06, 0.18, 'triangle', 1320 * p, 1300 * p, 0.18, 0.003)
      noise(c, t, 0.03, 'highpass', 4000, 3000, 0.7, 0.12, 0.001)
      break
    case 'deselect':
      tone(c, t, 0.12, 'triangle', 660 * p, 520 * p, 0.16, 0.003)
      break
    case 'page': // paper sliding and flipping
      noise(c, t, 0.32, 'bandpass', 900 * p, 3800 * p, 0.9, 0.32, 0.03)
      noise(c, t + 0.18, 0.12, 'highpass', 2500, 5000, 0.6, 0.18, 0.004)
      break
    case 'cover': // a heavy cover swinging open, then settling
      noise(c, t, 0.5, 'lowpass', 400, 1800, 0.8, 0.35, 0.06)
      tone(c, t + 0.38, 0.22, 'sine', 110, 60, 0.5, 0.004)
      noise(c, t + 0.38, 0.08, 'bandpass', 1400, 800, 1.5, 0.25, 0.002)
      break
    case 'stamp': // the cinematic stamp: boom, crack, knock, hall
      tone(c, t, 1.6, 'sine', 95, 30, 1.0, 0.002, 0.5)          // the deep boom you feel
      tone(c, t, 2.2, 'sine', 52, 38, 0.55, 0.01, 0.6)          // the long low hum under it
      tone(c, t, 0.18, 'square', 130, 45, 0.16, 0.001, 0.3)     // grit in the hit
      noise(c, t, 0.018, 'highpass', 7000, 5000, 0.7, 0.9, 0.0005, 0.4) // the crack
      noise(c, t, 0.14, 'bandpass', 2400, 900, 1.4, 0.75, 0.001, 0.5)   // rubber and wood
      tone(c, t + 0.004, 0.22, 'triangle', 210, 150, 0.22, 0.001, 0.6) // the wooden knock
      noise(c, t + 0.02, 2.4, 'lowpass', 220, 60, 0.6, 0.22, 0.03, 0.7) // rumble rolling away
      break
    case 'stampSmall':
      tone(c, t, 0.2, 'sine', 180, 60, 0.6, 0.002)
      noise(c, t, 0.06, 'bandpass', 2200, 900, 1.1, 0.55, 0.001)
      break
    case 'ink': // the stamp lifting off wet ink
      noise(c, t, 0.16, 'bandpass', 500, 1600, 3, 0.18, 0.02)
      tone(c, t, 0.12, 'sine', 300, 520, 0.06, 0.02)
      break
    case 'whoosh': // the stamp rising before it comes down
      noise(c, t, 0.45, 'bandpass', 300, 2400, 0.8, 0.28, 0.25)
      break
    case 'tick':
      tone(c, t, 0.03, 'square', 2200 * p, 2000 * p, 0.05, 0.001)
      break
    case 'pop':
      tone(c, t, 0.09, 'sine', 600 * p, 1400 * p, 0.25, 0.002)
      break
    case 'hop':
      tone(c, t, 0.16, 'sine', 380 * p, 900 * p, 0.22, 0.004)
      break
    case 'chime': { // a warm rising arpeggio: welcome aboard
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
      notes.forEach((f, i) => {
        tone(c, t + i * 0.085, 1.1, 'sine', f, f, 0.16, 0.005)
        tone(c, t + i * 0.085, 0.5, 'triangle', f * 2, f * 2, 0.04, 0.005)
      })
      break
    }
  }
}

/** Vibration on phones that allow it (Android). iPhone browsers ignore it. */
export function buzz(p: number | number[]) { try { navigator.vibrate?.(p) } catch { /* not supported */ } }
