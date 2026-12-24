import { gear, roles, type Item, type Band, type Role } from '../game/content'
import { Performance, secondsPerBeat, drumNames, type EventNote } from './songs'
let ctx: AudioContext, master: GainNode
const buffers = new Map<string, AudioBuffer>()
const pending = new Map<string, Promise<void>>()
async function load(name: string) {
  if (buffers.has(name)) return
  if (!pending.has(name))
    pending.set(
      name,
      (async () => {
        const r = await fetch(
          import.meta.env.BASE_URL + (name === 'cues' ? 'music/' : 'bank/') + name + '.mp3',
        )
        if (!r.ok) throw Error(name)
        buffers.set(name, await ctx.decodeAudioData(await r.arrayBuffer()))
      })().finally(() => pending.delete(name)),
    )
  return pending.get(name)
}
export async function unlock(mute: boolean, band: Band) {
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.ratio.value = 9
    limiter.knee.value = 8
    limiter.release.value = 0.18
    master.connect(limiter).connect(ctx.destination)
  }
  setMute(mute)
  await Promise.all([
    ctx.resume(),
    load('cues'),
    ...Object.values(band).map((id) => load(gear[id].voice)),
  ])
}
export function setMute(value: boolean) {
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.86, ctx.currentTime, 0.01)
}
const cues = { hit: [0.08, 0.46], buy: [3.79, 0.53], win: [4.38, 1.58], loss: [6, 0.78] }
export function cue(kind: keyof typeof cues) {
  if (!buffers.has('cues')) return
  const [offset, len] = cues[kind],
    source = ctx.createBufferSource()
  source.buffer = buffers.get('cues')!
  const gain = ctx.createGain()
  gain.gain.value = kind === 'hit' ? 0.44 : 0.9
  source.connect(gain).connect(master)
  source.start(0, offset, len)
}
export function sample(id: Item, pitch: number) {
  const voice = gear[id].voice
  if (voice === 'drums') {
    const hit = id === 'bongo' ? (pitch === 36 || pitch === 45 ? 61 : 60) : pitch
    return { voice, index: Object.keys(drumNames).indexOf(String(hit)), rate: 1 }
  }
  const low = gear[id].role === 'bass' ? 24 : gear[id].role === 'keys' ? 48 : 45
  const index = Math.max(0, Math.min(low === 24 ? 11 : 13, Math.round((pitch - low) / 3)))
  return { voice, index, rate: 2 ** ((pitch - low - 3 * index) / 12) }
}
const totals = () => ({ guitar: 0, keys: 0, bass: 0, drums: 0 })
export class Transport {
  private origin = ctx.currentTime + 0.22
  private output = ctx.createGain()
  private tracks = new Set<AudioBufferSourceNode>()
  private channels: Partial<Record<Role, AudioNode>> = {}
  private interval: number
  private spb: number
  private stopped = false
  scheduled = totals()
  played = totals()
  late = 0
  private audible = 0
  private queued = 0
  get voices() {
    return this.tracks.size
  }
  constructor(public performance: Performance) {
    this.output.connect(master)
    this.spb = secondsPerBeat(performance.song, performance.options.tempo)
    for (const role of roles) {
      const id = performance.band[role]
      if (!id) continue
      const eq = ctx.createBiquadFilter()
      eq.type = id === 'wire' ? 'bandpass' : role === 'bass' ? 'lowshelf' : 'lowpass'
      eq.frequency.value =
        id === 'wire' ? 1450 : role === 'bass' ? 200 : id === 'electric' ? 4300 : 12000
      eq.gain.value = role === 'bass' ? 2 : 0
      const pan = ctx.createStereoPanner()
      pan.pan.value = { guitar: 0.12, keys: -0.32, drums: -0.08, bass: 0.08 }[role]
      eq.connect(pan).connect(this.output)
      this.channels[role] = eq
    }
    this.pump()
    this.interval = window.setInterval(this.pump, 24)
  }
  private pump = () => {
    if (this.stopped) return
    const p = this.performance
    p.extend((ctx.currentTime + 0.34 - this.origin) / this.spb)
    while (this.queued < p.events.length) this.schedule(p.events[this.queued++])
  }
  private schedule(n: EventNote) {
    const id = this.performance.band[n.role]!
    const { voice, index, rate } = sample(id, n.pitch)
    const source = ctx.createBufferSource()
    source.buffer = buffers.get(voice)!
    source.playbackRate.value = rate
    const start = this.origin + n.beat * this.spb
    const at = Math.max(ctx.currentTime, start)
    if (at - start > 0.005) this.late++
    const gate = n.duration * this.spb * (id === 'wire' && !n.fill ? 0.63 : 1)
    const duration = n.role === 'drums' ? Math.min(2.97, gate + 0.13) : gate
    if (duration * rate > 2.97) {
      source.loop = true
      source.loopStart = index * 3 + 1.45
      source.loopEnd = index * 3 + 2.25
    }
    const env = ctx.createGain(),
      volume =
        { guitar: 0.42, keys: 0.23, bass: 0.51, drums: 0.48 }[n.role] *
        (id === 'wire' ? 1.7 : id === 'electric' ? 0.68 : 1)
    const peak = volume * (0.12 + 0.88 * n.velocity) * (n.solo === n.role || n.fill ? 1.18 : 1)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(peak, at + Math.min(duration * 0.2, 0.003))
    env.gain.setValueAtTime(peak, at + Math.max(duration * 0.55, duration - 0.085))
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    source.connect(env).connect(this.channels[n.role]!)
    source.start(at, index * 3)
    source.stop(at + duration)
    source.onended = () => this.tracks.delete(source)
    this.tracks.add(source)
    this.scheduled[n.role]++
  }
  tick() {
    this.pump()
    const t = ctx.currentTime - this.origin - Math.min(0.25, ctx.outputLatency || 0) - 0.006
    const list = this.performance.events
    while (this.audible < list.length && list[this.audible].beat * this.spb <= t)
      this.played[list[this.audible++].role]++
    return t
  }
  // Only trim once both consumers are done with a page of events.
  release(consumed = this.audible) {
    const count = Math.min(consumed, this.audible, this.queued)
    if (count < 2048) return 0
    this.performance.events.splice(0, count)
    this.queued -= count
    this.audible -= count
    return count
  }
  pause() {
    void ctx.suspend()
  }
  resume() {
    void ctx.resume()
  }
  stop() {
    this.stopped = true
    window.clearInterval(this.interval)
    for (const source of this.tracks) source.stop()
    this.output.disconnect()
  }
}
