// Stem transport. Only parts assigned to active players reach the mix.
import { gear, roles, type Role, type Band, type Instrument } from '../game/content'
import { secondsPerBeat, type Song } from './songs'

let ctx: AudioContext, master: GainNode
const buffers = new Map<string, AudioBuffer>()
async function load(part: string) {
  if (buffers.has(part)) return
  const response = await fetch(import.meta.env.BASE_URL + 'music/' + part + '.mp3')
  if (!response.ok) throw Error('Missing audio: ' + part)
  buffers.set(part, await ctx.decodeAudioData(await response.arrayBuffer()))
}
export async function unlock(mute: boolean, song: Song, band: Band) {
  if (!ctx || ctx.state === 'closed') {
    ctx = new AudioContext()
    master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -9
    master.connect(limiter).connect(ctx.destination)
  }
  setMute(mute)
  const required = ['cues', ...roles.filter((r) => band[r]).map((r) => song.id + '-' + r)]
  for (const key of buffers.keys()) if (!required.includes(key)) buffers.delete(key)
  await Promise.all([ctx.resume(), ...required.map(load)])
}
export function setMute(value: boolean) {
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.85, ctx.currentTime, 0.01)
}

// Coalesce adjoining note regions into gapless runs. An edited start, cut or
// rest splits a run and schedules the next region separately.
interface Region {
  start: number
  offset: number
  length: number
}
export function regions(song: Song, role: Role) {
  const runs: Region[] = []
  for (const note of song.notes) {
    if (note.role !== role) continue
    const prev = runs.at(-1)
    if (
      prev &&
      Math.abs(prev.start + prev.length - note.beat) < 1e-6 &&
      Math.abs(prev.offset + prev.length - note.sourceBeat) < 1e-6
    ) {
      prev.length += note.duration
    } else {
      if (!prev && note.sourceBeat > 0 && note.beat === note.sourceBeat)
        runs.push({ start: 0, offset: 0, length: note.sourceBeat + note.duration })
      else runs.push({ start: note.beat, offset: note.sourceBeat, length: note.duration })
    }
  }
  return runs
}

function channel(out: AudioNode, voice: Instrument['voice']) {
  const gain = ctx.createGain(),
    eq = ctx.createBiquadFilter()
  const presets: Record<Instrument['voice'], [BiquadFilterType, number, number, number]> = {
    wire: ['bandpass', 1250, 0, 1.42],
    wood: ['peaking', 380, 4, 1.03],
    fuzz: ['highshelf', 1600, 5, 0.95],
    skin: ['lowpass', 740, 0, 1.4],
    kit: ['highshelf', 4200, 2, 1.17],
    bell: ['peaking', 810, 3, 1.88],
    low: ['lowshelf', 165, 2, 1.17],
  }
  const [type, freq, db, volume] = presets[voice]
  eq.type = type
  eq.frequency.value = freq
  eq.gain.value = db
  eq.Q.value = 0.55
  gain.gain.value = volume
  eq.connect(gain)
  if (voice === 'fuzz') {
    const drive = ctx.createWaveShaper()
    drive.curve = Float32Array.from({ length: 1024 }, (_, i) => 0.61 * Math.tanh((i / 511.5 - 1) * 3.1))
    gain.connect(drive).connect(out)
  } else gain.connect(out)
  return eq
}
const cues = {
  hit: [0.08, 0.46],
  pulse: [3.79, 0.53],
  boost: [3.17, 1.13],
  win: [4.38, 1.58],
  loss: [6, 0.78],
}
export class Transport {
  private origin = ctx.currentTime + 0.14
  private tracks: AudioBufferSourceNode[] = []
  private output = ctx.createGain()
  constructor(song: Song, band: Band, tempo: number) {
    this.output.connect(master)
    const spb = secondsPerBeat(song),
      scaled = secondsPerBeat(song, tempo)
    for (const role of roles) {
      const id = band[role]
      if (!id) continue
      const mix = channel(this.output, gear[id].voice)
      for (const run of regions(song, role)) {
        const source = ctx.createBufferSource()
        source.buffer = buffers.get(song.id + '-' + role)!
        source.playbackRate.value = tempo
        source.connect(mix)
        source.start(this.origin + run.start * scaled, run.offset * spb, run.length * spb)
        this.tracks.push(source)
      }
    }
  }
  tick() {
    return ctx.currentTime - this.origin
  }
  cue(kind: keyof typeof cues) {
    const [offset, len] = cues[kind]
    const source = ctx.createBufferSource()
    source.buffer = buffers.get('cues')!
    const volume = ctx.createGain()
    volume.gain.value = kind === 'win' ? 1.4 : 0.84
    source.connect(volume).connect(master)
    source.start(0, offset, len)
  }
  pause() {
    void ctx.suspend()
  }
  resume() {
    void ctx.resume()
  }
  stop() {
    for (const source of this.tracks) source.stop()
    this.output.disconnect()
  }
}
