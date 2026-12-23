export const roles = ['guitar', 'drums', 'keys', 'bass'] as const
export type Role = (typeof roles)[number]
export const roster = {
  guitar: { name: 'Kit', job: 'Guitarist', trait: 'Power', color: '#ffdb32' },
  drums: { name: 'Boom', job: 'Drummer', trait: 'Impact', color: '#41e7ff' },
  keys: { name: 'Pip', job: 'Keyboardist', trait: 'Healing', color: '#53f9a6' },
  bass: { name: 'Rue', job: 'Bassist', trait: 'Amplify', color: '#ef82ff' },
}
export interface Instrument {
  role: Role
  name: string
  cost: number
  description: string
  voice: 'wire' | 'wood' | 'fuzz' | 'skin' | 'kit' | 'bell' | 'low'
  power: number
  radius: number
  spread?: number
  pierce?: number
}
export const gear = {
  wire: {
    role: 'guitar',
    name: 'One-string',
    cost: 0,
    description: 'A tin and some wire. One bolt per note.',
    voice: 'wire',
    power: 14,
    radius: 8.5,
  },
  acoustic: {
    role: 'guitar',
    name: 'Sunburst acoustic',
    cost: 80,
    description: 'Fires a fan of three sound bolts.',
    voice: 'wood',
    power: 20,
    radius: 15,
    spread: 3,
  },
  electric: {
    role: 'guitar',
    name: 'Redline electric',
    cost: 340,
    description: 'Overdriven beams pierce five shadows.',
    voice: 'fuzz',
    power: 41,
    radius: 22,
    pierce: 5,
  },
  bongo: {
    role: 'drums',
    name: 'Bongo',
    cost: 100,
    description: 'Each beat pushes nearby shadows back.',
    voice: 'skin',
    power: 3,
    radius: 3.5,
  },
  kit: {
    role: 'drums',
    name: 'Pocket kit',
    cost: 210,
    description: 'Wider pulses and room-shaking crashes.',
    voice: 'kit',
    power: 7,
    radius: 4.7,
  },
  piano: {
    role: 'keys',
    name: 'Mini keys',
    cost: 150,
    description: 'Restores band health with each chime.',
    voice: 'bell',
    power: 1.6,
    radius: 4,
  },
  bass: {
    role: 'bass',
    name: 'Junkyard bass',
    cost: 180,
    description: 'Bass waves weaken armor and amplify hits.',
    voice: 'low',
    power: 0.55,
    radius: 8,
  },
} as const satisfies Record<string, Instrument>
export type Item = keyof typeof gear
export const items = Object.keys(gear) as Item[]
export const choices = (role: Role) => items.filter((id) => gear[id].role === role)
export type Band = Partial<Record<Role, Item>> & { guitar: Item }
export type Mode = 'Lead' | 'Band' | 'Stationary'
export interface Options {
  mode: Mode
  auto: boolean
  angle: number
  zoom: number
  speed: number
  density: number
  tempo: number
  quality: 'Low' | 'High'
}
export const defaults: Options = {
  mode: 'Lead',
  auto: true,
  angle: 48,
  zoom: 1,
  speed: 1,
  density: 1,
  tempo: 1,
  quality: 'High',
}
export const missions = [
  {
    name: 'Sunset Square',
    type: 'Survival',
    goal: 0,
    info: 'Keep playing until the final note.',
    pay: 80,
  },
  {
    name: 'Midnight Market',
    type: 'Extermination',
    goal: 210,
    info: 'Knock out 210 shadows and finish the song.',
    pay: 125,
  },
]
