import sidewalk from './sidewalk.json'
import hours from './hours.json'
import { roles, type Role } from '../game/content'
export interface Note {
  beat: number
  duration: number
  velocity: number
  pitch: number
  role: Role
  sourceBeat: number
  effect?: 'blast' | 'crash'
}
export interface Section {
  name: string
  beat: number
  length: number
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
export const secondsPerBeat = (song: Song, tempo = 1) => 60 / (song.bpm * tempo)
export const duration = (song: Song, tempo = 1) => song.beats * secondsPerBeat(song, tempo)
export const timeLabel = (n: number) =>
  Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
// An event addresses the region of an isolated performance from one transient to
// the next. Editing its play beat never changes which audio it references.
type Transcription = Record<Role, (number | string)[][]>
function score(
  id: string,
  title: string,
  bpm: number,
  parts: Transcription,
  form: [string, number][],
): Song {
  let beats = 0
  const sections = form.map(([name, bars]) => {
    const section = { name, beat: beats, length: bars * 4 }
    beats += section.length
    return section
  })
  const notes = roles.flatMap((role) =>
    parts[role].map(([start, midi, velocity, accent], i): Note => {
      const beat = Number(start)
      return {
        role,
        beat,
        sourceBeat: beat,
        pitch: Number(midi),
        duration: Number(parts[role][i + 1]?.[0] ?? beats) - beat,
        velocity: Number(velocity),
        effect: accent === 'blast' || accent === 'crash' ? accent : undefined,
      }
    }),
  )
  return {
    id,
    title,
    bpm,
    meter: [4, 4],
    beats,
    sections,
    notes: notes.sort((a, b) => a.beat - b.beat),
  }
}
export const songs = [
  score('sidewalk', 'Sidewalk Static', 120, sidewalk, [
    ['Intro', 4],
    ['Verse', 8],
    ['Chorus', 8],
    ['Solo', 8],
    ['Finale', 8],
  ]),
  score('hours', 'After Hours', 132, hours, [
    ['Intro', 4],
    ['Verse', 8],
    ['Chorus', 8],
    ['Break', 4],
    ['Solo', 8],
    ['Finale', 8],
  ]),
]
