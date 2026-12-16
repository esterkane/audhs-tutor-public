/** Background sounds made in the browser. No recording, download or network request. */
export type AmbientSound = 'brown_noise' | 'birds'

export const AMBIENT_LABELS: Record<AmbientSound, string> = {
  brown_noise: 'brown noise',
  birds: 'bird sounds',
}

/** Unknown stored values keep the older meaning: any value other than off was brown noise. */
export function ambientSound(preference: string): AmbientSound | null {
  if (preference === 'off') return null
  return preference === 'birds' ? 'birds' : 'brown_noise'
}

const BIRD_SECONDS = 48
const BIRD_PEAK = 0.45

/** Small repeatable generator: the same seed always gives the same loop. */
function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Note = { at: number; length: number; from: number; to: number; wobble?: number }

/** A stereo loop of invented, distant bird calls with quiet gaps. Calls are soft-edged, stay between
 *  about 1.7 and 5 kHz, and wrap around the end, so the loop has no audible seam. */
export function birdLoop(sampleRate: number, seconds = BIRD_SECONDS, seed = 7): [Float32Array, Float32Array] {
  const length = Math.floor(sampleRate * seconds)
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  const random = seeded(seed)
  const between = (low: number, high: number) => low + (high - low) * random()

  const sing = (notes: Note[], start: number, level: number, pan: number) => {
    const leftLevel = level * Math.cos((pan * Math.PI) / 2)
    const rightLevel = level * Math.sin((pan * Math.PI) / 2)
    for (const note of notes) {
      const samples = Math.floor(note.length * sampleRate)
      const first = Math.floor((start + note.at) * sampleRate)
      let phase = 0
      for (let i = 0; i < samples; i++) {
        const t = i / samples
        const wobble = note.wobble ? 1 + 0.025 * Math.sin(2 * Math.PI * note.wobble * (i / sampleRate)) : 1
        phase += (2 * Math.PI * (note.from + (note.to - note.from) * t) * wobble) / sampleRate
        const value = Math.sin(phase) * Math.sin(Math.PI * t) ** 2
        // the call, then two faint reflections, as from trees at some distance
        for (const [delay, share] of [[0, 1], [0.11, 0.22], [0.23, 0.1]] as const) {
          const at = (first + i + Math.floor(delay * sampleRate)) % length
          left[at] += value * share * (delay ? rightLevel : leftLevel)
          right[at] += value * share * (delay ? leftLevel : rightLevel)
        }
      }
    }
  }

  const whistle = (): Note[] => {
    let at = 0
    return Array.from({ length: 3 + Math.floor(random() * 3) }, () => {
      const note = { at, length: between(0.16, 0.36), from: between(1750, 2900), to: between(1750, 2900), wobble: 18 }
      at += note.length + between(0.03, 0.12)
      return note
    })
  }
  const twoNote = (): Note[] => {
    const high = between(3700, 4200)
    return Array.from({ length: 3 + Math.floor(random() * 2) }, (_, i) => [
      { at: i * 0.42, length: 0.14, from: high, to: high * 0.98 },
      { at: i * 0.42 + 0.18, length: 0.17, from: high * 0.78, to: high * 0.76 },
    ]).flat()
  }
  const chirps = (): Note[] => {
    let at = 0
    return Array.from({ length: 2 + Math.floor(random() * 3) }, () => {
      const top = between(3600, 4800)
      const note = { at, length: between(0.06, 0.1), from: top, to: top * 0.72 }
      at += between(0.22, 0.5)
      return note
    })
  }

  const voices = [
    { call: whistle, level: 0.5, pan: 0.35 },
    { call: twoNote, level: 0.22, pan: 0.75 },
    { call: chirps, level: 0.26, pan: 0.15 },
    { call: whistle, level: 0.2, pan: 0.9 },
  ]
  let previous = -1
  for (let start = between(0.5, 1.5); start < seconds; start += between(2.2, 5.5)) {
    let next = Math.floor(random() * voices.length)
    if (next === previous) next = (next + 1) % voices.length // not the same bird twice in a row
    previous = next
    const { call, level, pan } = voices[next]
    sing(call(), start, level * between(0.7, 1), pan)
  }

  let peak = 0
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
  const scale = peak > 0 ? BIRD_PEAK / peak : 0
  for (let i = 0; i < length; i++) {
    left[i] *= scale
    right[i] *= scale
  }
  return [left, right]
}

function brownNoise(data: Float32Array) {
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02 // brown noise: integrated white noise
    data[i] = last * 3.5
  }
}

export function ambientBuffer(ctx: AudioContext, sound: AmbientSound): AudioBuffer {
  if (sound === 'birds') {
    const channels = birdLoop(ctx.sampleRate)
    const buffer = ctx.createBuffer(2, channels[0].length, ctx.sampleRate)
    channels.forEach((samples, channel) => buffer.getChannelData(channel).set(samples))
    return buffer
  }
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  brownNoise(buffer.getChannelData(0))
  return buffer
}
