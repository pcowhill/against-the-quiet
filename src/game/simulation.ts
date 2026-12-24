import { gear, roster, type Options, type Role, type Instrument } from './content'
import { level, type Save, type Stats } from './save'
import { foes, waves, type Species } from './waves'
import { songs, secondsPerBeat, type Note } from '../music/songs'

export interface Point {
  x: number
  z: number
}
export interface Controls {
  move: Point
  aim: Point | null
}
export interface Enemy extends Point {
  id: number
  kind: Species
  hp: number
  flash: number
  weak: number
  stun: number
}
export interface Bolt extends Point {
  dx: number
  dz: number
  life: number
  damage: number
  hits: number[]
  pierce: number
  color: string
}
export interface FX extends Point {
  type: 'ring' | 'burst' | 'heal' | 'hit'
  radius: number
  color: string
  born: number
}
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (v: number, n: number) => Math.max(-n, Math.min(n, v))
const offsets = { guitar: [0, 0], drums: [-1.18, -2.24], keys: [-2, 0.2], bass: [2, 0.2] }
export const abilities = { pulse: 8, boost: 14 }
export type Ability = keyof typeof abilities
export const step = 1 / 60
export class Game {
  song
  spb: number
  plan
  time = 0
  beat = 0
  private noteIndex = 0
  private spawnIndex = 0
  stats: Stats
  enemies: Enemy[] = []
  bolts: Bolt[] = []
  effects: FX[] = []
  sounds: ('hit' | Ability)[] = []
  lead = { x: 0, z: 0 }
  direction = 0
  lastNote: Partial<Record<Role, number>> = {}
  ready = { pulse: 0, boost: 0 }
  hurt = -10
  input: Controls = { move: { x: 0, z: 0 }, aim: null }
  get done() {
    return this.stats.hp <= 0 || this.stats.progress === 1
  }
  get boosted() {
    return this.ready.boost - this.time > abilities.boost - 4
  }
  constructor(
    mission: number,
    public save: Save,
    public options: Options,
  ) {
    this.song = songs[mission]
    this.spb = secondsPerBeat(this.song, options.tempo)
    this.plan = waves(mission, options.density)
    this.stats = { mission, hp: 100, progress: 0, kills: 0, damage: 0, hits: 0, uses: 0 }
  }
  position(r: Role) {
    const [x, z] = offsets[r]
    return r === 'guitar' || this.options.mode === 'Band'
      ? { x: x + this.lead.x, z: z + this.lead.z }
      : { x, z }
  }
  private fx(type: FX['type'], p: Point, radius: number, color: string) {
    this.effects.push({ type, x: p.x, z: p.z, radius, color, born: this.time })
  }
  private damage(e: Enemy, power: number) {
    if (e.hp <= 0) return
    const dmg =
      power * (e.weak > 0 ? 1 + gear.bass.power * this.trait('bass') : e.kind === 'tank' ? 0.72 : 1)
    this.stats.damage += Math.min(e.hp, dmg)
    e.hp -= dmg
    e.flash = 0.1
    if (e.hp <= 0) {
      this.stats.kills++
      this.fx('burst', e, 1.5, foes[e.kind].color)
    }
  }
  private pulse(p: Point, radius: number, power: number, push: number, color: string) {
    this.fx('ring', p, radius, color)
    for (const e of this.enemies) {
      const d = dist(e, p)
      if (d > radius) continue
      this.damage(e, power)
      const k = (push / Math.max(0.1, d)) * (e.kind === 'tank' ? 0.55 : 1)
      e.x += (e.x - p.x) * k
      e.z += (e.z - p.z) * k
      e.stun = push > 0.9 ? 0.32 : 0.07
    }
  }
  use(action: Ability) {
    if (this.ready[action] > this.time || this.done) return
    this.stats.uses++
    this.sounds.push(action)
    this.ready[action] = this.time + abilities[action]
    if (action === 'pulse') this.pulse(this.lead, 6, 32, 3, '#52faff')
    else this.fx('ring', this.lead, 2, '#ff7732')
  }
  private trait(r: Role) {
    return 1 + (level(this.save.xp[r]) - 1) * 0.15
  }
  private aim() {
    if (this.options.auto && !this.input.aim) {
      let best = Infinity
      for (const e of this.enemies) {
        const score = dist(e, this.lead) / (e.kind === 'bomb' ? 1.45 : 1)
        if (e.hp > 0 && score < best) {
          best = score
          this.direction = Math.atan2(e.x - this.lead.x, e.z - this.lead.z)
        }
      }
    } else if (this.input.aim) {
      const a = this.input.aim
      this.direction = Math.atan2(a.x - this.lead.x, a.z - this.lead.z)
    }
  }
  private attack(n: Note) {
    const id = this.save.band[n.role]
    if (!id) return
    const tool: Instrument = gear[id],
      p = this.position(n.role),
      color = roster[n.role].color
    const power = tool.power * this.trait(n.role)
    this.lastNote[n.role] = this.time
    switch (n.role) {
      case 'guitar': {
        const boost = this.boosted
        if (n.effect === 'blast') this.pulse(p, 5.5, power * 1.6, 1.5, '#fff490')
        this.aim()
        const count = (tool.spread ?? 1) + (n.effect === 'blast' ? 2 : 0) + (boost ? 2 : 0)
        for (let i = 0; i < count; i++) {
          const a = this.direction + (i - (count - 1) / 2) * 0.19
          this.bolts.push({
            ...p,
            dx: Math.sin(a) * 24,
            dz: Math.cos(a) * 24,
            life: tool.radius / 24,
            damage: power * (boost ? 2 : 1),
            hits: [],
            pierce: tool.pierce ?? 1,
            color: boost ? '#ff523a' : tool.pierce ? '#1dfaff' : color,
          })
        }
        break
      }
      case 'drums': {
        const crash = n.effect === 'crash' && tool.voice === 'kit'
        this.pulse(p, tool.radius * (crash ? 2 : 1), power * (crash ? 5 : 1), crash ? 2 : 0.34, color)
        break
      }
      case 'keys':
        this.stats.hp = Math.min(100, this.stats.hp + power)
        this.fx('heal', this.lead, 1, color)
        break
      case 'bass':
        this.fx('ring', p, tool.radius, color)
        for (const e of this.enemies) if (dist(p, e) < tool.radius) e.weak = 2
    }
  }
  // Fixed simulation steps use the same elapsed seconds as the audio transport.
  advance(elapsed: number) {
    while (!this.done && this.time + step <= elapsed + 1e-8) this.update()
  }
  private update() {
    this.time += step
    this.beat = this.time / this.spb
    this.stats.progress = Math.min(1, (this.beat + 1e-9) / this.song.beats)
    const m = this.input.move
    const speed = (step * 5 * this.options.speed) / Math.max(1, Math.hypot(m.x, m.z))
    if (this.options.mode !== 'Stationary') {
      this.lead.x = clamp(this.lead.x + m.x * speed, 10)
      this.lead.z = clamp(this.lead.z + m.z * speed, 6.6)
    }
    while (this.spawnIndex < this.plan.length && this.plan[this.spawnIndex].beat <= this.beat) {
      const { kind, angle } = this.plan[this.spawnIndex++]
      this.enemies.push({
        id: this.spawnIndex,
        kind,
        hp: foes[kind].hp,
        x: Math.cos(angle) * 12,
        z: Math.sin(angle) * 9,
        flash: 0,
        weak: 0,
        stun: 0,
      })
    }
    this.aim()
    while (
      this.noteIndex < this.song.notes.length &&
      this.song.notes[this.noteIndex].beat <= this.beat + 1e-8
    )
      this.attack(this.song.notes[this.noteIndex++])
    for (const b of this.bolts) {
      b.x += b.dx * step
      b.z += b.dz * step
      b.life -= step
      for (const e of this.enemies) {
        if (e.hp <= 0 || b.hits.includes(e.id) || dist(b, e) > foes[e.kind].radius + 0.24) continue
        this.damage(e, b.damage)
        b.hits.push(e.id)
        if (b.hits.length >= b.pierce) {
          b.life = 0
          break
        }
      }
    }
    for (const e of this.enemies) {
      if (e.hp <= 0) continue
      e.stun -= step
      e.weak -= step
      e.flash -= step
      if (e.stun > 0) continue
      const cfg = foes[e.kind],
        d = dist(e, this.lead)
      const factor = (step * cfg.speed) / Math.max(0.1, d)
      e.x += (this.lead.x - e.x) * factor
      e.z += (this.lead.z - e.z) * factor
      if (d < cfg.radius + 0.43) {
        if (e.kind === 'bomb') {
          e.hp = 0
          this.fx('burst', e, 2.6, '#ff603b')
        }
        if (this.time - this.hurt > 0.68) {
          this.stats.hp = Math.max(0, this.stats.hp - cfg.damage)
          this.hurt = this.time
          this.stats.hits++
          this.sounds.push('hit')
          this.fx('hit', this.lead, 1.3, '#ff3649')
        }
        e.stun = 0.45
        e.x += (e.x - this.lead.x) * 1.6
        e.z += (e.z - this.lead.z) * 1.6
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0)
    this.bolts = this.bolts.filter((b) => b.life > 0)
    this.effects = this.effects.filter((e) => this.time - e.born < 0.52)
  }
}
