import sidewalk from './sidewalk.json'
import hours from './hours.json'
import boom from './boom.json'
import { gear, roles, type Role, type Band, type Options, type Solo } from '../game/content'
import { key } from '../game/save'

export interface Note {
  beat: number
  duration: number
  velocity: number
  pitch: number
  role: Role
  effect?: 'blast' | 'crash'
  lane?: 'lead' | 'break'
  tier?: number
}
export interface Section {
  name: string
  beat: number
  length: number
  choice?: boolean
}
export interface Song {
  title: string
  bpm: number
  meter: [number, number]
  sections: Section[]
  beats: number
  notes: Note[]
  id: string
}
export const secondsPerBeat = (s: Song, tempo = 1) => 60 / (s.bpm * tempo)
export const duration = (s: Song, tempo = 1) => s.beats * secondsPerBeat(s, tempo)
export const timeLabel = (n: number) =>
  Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
export const drumNames: Record<number, string> = {
  36: 'Kick',
  38: 'Snare',
  42: 'Hat',
  45: 'Tom',
  49: 'Crash',
  60: 'High hand',
  61: 'Low hand',
}
export const sortNotes = (a: Note, b: Note) => a.beat - b.beat
type Parts = Record<Role, (number | string | number[])[][]>
function score(id: string, title: string, bpm: number, parts: Parts, form: [string, number][]): Song {
  let beats = 0
  const sections = form.map(([name, bars]) => {
    const section = { name, beat: beats, length: bars * 4, choice: name === 'Solo' && id === 'hours' }
    beats += section.length
    return section
  })
  const notes: Note[] = []
  for (const role of roles) {
    let last = -1
    for (const [i, [start, midi, v, accent]] of parts[role].entries()) {
      const beat = Number(start)
      const gap = Number(parts[role][i + 1]?.[0] ?? beats) - beat
      const duration =
        role === 'drums'
          ? midi === 49
            ? 2
            : 0.55
          : Math.max(0.125, Math.min(gap, role === 'guitar' ? 1.6 : 4) * 0.94)
      const simple = beat - last >= 0.875 || !!accent
      if (simple) last = beat
      const pitches = Array.isArray(midi) ? midi : [Number(midi)]
      pitches.forEach((pitch, j) =>
        notes.push({
          role,
          beat,
          pitch,
          duration,
          velocity: Number(v) * (j ? 0.75 : 1),
          tier: role === 'guitar' ? (j ? (id === 'hours' ? 3 : 2) : simple ? 1 : 2) : 1,
          effect: !j && (accent === 'blast' || accent === 'crash') ? accent : undefined,
        }),
      )
    }
  }
  const solo = sections.find((s) => s.choice)
  if (solo) {
    for (const n of notes)
      if (
        n.beat >= solo.beat &&
        n.beat < solo.beat + solo.length &&
        (n.role === 'drums' || n.role === 'guitar')
      )
        n.lane = 'lead'
    for (const [beat, pitch, velocity] of boom)
      notes.push({
        role: 'drums',
        beat: solo.beat + beat,
        pitch,
        velocity,
        duration: 0.4,
        lane: 'break',
      })
  }
  return { id, title, bpm, meter: [4, 4], beats, sections, notes: notes.sort(sortNotes) }
}
const first = score('sidewalk', 'Sidewalk Static', 120, sidewalk, [
  ['Intro', 4],
  ['Verse', 8],
  ['Chorus', 8],
  ['Solo', 8],
  ['Finale', 8],
])
const second = score('hours', 'After Hours', 132, hours, [
  ['Intro', 4],
  ['Verse', 8],
  ['Chorus', 8],
  ['Break', 4],
  ['Solo', 8],
  ['Finale', 8],
])
const relay: Song = {
  ...first,
  id: 'relay',
  title: 'Block Party',
  bpm: 126,
  beats: first.beats + second.beats,
  sections: [...first.sections, ...second.sections.map((s) => ({ ...s, beat: s.beat + first.beats }))],
  notes: [
    ...structuredClone(first.notes),
    ...second.notes.map((n) => ({ ...n, beat: n.beat + first.beats })),
  ],
}
export const songs = [first, second, relay]
export const editKey = (i: number) => key + '.score.' + songs[i].id
export function parseSong(i: number, raw: string): Song {
  const data = JSON.parse(raw),
    base = songs[i]
  if (data.id !== base.id || !Array.isArray(data.notes) || data.notes.length > 20000)
    throw Error('Wrong song or invalid note list')
  for (const n of data.notes) {
    if (
      !roles.includes(n.role) ||
      ![n.beat, n.duration, n.velocity].every(Number.isFinite) ||
      n.beat < 0 ||
      n.beat >= base.beats ||
      n.duration <= 0 ||
      n.duration > 32 ||
      n.velocity <= 0 ||
      n.velocity > 1 ||
      !Number.isInteger(n.pitch) ||
      n.pitch < 0 ||
      n.pitch > 127 ||
      (n.role === 'drums' && !drumNames[n.pitch]) ||
      ![1, 2, 3, undefined].includes(n.tier) ||
      ![undefined, 'break', 'lead'].includes(n.lane) ||
      ![undefined, 'blast', 'crash'].includes(n.effect)
    )
      throw Error('Invalid note')
  }
  return { ...base, notes: data.notes.sort(sortNotes) }
}
export function localSong(i: number) {
  try {
    const raw = localStorage.getItem(editKey(i))
    if (raw) return parseSong(i, raw)
  } catch {}
  return songs[i]
}
export function practice(s: Song, i: number): Song {
  const part = s.sections[i]
  if (!part) return s
  return {
    ...s,
    beats: part.length,
    sections: [{ ...part, beat: 0 }],
    notes: s.notes
      .filter((n) => n.beat >= part.beat && n.beat < part.beat + part.length)
      .map((n) => ({ ...n, beat: n.beat - part.beat })),
  }
}
export interface EventNote extends Note {
  solo?: Solo
  fill?: boolean
  fan?: number
}
// Decisions change only the uncommitted suffix. Audio and simulation consume the same objects.
export class Performance {
  events: EventNote[] = []
  through = -1
  choice: Solo
  fillStart = -100
  fillEnd = -100
  private cursor = 0
  private cycle = 0
  private candidates: Note[]
  constructor(
    public song: Song,
    public band: Band,
    public options: Options,
    public repeat = false,
  ) {
    this.choice = band.drums ? options.solo : 'guitar'
    this.candidates = [...song.notes]
    if (band.drums) {
      for (let b = 0; b < song.beats; b += 8)
        for (const [offset, pitch, velocity] of boom) {
          if (offset < 8 && b + offset < song.beats)
            this.candidates.push({
              role: 'drums',
              pitch,
              velocity,
              beat: b + offset,
              duration: 0.42,
              lane: undefined,
              tier: 0,
            })
        }
      this.candidates.sort(sortNotes)
    }
  }
  call(beat: number) {
    const start = Math.floor(Math.max(beat, this.through)) + 1
    this.fillStart = start
    this.fillEnd = (Math.floor(start / 8) + 1) * 8
  }
  extend(to: number) {
    const from = this.events.length
    if (to <= this.through) return from
    this.through = to
    const { song, band } = this
    while (this.candidates.length) {
      if (this.cursor === this.candidates.length) {
        if (!this.repeat) break
        this.cursor = 0
        this.cycle++
      }
      const n = this.candidates[this.cursor],
        beat = n.beat + this.cycle * song.beats
      if (beat > to + 1e-8) break
      this.cursor++
      const id = band[n.role]
      if (!id) continue
      const fill = beat >= this.fillStart && beat < this.fillEnd
      const solo = song.sections.some((s) => s.choice && n.beat >= s.beat && n.beat < s.beat + s.length)
        ? this.choice
        : undefined
      if (n.role === 'drums' && (fill && solo !== 'drums') !== (n.tier === 0)) continue
      if (n.lane && n.lane !== (solo === 'drums' ? 'break' : 'lead')) continue
      const tier =
        this.options.arrangement === 'Full' || (fill && !band.drums)
          ? 3
          : this.options.arrangement === 'Simple'
            ? 1
            : gear[id].tier
      if ((n.tier ?? 1) > tier) continue
      const event: EventNote = { ...n, beat, solo, fill: fill && (!band.drums || n.role === 'drums') }
      this.events.push(event)
    }
    for (let i = from; i < this.events.length; i++) {
      const n = this.events[i]
      if (n.role !== 'guitar' || n.fan !== undefined) continue
      const chord = []
      for (let j = i; j < this.events.length && this.events[j].beat === n.beat; j++)
        if (this.events[j].role === 'guitar') chord.push(this.events[j])
      if (n.fan === undefined)
        chord.forEach((member, j) => (member.fan = (j - (chord.length - 1) / 2) * 0.105))
    }
    return from
  }
}
