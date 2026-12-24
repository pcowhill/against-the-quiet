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
  tier: number
  family: string
  voice: 'steel' | 'clean' | 'drive' | 'drums' | 'piano' | 'tines' | 'finger' | 'slap'
  power: number
  radius: number
  spread?: number
  pierce?: number
}
export const gear = {
  wire: {
    role: 'guitar',
    name: 'Tin Can One-string',
    cost: 0,
    description: 'One wire, one bolt. Call a riff to play the fast part.',
    voice: 'steel',
    tier: 1,
    family: 'Homemade',
    power: 19,
    radius: 9,
  },
  acoustic: {
    role: 'guitar',
    name: 'Sunburst Acoustic',
    cost: 70,
    description: 'Plays the whole lead in a wide three-way fan.',
    voice: 'steel',
    tier: 2,
    family: 'Acoustic',
    power: 21,
    radius: 14,
    spread: 3,
  },
  tele: {
    role: 'guitar',
    name: 'Needle & Thread',
    cost: 75,
    description: 'Bright, clean shots thread through three shadows.',
    voice: 'clean',
    tier: 2,
    family: 'Electric',
    power: 32,
    radius: 19,
    pierce: 3,
  },
  electric: {
    role: 'guitar',
    name: 'Redline Electric',
    cost: 185,
    description: 'Fuzz, five-deep piercing and full chord voicings.',
    voice: 'drive',
    tier: 3,
    family: 'Electric',
    power: 48,
    radius: 22,
    pierce: 5,
  },
  bongo: {
    role: 'drums',
    name: 'Bucket Brigade',
    cost: 65,
    description: 'Paired hand drums. Big shoves, light damage.',
    voice: 'drums',
    family: 'Hand',
    tier: 1,
    power: 4,
    radius: 4.6,
  },
  kit: {
    role: 'drums',
    name: 'Thunder Lunchbox',
    cost: 150,
    description: 'A full kit. Hard hits and double-radius crashes.',
    voice: 'drums',
    family: 'Rock',
    tier: 3,
    power: 10,
    radius: 5,
  },
  piano: {
    role: 'keys',
    name: 'First Aid Piano',
    cost: 115,
    description: 'Each key restores shared health immediately.',
    voice: 'piano',
    tier: 2,
    family: 'Grand',
    power: 4,
    radius: 4,
  },
  shield: {
    role: 'keys',
    name: 'Bubble Wrap Mk II',
    cost: 125,
    description: 'Warm tines bank protection up to 30. No healing.',
    voice: 'tines',
    tier: 2,
    family: 'Electric',
    power: 5,
    radius: 4,
  },
  bass: {
    role: 'bass',
    name: 'Junkyard Velvet',
    cost: 90,
    description: 'Wide slow waves strip armor and amplify hits.',
    voice: 'finger',
    tier: 2,
    family: 'Finger',
    power: 0.48,
    radius: 10,
  },
  slap: {
    role: 'bass',
    name: 'Rue’s Rude Awakening',
    cost: 110,
    description: 'Narrow slap waves stun targets and hit harder.',
    voice: 'slap',
    tier: 2,
    family: 'Slap',
    power: 0.86,
    radius: 13,
  },
} as const satisfies Record<string, Instrument>
export type Item = keyof typeof gear
export const items = Object.keys(gear) as Item[]
export const choices = (role: Role) => items.filter((id) => gear[id].role === role)
export type Band = Partial<Record<Role, Item>> & { guitar: Item }
export type Mode = 'Lead' | 'Band' | 'Stationary'
export type Solo = 'guitar' | 'drums'
export interface Options {
  mode: Mode
  auto: boolean
  angle: number
  zoom: number
  speed: number
  density: number
  tempo: number
  quality: 'Low' | 'High'
  strength: number
  invincible: boolean
  diagnostics: boolean
  practice: number
  arrangement: 'Auto' | 'Simple' | 'Full'
  solo: Solo
  local: boolean
}
export const defaults: Options = {
  mode: 'Band',
  auto: true,
  angle: 48,
  zoom: 1,
  speed: 1,
  density: 1,
  tempo: 1,
  quality: 'High',
  strength: 1,
  invincible: false,
  diagnostics: false,
  practice: -1,
  arrangement: 'Auto',
  solo: 'guitar',
  local: false,
}
export const missions = [
  {
    name: 'Sunset Square',
    type: 'Survival',
    goal: 0,
    info: 'Survive the song. Call a riff when the crowd closes in.',
    pay: 115,
    bonus: ['Finish with the one-string', 'Finish without a scratch', 'Bring all four musicians'],
  },
  {
    name: 'Midnight Market',
    type: 'Showdown',
    goal: 205,
    info: 'Get 205 KOs and survive. Choose a solo before the finale.',
    pay: 170,
    bonus: ['Kit solo • 215 KOs', 'Boom solo • 215 KOs', 'Finish as a duo'],
  },
  {
    name: 'Take Back the Block',
    type: 'Territory',
    goal: 0,
    info: 'Stand in gold circles to link amps. Hold each pink rift with a nearby amp online.',
    pay: 235,
    bonus: ['Connect all six amps', 'Close the north rift first', 'Finish without keys'],
  },
]
