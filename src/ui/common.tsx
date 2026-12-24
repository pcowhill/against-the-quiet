import { useEffect, useState, type ReactNode } from 'react'
import {
  VolumeX,
  Volume2,
  Maximize,
  Minimize,
  Music2,
  Guitar,
  Drum,
  Piano,
  AudioLines,
  Coins,
  Users,
  SlidersHorizontal,
  ChevronRight,
  Check,
  Plus,
  ShoppingCart,
} from 'lucide-react'
import { roles, roster, choices, gear, type Role, type Options, type Item } from '../game/content'
import { locked, level, type Save } from '../game/save'
import { setMute } from '../music/audio'

export const icons = { guitar: Guitar, drums: Drum, keys: Piano, bass: AudioLines }
export function Cash({ value }: { value: number }) {
  return (
    <span className="cash">
      <Coins />
      {value}
    </span>
  )
}
export function Utility({
  mute,
  toggle,
  children,
}: {
  mute: boolean
  toggle: () => void
  children?: ReactNode
}) {
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const change = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  const audio = mute ? 'Enable sound' : 'Mute sound'
  const screen = full ? 'Exit fullscreen' : 'Fullscreen'
  return (
    <div className="utils">
      <button
        className="icon"
        aria-label={audio}
        title={audio}
        onClick={() => {
          setMute(!mute)
          toggle()
        }}
      >
        {mute ? <VolumeX /> : <Volume2 />}
      </button>
      {document.fullscreenEnabled && (
        <button
          className="icon"
          aria-label={screen}
          title={screen}
          onClick={() =>
            void (
              full ? document.exitFullscreen() : document.documentElement.requestFullscreen()
            ).catch(() => {})
          }
        >
          {full ? <Minimize /> : <Maximize />}
        </button>
      )}
      {children}
    </div>
  )
}
export function Lineup({ save, open }: { save: Save; open: () => void }) {
  return (
    <button className="lineup block" onClick={open}>
      <strong>
        <Users /> Your band
      </strong>
      <span className="picks">
        {roles.map((r) => {
          const Icon = icons[r],
            id = save.band[r]
          return (
            <span
              key={r}
              style={{ color: id ? roster[r].color : undefined }}
              title={id ? gear[id].name : roster[r].job}
            >
              {id ? <Icon /> : <Plus />}
            </span>
          )
        })}
      </span>
      <ChevronRight />
    </button>
  )
}
export function Shop({
  save,
  onEquip,
  free,
}: {
  save: Save
  onEquip: (id: Item) => void
  free: boolean
}) {
  return (
    <div className="shop">
      {roles.map((r) => (
        <Musician key={r} role={r} save={save} pick={onEquip} free={free} />
      ))}
    </div>
  )
}
function Musician({
  role,
  save,
  pick,
  free,
}: {
  role: Role
  save: Save
  pick: (id: Item) => void
  free: boolean
}) {
  const m = roster[role],
    Icon = icons[role],
    xp = save.xp[role],
    lv = level(xp)
  const recruited = save.owned.some((id) => gear[id].role === role)
  return (
    <section className="block musician">
      <div className="person">
        <Icon style={{ color: m.color }} />
        <div>
          <h3>
            {m.name} <small>{m.job}</small>
          </h3>
          {recruited ? (
            <p>
              <progress max={100} value={lv === 5 ? 100 : xp % 100} /> {m.trait} Lv. {lv} (+
              {(lv - 1) * 15}%) · {lv === 5 ? 'MAX' : (xp % 100) + ' / 100 XP'}
            </p>
          ) : (
            <p>Recruit with first instrument</p>
          )}
        </div>
      </div>
      {choices(role).map((id) => {
        const item = gear[id],
          owned = save.owned.includes(id),
          active = id === save.band[role]
        return (
          <div key={id} className="gear">
            <div>
              <b>{item.name}</b>
              <div className="tag">
                Tier {item.tier} · {item.family} ·{' '}
                {role === 'bass' ? '+' + Math.round(item.power * 100) + '%' : item.power}{' '}
                {role === 'keys'
                  ? id === 'shield'
                    ? 'shield'
                    : 'HP'
                  : role === 'bass'
                    ? 'amplify'
                    : 'damage'}{' '}
                {save.band[role] && !active
                  ? '(vs ' +
                    (role === 'bass'
                      ? Math.round(gear[save.band[role]!].power * 100) + '%'
                      : gear[save.band[role]!].power) +
                    ')'
                  : ''}
                {role !== 'keys' && ' · ' + item.radius + ' reach'}
              </div>
              <p>{item.description}</p>
            </div>
            <button
              className={active ? 'active' : owned ? '' : 'buy'}
              disabled={
                (!free && !owned && (item.cost > save.coins || locked(save, id))) ||
                (active && role === 'guitar')
              }
              onClick={() => pick(id)}
            >
              {!owned && locked(save, id) ? (
                'Clear #2'
              ) : active ? (
                <>
                  <Check />
                  {role === 'guitar' ? 'Equipped' : 'Remove'}
                </>
              ) : owned || free ? (
                'Equip'
              ) : (
                <>
                  <ShoppingCart />
                  {item.cost}
                </>
              )}
            </button>
          </div>
        )
      })}
    </section>
  )
}
export function Config({
  o,
  change,
  lab = false,
  compact = false,
}: {
  o: Options
  change: (v: Partial<Options>) => void
  lab?: boolean
  compact?: boolean
}) {
  function slider(
    k: 'angle' | 'zoom' | 'density' | 'strength' | 'speed',
    title: string,
    min: number,
    max: number,
    step: number,
  ) {
    return (
      <label>
        {title}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={o[k]}
          onChange={(e) => change({ [k]: Number(e.target.value) })}
        />
        <b>
          {o[k]}
          {k === 'angle' ? '°' : '×'}
        </b>
      </label>
    )
  }
  return (
    <div className="block config">
      <h3>
        <SlidersHorizontal /> Controls
      </h3>
      <div className="segment">
        {(['Lead', 'Band', 'Stationary'] as const).map((mode) => (
          <button
            key={mode}
            className={mode === o.mode ? 'selected' : ''}
            onClick={() => change({ mode })}
          >
            {mode}
          </button>
        ))}
      </div>
      <p>
        {
          {
            Lead: 'Move Kit alone. The crew holds center stage.',
            Band: 'Move everyone together in formation.',
            Stationary: 'Hold your ground. Aim and call fills.',
          }[o.mode]
        }
      </p>
      <label>
        Auto-target
        <button
          role="switch"
          aria-checked={o.auto}
          className={o.auto ? 'on' : ''}
          onClick={() => change({ auto: !o.auto })}
        >
          {o.auto ? 'On' : 'Off'}
        </button>
      </label>
      {!compact && (
        <>
          {slider('angle', 'Camera angle', 32, 76, 1)}
          {slider('zoom', 'Zoom', 0.85, 1.65, 0.05)}
          <label>
            Graphics
            <select
              value={o.quality}
              onChange={(e) => change({ quality: e.target.value as Options['quality'] })}
            >
              <option>High</option>
              <option>Low</option>
            </select>
          </label>
        </>
      )}
      {lab && (
        <>
          <h3>
            <Music2 /> Tempo
          </h3>
          <div className="segment">
            {[1, 1.25, 1.5, 2].map((n) => (
              <button
                className={o.tempo === n ? 'selected' : ''}
                key={n}
                onClick={() => change({ tempo: n })}
              >
                {n}×
              </button>
            ))}
          </div>
          {slider('density', 'Enemy density', 0.5, 2, 0.25)}
          {slider('strength', 'Enemy strength', 0.5, 2, 0.25)}
          {(['invincible', 'diagnostics'] as const).map((k) => (
            <label key={k}>
              {k === 'invincible' ? 'Invincible' : 'Sync diagnostics'}
              <button
                role="switch"
                aria-checked={o[k]}
                className={o[k] ? 'on' : ''}
                onClick={() => change({ [k]: !o[k] })}
              >
                {o[k] ? 'On' : 'Off'}
              </button>
            </label>
          ))}
          {slider('speed', 'Move speed', 0.5, 2, 0.25)}
        </>
      )}
    </div>
  )
}
