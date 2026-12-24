import { describe, expect, it } from 'vitest'
import { songs, secondsPerBeat, duration } from '../src/music/songs'
import { defaults, roles } from '../src/game/content'
import { fresh, grant, persist, readSave, equip, level, settle, results } from '../src/game/save'
import { Game, step } from '../src/game/simulation'
import { sample } from '../src/music/audio'
import { Performance, parseSong, practice } from '../src/music/songs'
import { awards, requirement } from '../src/game/save'
import { waves } from '../src/game/waves'

describe('score', () => {
  for (const [i, song] of songs.entries()) {
    it(song.title + ' covers the entire set with valid playable notes', () => {
      expect(duration(song)).toBeGreaterThanOrEqual(60)
      expect(duration(song)).toBeLessThanOrEqual(160)
      expect(
        song.sections.reduce((beat, s) => {
          expect(beat).toBe(s.beat)
          return s.beat + s.length
        }, 0),
      ).toBe(song.beats)
      expect(new Set(song.notes.map((n) => n.role))).toEqual(new Set(roles))
      expect(
        song.notes.every(
          (n, i, arr) =>
            n.beat >= 0 &&
            n.beat < song.beats &&
            n.duration > 0 &&
            n.pitch >= 0 &&
            n.pitch <= 127 &&
            n.velocity > 0 &&
            n.velocity <= 1 &&
            (!i || n.beat >= arr[i - 1].beat),
        ),
      ).toBe(true)
      expect(waves(i, 2).every((w) => w.beat < song.beats)).toBe(true)
    })
    for (const tempo of [1, 1.25, 1.5, 2]) {
      it(song.title + ' plays the first blast on the transport clock at ' + tempo + '×', () => {
        const g = new Game(i, fresh(), { ...defaults, tempo })
        const beat = song.notes.find((n) => n.effect === 'blast')!.beat
        const at = beat * secondsPerBeat(song, tempo)
        g.advance(at - step)
        expect(g.effects.some((f) => f.type === 'ring')).toBe(false)
        g.advance(at + step)
        expect(g.effects.filter((f) => f.type === 'ring')).toHaveLength(1)
        expect(g.lastNote.guitar).toBeCloseTo(at, 1)
        expect(g.lastNote.keys).toBeUndefined()
        expect(g.stats.progress).toBeCloseTo(beat / song.beats, 1)
        expect(duration(song, tempo)).toBeCloseTo(duration(song) / tempo)
      })
    }
  }
})

describe('combat', () => {
  it('distinguishes movement modes and normalizes diagonals', () => {
    for (const mode of ['Lead', 'Band', 'Stationary'] as const) {
      const g = new Game(0, grant(), { ...defaults, mode })
      g.input.move = { x: 1, z: 1 }
      g.advance(1)
      expect(Math.hypot(g.lead.x, g.lead.z)).toBeCloseTo(mode === 'Stationary' ? 0 : 5)
      expect(g.position('keys').x).toBeCloseTo(mode === 'Band' ? g.lead.x - 2 : -2)
    }
  })
  it('quantizes a fill, replaces the groove, prevents double calls', () => {
    const g = new Game(1, grant(), defaults)
    g.advance(3.5 * g.spb)
    g.call()
    g.call()
    expect(g.performance.fillStart).toBe(4)
    expect(g.performance.fillEnd).toBe(8)
    g.advance(4)
    expect(g.stats.uses).toBe(1)
    const notes = g.performance.events.filter((n) => n.beat >= 4 && n.beat < 8 && n.role === 'drums')
    expect(notes.length).toBeGreaterThan(8)
    expect(notes.every((n) => n.fill)).toBe(true)
  })
  it('supports manual aiming and alternate guitar behaviors', () => {
    for (const guitar of ['wire', 'acoustic', 'electric'] as const) {
      const g = new Game(0, { ...grant(), band: { guitar } }, { ...defaults, auto: false })
      g.input.aim = { x: 1, z: 0 }
      g.advance(songs[0].notes.find((n) => n.role === 'guitar')!.beat * g.spb + step)
      expect(g.bolts.every((b) => b.dx > 20)).toBe(true)
      expect(g.bolts.length).toBe(guitar === 'acoustic' ? 3 : 1)
      expect(g.bolts[0].pierce).toBe(guitar === 'electric' ? 5 : 1)
    }
  })
  it('keeps scripted pressure independent of equipment and lets a stronger band dominate', () => {
    const solo = new Game(1, fresh(), defaults),
      full = new Game(1, grant(), defaults)
    expect(solo.plan).toEqual(full.plan)
    solo.advance(80)
    full.advance(80)
    expect(results(solo.stats).won).toBe(false)
    expect(results(full.stats).won).toBe(true)
    expect(full.stats.kills).toBeGreaterThan(solo.stats.kills)
    expect(results({ ...full.stats, kills: 204 }).won).toBe(false)
  })
  it('starter can finish with tactical abilities, with no rhythm input', () => {
    const g = new Game(0, fresh(), defaults)
    for (let i = 0; i < 750 && !g.done; i++) {
      if (g.beat % 8 < 2 && g.enemies.some((e) => Math.hypot(e.x, e.z) < 4)) g.call()
      g.advance(g.time + 0.1)
    }
    expect(results(g.stats).won).toBe(true)
  })
})
describe('progression', () => {
  it('charges once, recruits, benches and prevents overspending', () => {
    const s = fresh()
    expect(equip(s, 'bass')).toEqual(s)
    const paid = equip({ ...s, coins: 90 }, 'bass')
    expect(paid.coins).toBe(0)
    expect(paid.band.bass).toBe('bass')
    const off = equip(paid, 'bass')
    expect(off.band.bass).toBeUndefined()
    expect(equip(off, 'bass')).toEqual(paid)
  })
  it('keeps partial pay, levels active members and preserves personal bests', () => {
    const failed = { mission: 0, hp: 0, progress: 0.5, kills: 20, damage: 200, hits: 9, uses: 3 }
    const win = { ...failed, hp: 100, progress: 1, kills: 135, hits: 0 }
    const s = settle(fresh(), failed)
    expect(s.coins).toBeGreaterThan(0)
    expect(s.coins).toBeLessThan(results(win).coins)
    const next = settle(settle(s, win), win)
    expect(level(next.xp.guitar)).toBe(2)
    expect(next.xp.keys).toBe(0)
    expect(level(9999)).toBe(5)
    expect(settle(next, failed).best[0]).toBe('S')
    expect(s.best[0]).toBe('')
  })
  it('round trips a save, validates items and recovers from corrupt or denied storage', () => {
    let data = ''
    const storage = {
      getItem: () => data,
      setItem: (_: string, v: string) => {
        data = v
      },
    }
    expect(persist(grant(), storage)).toBe(true)
    expect(readSave(storage)).toEqual(grant())
    data = '{"owned":["bass"],"band":{"guitar":"bass","drums":"kit"},"coins":-1}'
    expect(readSave(storage).band).toEqual({ guitar: 'wire' })
    expect(readSave(storage).coins).toBe(0)
    data = 'bad json'
    expect(readSave(storage)).toEqual(fresh())
    expect(
      persist(grant(), {
        setItem() {
          throw Error()
        },
      }),
    ).toBe(false)
  })
})

describe('shared performance', () => {
  it('delivers all voiced events through one large frame and across tempo changes between runs', () => {
    for (const solo of ['guitar', 'drums'] as const)
      for (const tempo of [1, 1.25, 1.5, 2]) {
        const g = new Game(1, grant(), { ...defaults, tempo, solo, invincible: true })
        g.advance(90)
        const events = g.performance.events.filter((n) => n.beat < g.song.beats)
        for (const r of roles) expect(g.counts[r]).toBe(events.filter((n) => n.role === r).length)
        const breakNotes = events.filter((n) => n.solo)
        expect(breakNotes.some((n) => n.role === 'guitar')).toBe(solo === 'guitar')
        if (solo === 'drums') expect(breakNotes.filter((n) => n.role === 'drums')).toHaveLength(81)
        expect(events.find((n) => n.beat >= 128)?.solo).toBeUndefined()
      }
  })
  it('keeps simultaneous voices and rapid attacks without cooldown or pitch scaling', () => {
    const g = new Game(0, grant(), defaults)
    const source = g.song.notes.find((n) => n.role === 'guitar')!
    const notes = Array.from({ length: 20 }, (_, i) => ({ ...source, beat: i < 5 ? 0 : i * 0.012 }))
    const p = new Performance({ ...g.song, notes }, g.save.band, defaults)
    g.performance = p
    g.advance(0.25)
    expect(g.counts.guitar).toBe(20)
    expect(g.bolts.length).toBe(20)
    expect(new Set(g.bolts.slice(0, 5).map((b) => b.dx))).toHaveLength(5)
    for (const tempo of [1, 1.25, 1.5, 2]) {
      const a = sample('electric', source.pitch)
      expect(secondsPerBeat(g.song, tempo) * source.duration).toBeCloseTo(
        (source.duration * 0.5) / tempo,
      )
      expect(a.rate * 2 ** ((45 + a.index * 3) / 12)).toBeCloseTo(2 ** (source.pitch / 12))
    }
  })
  it('respects tier, absence, branch cutoff and defaults', () => {
    const g = new Game(1, grant(), defaults)
    g.advance(36)
    expect(g.decision).toBeGreaterThan(0)
    g.choose('drums')
    g.advance(45)
    g.choose('guitar')
    expect(g.stats.solo).toBe('drums')
    const p = new Performance(songs[0], fresh().band, defaults)
    p.extend(144)
    expect(p.events.every((n) => n.role === 'guitar' && n.tier === 1)).toBe(true)
    expect(p.events.length).toBeLessThan(songs[0].notes.filter((n) => n.role === 'guitar').length)
  })
  it('repeats a region from the absolute origin for 1,000 cycles', () => {
    const part = practice(songs[1], 3)
    const p = new Performance(part, grant().band, defaults, true)
    p.extend(part.beats - 0.001)
    const count = p.events.length
    p.extend(part.beats * 1000 - 0.001)
    expect(p.events).toHaveLength(count * 1000)
    expect(p.events.at(-1)!.beat - p.events[count - 1].beat).toBe(999 * part.beats)
  })
  it('accepts exported scores without mutating the original and rejects invalid notes', () => {
    const raw = JSON.stringify(songs[1]),
      s = parseSong(1, raw)
    s.notes[0].velocity = -1
    expect(() => parseSong(1, JSON.stringify(s))).toThrow()
    expect(() => parseSong(0, raw)).toThrow()
    expect(JSON.stringify(songs[1])).toBe(raw)
  })
})
describe('territory, gear and goals', () => {
  it('uses actual notes to heal, guard and push', () => {
    for (const keys of ['piano', 'shield'] as const) {
      const saved = grant()
      saved.band.keys = keys
      const g = new Game(0, saved, { ...defaults, invincible: true })
      g.stats.hp = 50
      g.enemies.push({
        id: 999,
        kind: 'tank',
        x: 1,
        z: 0,
        max: 10000,
        hp: 10000,
        weak: 0,
        stun: 0,
        flash: 0,
      })
      g.advance(0.35)
      expect(g.lastNote.drums).toBeDefined()
      expect(g.effects.some((f) => f.type === 'wave')).toBe(true)
      expect(g.enemies[0].x).toBeGreaterThan(0.5)
      g.advance(2.2)
      expect(keys === 'shield' ? g.shield : g.stats.hp - 50).toBeGreaterThan(0)
    }
  })
  it('gates advanced purchases and grants objectives once', () => {
    const s = { ...fresh(), coins: 999 }
    expect(equip(s, 'electric')).toBe(s)
    expect(requirement(s, 1)).toMatch(/Clear/)
    const t = { mission: 0, hp: 80, hits: 2, progress: 1, kills: 99, damage: 100, uses: 1 }
    const next = settle(s, t)
    expect(next.stamps).toEqual(['0-0'])
    expect(awards(next, t)).toEqual([])
    expect(requirement(next, 1)).toMatch(/Tier/)
    const duo = equip(equip(next, 'tele'), 'bongo')
    expect(requirement(duo, 1)).toBe('')
    expect(requirement(duo, 2)).toMatch(/Clear/)
  })
  it('cannot wait out the pier, cuts off spawns, wins via all six amps across a loop', () => {
    const g = new Game(2, grant(), defaults)
    g.lead.z = -6
    g.advance(6)
    expect(g.stats.progress).toBe(0)
    for (const i of [3, 4, 0, 5, 6, 1, 7, 8, 2]) {
      const site = g.sites[i]
      Object.assign(g.lead, { x: site.x, z: site.z })
      const before = g.sites[0].next
      g.advance(g.time + 16)
      expect(site.charge).toBe(1)
      if (i > 4) expect(g.sites[0].next).toBe(before)
    }
    expect(g.time).toBeGreaterThan(duration(g.song))
    expect(g.closed).toBe(3)
    expect(awards(grant(), g.stats)).toEqual(['2-0', '2-1'])
  })
})
