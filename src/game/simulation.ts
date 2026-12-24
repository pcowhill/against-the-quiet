import { gear, roster, type Options, type Role, type Solo, type Instrument } from './content'
import { level, type Save, type Stats } from './save'
import { foes, waves, type Species } from './waves'
import { Performance, songs, localSong, practice, secondsPerBeat, type EventNote } from '../music/songs'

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
  max: number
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
  type: 'wave' | 'ring' | 'burst' | 'heal' | 'hit'
  radius: number
  color: string
  born: number
  angle?: number
}
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const clamp = (v: number, n: number) => Math.max(-n, Math.min(n, v))
const offsets = { guitar: [0, 0], drums: [-1.18, -2.24], keys: [-2, 0.2], bass: [2, 0.2] }
export interface Site extends Point {
  district: number
  rift: boolean
  charge: number
  next: number
}
export function sites(): Site[] {
  return [
    [0, -6, 0],
    [-9, 4, 1],
    [9, 4, 2],
    [-3, -3, 0],
    [3, -3, 0],
    [-8, -1, 1],
    [-4, 4, 1],
    [8, -1, 2],
    [4, 4, 2],
  ].map(([x, z, district], i) => ({ x, z, district, rift: i < 3, charge: 0, next: i * 0.6 }))
}
export const step = 1 / 60
export class Game {
  song
  spb: number
  plan: ReturnType<typeof waves>
  time = 0
  beat = 0
  noteIndex = 0
  history: EventNote[] = []
  private spawnIndex = 0
  stats: Stats
  enemies: Enemy[] = []
  bolts: Bolt[] = []
  effects: FX[] = []
  sounds: 'hit'[] = []
  performance: Performance
  counts = { guitar: 0, keys: 0, drums: 0, bass: 0 }
  shield = 0
  readyBeat = 0
  sites: Site[] = []
  private echo = -1
  lastBeat = -1
  get territory() {
    return this.sites.length > 0
  }
  get closed() {
    return this.sites.filter((s) => s.rift && s.charge === 1).length
  }
  get localBeat() {
    return this.territory || this.options.practice >= 0 ? this.beat % this.song.beats : this.beat
  }
  get solo() {
    return this.song.sections.find((s) => s.choice)
  }
  get playingSolo() {
    const s = this.solo
    return !!s && this.localBeat >= s.beat && this.localBeat < s.beat + s.length
  }
  get decision() {
    const s = this.solo
    if (!s || !this.save.band.drums) return 0
    const start = this.beat - this.localBeat + s.beat
    const left = (start - Math.max(this.beat, this.performance.through)) * this.spb
    return left > 0 && left <= 10 ? left : 0
  }
  choose(role: Solo) {
    if (this.decision) this.performance.choice = role
  }
  get fill() {
    return this.beat >= this.performance.fillStart && this.beat < this.performance.fillEnd
  }
  call() {
    if (
      this.done ||
      this.readyBeat > this.beat ||
      (this.playingSolo && this.performance.choice === 'drums')
    )
      return
    this.performance.call(this.beat)
    this.readyBeat = this.performance.fillStart + 16
    this.stats.uses++
  }

  lead = { x: 0, z: 0 }
  direction = 0
  lastNote: Partial<Record<Role, number>> = {}

  hurt = -10
  input: Controls = { move: { x: 0, z: 0 }, aim: null }
  get done() {
    return this.stats.hp <= 0 || this.stats.progress === 1
  }
  constructor(
    mission: number,
    public save: Save,
    public options: Options,
  ) {
    const full = options.local ? localSong(mission) : songs[mission]
    this.song = practice(full, options.practice)
    if (mission === 2 && options.practice < 0) this.sites = sites()
    this.performance = new Performance(
      this.song,
      save.band,
      options,
      this.territory || options.practice >= 0,
    )
    this.spb = secondsPerBeat(this.song, options.tempo)
    this.plan = waves(mission, options.density)
    if (options.practice >= 0) {
      const part = full.sections[options.practice]
      this.plan = this.plan
        .filter((w) => w.beat >= part.beat && w.beat < part.beat + part.length)
        .map((w) => ({ ...w, beat: w.beat - part.beat }))
    }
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
      power *
      (e.weak > 0
        ? 1 + gear[this.save.band.bass ?? 'bass'].power * this.trait('bass')
        : e.kind === 'tank'
          ? 0.72
          : 1)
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
  links(site: Site) {
    return this.sites.filter((s) => !s.rift && s.district === site.district && s.charge === 1).length
  }
  get nearby() {
    return this.sites.find((s) => s.charge < 1 && dist(s, this.lead) < 1.85)
  }
  private spawn(kind: Species, x: number, z: number) {
    const hp = foes[kind].hp * this.options.strength * [0.65, 1.55, 1.72][this.stats.mission]
    this.enemies.push({ kind, x, z, id: ++this.spawnIndex, hp, max: hp, flash: 0, weak: 0, stun: 0 })
  }
  danger?: Point & { at: number }
  private nextDanger = 8
  private hurtBand(amount: number) {
    if (this.options.invincible || this.time - this.hurt < 0.68) return
    const damage = amount * this.options.strength
    this.stats.hp = Math.max(0, this.stats.hp - Math.max(0, damage - this.shield))
    this.shield = Math.max(0, this.shield - damage)
    this.hurt = this.time
    this.stats.hits++
    this.sounds.push('hit')
    this.fx('hit', this.lead, 1.3, '#ff3649')
  }
  private network() {
    if (this.time >= this.nextDanger) {
      const safe = this.sites.some((s) => s.charge === 1 && dist(s, this.lead) < 2.5)
      if (!safe && (!this.nearby || this.links(this.nearby) < 2))
        this.danger = { ...this.lead, at: this.time + 1.65 }
      this.nextDanger = this.time + 6 + this.closed
    }
    if (this.danger && this.time >= this.danger.at) {
      this.fx('burst', this.danger, 1.55, '#ff3659')
      if (dist(this.danger, this.lead) < 1.55) this.hurtBand(11)
      this.danger = undefined
    }

    const near = this.nearby
    for (const s of this.sites) {
      if (s.charge === 1) continue
      if (s.rift && this.beat >= s.next) {
        const i = this.spawnIndex
        const kind = i % 9 === 5 ? 'tank' : i % 5 === 2 ? 'bomb' : 'imp'
        const a = i * 2.4
        if (this.enemies.length < 200)
          this.spawn(kind, s.x + Math.sin(a) * 2.8, s.z + Math.cos(a) * 2.8)
        s.next += 1.16 / this.options.density
      }
      if (s !== near) continue
      const links = this.links(s)
      if (s.rift && !links) continue
      // Progress requires a live performance. Short rests leave a grace period.
      if (this.beat - this.lastBeat > 4) continue
      s.charge = Math.min(1, s.charge + step / (s.rift ? (links === 2 ? 14 : 24) : 13))
      if (s.charge === 1) {
        if (s.rift) this.stats.first ??= s.district
        else this.stats.amps = (this.stats.amps ?? 0) + 1
        this.fx('ring', s, 6, '#56ffbf')
        this.stats.hp = Math.min(100, this.stats.hp + 15)
      }
    }
    this.stats.progress =
      this.sites.slice(0, 3).reduce((sum, s) => sum + s.charge, 0) * 0.25 +
      Math.min(3, this.stats.amps ?? 0) / 12
  }
  private relay(n: EventNote) {
    this.lastBeat = n.beat
    if (!this.territory || this.beat < this.echo) return
    this.echo = this.beat + 1.75
    for (const s of this.sites)
      if (s.charge === 1) this.pulse(s, 4.4, 14 + 3 * (this.stats.amps ?? 0), 0.55, '#5fffc1')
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
  private attack(n: EventNote) {
    const id = this.save.band[n.role]
    if (!id) return
    const tool: Instrument = gear[id],
      p = this.position(n.role),
      color = roster[n.role].color
    this.counts[n.role]++
    if (this.options.diagnostics) {
      this.history.push(n)
      if (this.history.length > 12) this.history.shift()
    }
    this.relay(n)
    const power =
      tool.power *
      this.trait(n.role) *
      (1 + (this.stats.amps ?? 0) * 0.14) *
      (n.role === 'guitar' ? 0.94 + 0.26 * n.velocity + Math.max(0, n.duration - 0.6) * 0.48 : 1)
    this.lastNote[n.role] = this.time
    switch (n.role) {
      case 'guitar': {
        const boost = n.solo === 'guitar' || n.fill
        if (n.effect === 'blast') this.pulse(p, 5.5, power * 1.6, 1.5, '#fff490')
        this.aim()
        const count = (tool.spread ?? 1) + (n.effect === 'blast' ? 2 : 0) + (boost ? 2 : 0)
        for (let i = 0; i < count; i++) {
          const a = this.direction + (n.fan ?? 0) + (i - (count - 1) / 2) * 0.19
          this.bolts.push({
            ...p,
            dx: Math.sin(a) * 24,
            dz: Math.cos(a) * 24,
            life: tool.radius / 24,
            damage: power * (boost ? 2 : 1),
            hits: [],
            pierce: (tool.pierce ?? 1) + (boost ? 2 : n.duration > 0.8 ? 1 : 0),
            color: boost ? '#ff523a' : tool.pierce ? '#ff993a' : color,
          })
        }
        break
      }
      case 'drums': {
        const crash = n.effect === 'crash' && id === 'kit'
        const hot = n.fill || n.solo === 'drums'
        this.pulse(
          p,
          tool.radius * (crash ? 2 : hot ? 1.55 : 1),
          power * (crash ? 4 : hot ? 3 : 1),
          crash ? 2 : hot ? 0.84 : id === 'kit' ? 0.2 : 0.34,
          color,
        )
        break
      }
      case 'keys':
        if (id === 'shield') this.shield = Math.min(30, this.shield + power)
        else this.stats.hp = Math.min(100, this.stats.hp + power)
        this.fx('heal', this.lead, 1, color)
        break
      case 'bass': {
        let angle = this.direction
        if (this.options.auto && !this.input.aim) {
          let best = Infinity
          for (const e of this.enemies) {
            const d = dist(e, p)
            if (d < best && e.hp > 0) {
              angle = Math.atan2(e.x - p.x, e.z - p.z)
              best = d
            }
          }
        }
        this.effects.push({ type: 'wave', ...p, angle, radius: tool.radius, color, born: this.time })
        for (const e of this.enemies) {
          const d = dist(e, p)
          if (
            d > tool.radius ||
            (e.x - p.x) * Math.sin(angle) + (e.z - p.z) * Math.cos(angle) <
              d * (id === 'slap' ? 0.77 : 0.12)
          )
            continue
          e.weak = id === 'slap' ? 1 : 3
          if (id === 'slap') e.stun = 0.48
          this.damage(e, id === 'slap' ? 19 : 7)
        }
      }
    }
  }
  // Fixed simulation steps use the same elapsed seconds as the audio transport.
  advance(elapsed: number) {
    this.performance.extend(elapsed / this.spb)
    while (!this.done && this.time + step <= elapsed + 1e-8) this.update()
  }
  private update() {
    this.time += step
    this.beat = this.time / this.spb
    if (this.territory) this.network()
    else if (this.options.practice < 0)
      this.stats.progress = Math.min(1, (this.beat + 1e-9) / this.song.beats)
    const m = this.input.move
    const speed = (step * 5 * this.options.speed) / Math.max(1, Math.hypot(m.x, m.z))
    if (this.options.mode !== 'Stationary') {
      this.lead.x = clamp(this.lead.x + m.x * speed, 10)
      this.lead.z = clamp(this.lead.z + m.z * speed, 6.6)
    }
    while (this.spawnIndex < this.plan.length && this.plan[this.spawnIndex].beat <= this.beat) {
      const { kind, angle } = this.plan[this.spawnIndex]
      this.spawn(kind, Math.cos(angle) * 12, Math.sin(angle) * 9)
    }
    this.aim()
    const list = this.performance.events
    while (this.noteIndex < list.length && list[this.noteIndex].beat <= this.beat + 1e-8) {
      const n = list[this.noteIndex++]
      if (n.solo) this.stats.solo = n.solo
      this.attack(n)
    }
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
      const factor = (step * cfg.speed * (e.weak > 0 ? 0.68 : 1)) / Math.max(0.1, d)
      e.x += (this.lead.x - e.x) * factor
      e.z += (this.lead.z - e.z) * factor
      if (d < cfg.radius + 0.43) {
        if (e.kind === 'bomb') {
          e.hp = 0
          this.fx('burst', e, 2.6, '#ff603b')
        }
        this.hurtBand(cfg.damage)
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
