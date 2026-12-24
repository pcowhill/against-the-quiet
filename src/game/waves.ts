export const foes = {
  imp: { hp: 14, speed: 1.95, radius: 0.46, damage: 10, color: '#ff46bd' },
  bomb: { hp: 22, speed: 3.85, radius: 0.48, damage: 19, color: '#ff704a' },
  tank: { hp: 100, speed: 1.35, radius: 0.77, damage: 15, color: '#bf89ff' },
}
export type Species = keyof typeof foes
// Beat, count, interval, repeating enemy pattern. Extra layers join on section changes.
type Wave = [number, number, number, string]
const charts: Wave[][] = [
  [
    [0, 18, 1.33, 'iiiib'],
    [24, 16, 1.5, 'iiibt'],
    [48, 28, 1.14, 'iibiiiit'],
    [80, 30, 1.06, 'ibiiti'],
    [110, 40, 0.72, 'iibiti'],
    [132, 7, 1, 'ibi'],
  ],
  [
    [0, 23, 1, 'iibti'],
    [20, 32, 0.81, 'ibiit'],
    [46, 56, 0.61, 'iibbti'],
    [80, 12, 1.3, 'titb'],
    [94, 64, 0.52, 'itiitbbt'],
    [126, 68, 0.42, 'ibtibi'],
    [144, 15, 0.72, 'ibti'],
  ],
]
const species: Record<string, Species> = { i: 'imp', b: 'bomb', t: 'tank' }
export function waves(mission: number, density: number) {
  if (mission === 0) density *= 0.82
  const list: { beat: number; kind: Species; angle: number }[] = []
  for (const [start, count, gap, pattern] of charts[mission] ?? []) {
    for (let i = 0; i < Math.round(count * density); i++) {
      const j = list.length
      list.push({
        beat: start + (i * gap) / density,
        kind: species[pattern[i % pattern.length]],
        angle: Math.floor(j / 3) * 2.4 + (j % 3) * 0.31 + 0.25,
      })
    }
  }
  return list.sort((a, b) => a.beat - b.beat)
}
