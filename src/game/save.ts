import { gear, items, roles, missions, type Item, type Band, type Role } from './content'
export interface Save {
  coins: number
  owned: Item[]
  band: Band
  xp: Record<Role, number>
  best: string[]
  stamps: string[]
}
export const fresh = (): Save => ({
  coins: 0,
  owned: ['wire'],
  band: { guitar: 'wire' },
  xp: { guitar: 0, drums: 0, bass: 0, keys: 0 },
  best: missions.map(() => ''),
  stamps: [],
})
export const grant = (): Save => ({
  ...fresh(),
  best: ['S', 'S', 'S'],
  coins: 999,
  owned: [...items],
  xp: { guitar: 500, keys: 500, bass: 500, drums: 500 },
  band: { guitar: 'electric', drums: 'kit', keys: 'piano', bass: 'bass' },
})
export const key = 'against-the-quiet.' + (import.meta.env.VITE_ARCHIVE || 'v2')
const number = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0)
export function readSave(storage?: Pick<Storage, 'getItem'>): Save {
  const s = fresh()
  try {
    const data = JSON.parse((storage ?? localStorage).getItem(key) ?? '{}')
    if (Array.isArray(data.stamps))
      s.stamps = data.stamps.filter((v: unknown) => typeof v === 'string' && /^[0-2]-[0-2]$/.test(v))
    s.coins = number(data.coins)
    if (Array.isArray(data.owned)) s.owned = items.filter((i) => i === 'wire' || data.owned.includes(i))
    for (const role of roles) {
      s.xp[role] = number(data.xp?.[role])
      const item: Item = data.band?.[role]
      if (s.owned.includes(item) && gear[item].role === role) s.band[role] = item
    }
    s.best = missions.map((_, i) => (['C', 'B', 'A', 'S'].includes(data.best?.[i]) ? data.best[i] : ''))
  } catch {
    return fresh()
  }
  return s
}
export function persist(s: Save, storage?: Pick<Storage, 'setItem'>) {
  try {
    ;(storage ?? localStorage).setItem(key, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
export function equip(save: Save, id: Item) {
  const { role, cost } = gear[id],
    owned = save.owned.includes(id)
  if (!owned && (cost > save.coins || locked(save, id))) return save
  const band = { ...save.band, [role]: id }
  if (save.band[role] === id && role !== 'guitar') delete band[role]
  return {
    ...save,
    band,
    coins: save.coins - (owned ? 0 : cost),
    owned: owned ? save.owned : [...save.owned, id],
  }
}
export const level = (xp: number) => Math.min(5, 1 + Math.floor(xp / 100))
export interface Stats {
  mission: number
  hp: number
  progress: number
  kills: number
  damage: number
  hits: number
  uses: number
  solo?: 'guitar' | 'drums'
  amps?: number
  first?: number
  stamps?: string[]
  levels?: Role[]
}
export function results(s: Stats) {
  const m = missions[s.mission],
    won = s.hp > 0 && s.progress >= 1 && s.kills >= m.goal
  const rank = !won
    ? 'D'
    : s.hits === 0 && s.kills >= (s.mission ? 235 : 110)
      ? 'S'
      : s.hp >= 75
        ? 'A'
        : s.hp >= 40
          ? 'B'
          : 'C'
  return {
    rank,
    won,
    coins: won ? m.pay : Math.floor(m.pay * 0.55 * s.progress),
    xp: won ? 55 : Math.floor(35 * s.progress),
  }
}
export function settle(save: Save, stats: Stats) {
  const { rank, coins, xp } = results(stats),
    next = structuredClone(save)
  next.coins += coins
  const earned = awards(save, stats)
  next.stamps.push(...earned)
  next.coins += earned.length * bonus
  for (const r of roles) if (next.band[r]) next.xp[r] += xp
  if ('DCBAS'.indexOf(rank) > 'DCBAS'.indexOf(next.best[stats.mission] || 'D'))
    next.best[stats.mission] = rank
  return next
}
export const bonus = 30
export const locked = (s: Save, id: Item) => gear[id].tier >= 3 && !s.best[1]
export function requirement(s: Save, m: number) {
  if (m && !s.best[m - 1]) return 'Clear ' + missions[m - 1].name + ' first'
  if (m && gear[s.band.guitar].tier < 2) return 'Equip a Tier 2+ guitar'
  if (m && !s.band.drums) return 'Recruit and equip Boom on drums'
  if (m === 2 && !s.band.bass) return 'Equip Rue on bass to link the amps'
  return ''
}
export function awards(s: Save, t: Stats) {
  if (!results(t).won) return []
  const b = s.band
  return [
    [b.guitar === 'wire', !t.hits, Object.keys(b).length === 4],
    [
      t.solo === 'guitar' && t.kills >= 215,
      t.solo === 'drums' && t.kills >= 215,
      Object.keys(b).length === 2,
    ],
    [t.amps === 6, t.first === 0, !b.keys],
  ][t.mission].flatMap((yes, i) => {
    const id = t.mission + '-' + i
    return yes && !s.stamps.includes(id) ? [id] : []
  })
}
