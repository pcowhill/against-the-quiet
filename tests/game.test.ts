import { describe, expect, it } from 'vitest'
import { songs, secondsPerBeat, duration } from '../src/music/songs'
import { defaults, roles } from '../src/game/content'
import { fresh, grant, persist, readSave, equip, level, settle, results } from '../src/game/save'
import { Game, step } from '../src/game/simulation'
import { regions } from '../src/music/audio'
import { waves } from '../src/game/waves'

describe('score', () => {
  for (const [i, song] of songs.entries()) {
    it(song.title + ' covers the entire set with valid playable notes', () => {
      expect(duration(song)).toBeGreaterThanOrEqual(60)
      expect(duration(song)).toBeLessThanOrEqual(120)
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
    it(song.title + ' keeps complete stems gapless but splits a moved event', () => {
      for (const role of roles) {
        const runs = regions(song, role)
        expect(runs).toHaveLength(1)
        expect(runs[0].length).toBeCloseTo(song.beats)
      }
      const edit = structuredClone(song)
      edit.notes.filter((n) => n.role === 'guitar')[8].beat += 0.02
      expect(regions(edit, 'guitar')).toHaveLength(3)
    })
    for (const tempo of [1, 1.25, 1.5, 2]) {
      it(song.title + ' plays the first blast on the transport clock at ' + tempo + '×', () => {
        const g = new Game(i, fresh(), { ...defaults, tempo })
        const beat = song.notes.find((n) => n.effect === 'blast' && n.beat > 0)!.beat
        const at = beat * secondsPerBeat(song, tempo)
        g.advance(at - step)
        expect(g.effects.some((f) => f.type === 'ring')).toBe(false)
        g.advance(at + step)
        expect(g.effects.filter((f) => f.type === 'ring')).toHaveLength(1)
        expect(g.lastNote.guitar).toBeCloseTo(at, 1)
        expect(g.lastNote.keys).toBeUndefined()
        expect(g.stats.progress).toBeCloseTo(beat / song.beats, 2)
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
  it('applies cooldowns, boost expiry and knockback', () => {
    const g = new Game(0, fresh(), defaults)
    g.advance(0.1)
    g.enemies[0].x = 2
    g.enemies[0].z = 0
    g.enemies[0].hp = 100
    g.use('pulse')
    g.use('pulse')
    expect(g.enemies[0].x).toBeGreaterThan(4)
    expect(g.stats.uses).toBe(1)
    g.use('boost')
    expect(g.boosted).toBe(true)
    g.advance(4.2)
    expect(g.boosted).toBe(false)
    g.advance(8.2)
    g.use('pulse')
    expect(g.stats.uses).toBe(3)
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
    expect(results({ ...full.stats, kills: 209 }).won).toBe(false)
  })
  it('starter can finish with tactical abilities, with no rhythm input', () => {
    const g = new Game(0, fresh(), defaults)
    for (let i = 0; i < 750 && !g.done; i++) {
      if (g.enemies.some((e) => Math.hypot(e.x, e.z) < 2.4)) g.use('pulse')
      if (g.enemies.length > 3) g.use('boost')
      g.advance(g.time + 0.1)
    }
    expect(results(g.stats).won).toBe(true)
  })
})
describe('progression', () => {
  it('charges once, recruits, benches and prevents overspending', () => {
    const s = fresh()
    expect(equip(s, 'bass')).toEqual(s)
    const paid = equip({ ...s, coins: 180 }, 'bass')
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
