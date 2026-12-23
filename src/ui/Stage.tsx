import { useEffect, useRef, useState } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  LogOut,
  Radio,
  Zap,
  Heart,
  Skull,
  Smartphone,
  Music2,
} from 'lucide-react'
import { Game, type Ability } from '../game/simulation'
import { Input } from '../game/input'
import { View } from '../render/view'
import { Transport } from '../music/audio'
import { duration, timeLabel } from '../music/songs'
import { missions, type Options } from '../game/content'
import { results, type Stats, type Save } from '../game/save'
import { Utility } from './common'

interface Props {
  mission: number
  save: Save
  options: Options
  lab: boolean
  mute: boolean
  toggle: () => void
  finish: (s: Stats) => void
  restart: () => void
  exit: () => void
}
export function Stage(p: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    stick = useRef<HTMLDivElement>(null)
  const [g] = useState(() => new Game(p.mission, p.save, p.options))
  const [paused, setPaused] = useState(false),
    [error, setError] = useState(false)
  const pause = useRef(() => {})
  const [, refresh] = useState(0)
  useEffect(() => {
    const el = canvas.current!
    let view: View
    try {
      view = new View(el, g)
      view.draw()
    } catch (err) {
      console.error(err)
      setError(true)
      return
    }
    const sound = new Transport(g.song, g.save.band, g.options.tempo)
    const input = new Input(
      g,
      el,
      stick.current!,
      (x, y) => view.point(x, y),
      () => pause.current(),
    )
    let frame = 0,
      last = -1,
      ended = false
    pause.current = () => {
      if (ended) return
      input.reset()
      input.paused = !input.paused
      setPaused(input.paused)
      if (input.paused) sound.pause()
      else sound.resume()
    }
    const hidden = () => {
      if (document.hidden && !input.paused) pause.current()
    }
    document.addEventListener('visibilitychange', hidden)
    function loop() {
      if (!input.paused) {
        const elapsed = sound.tick()
        if (elapsed >= 0) {
          g.advance(elapsed)
          for (const cue of g.sounds) sound.cue(cue)
          g.sounds.length = 0
          view.draw()
          if (elapsed - last >= 0.05) {
            refresh(elapsed)
            last = elapsed
          }
        }
        if (g.done) {
          ended = true
          sound.cue(results(g.stats).won ? 'win' : 'loss')
          p.finish({ ...g.stats })
          return
        }
      }
      frame = requestAnimationFrame(loop)
    }
    loop()
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', hidden)
      input.dispose()
      sound.stop()
      view.dispose()
    }
  }, [g])
  const { stats, song, spb, beat } = g,
    m = missions[p.mission]
  const next = song.notes.find((n) => n.effect === 'blast' && n.beat > beat + 0.01)
  const section = song.sections.filter((s) => s.beat <= beat).at(-1)!
  function ability(id: Ability, label: string, key: string) {
    const delay = Math.max(0, g.ready[id] - g.time)
    return (
      <button
        className={'skill ' + id + (delay ? ' cooling' : '')}
        aria-label={label}
        onPointerDown={(e) => {
          e.preventDefault()
          g.use(id)
        }}
        onClick={(e) => {
          if (e.detail === 0) g.use(id)
        }}
      >
        <kbd>{key}</kbd>
        {delay ? <b>{delay.toFixed(1)}</b> : id === 'pulse' ? <Radio /> : <Zap />}
        <span>{label}</span>
      </button>
    )
  }
  return (
    <main className={'stage' + (g.time - g.hurt < 0.26 ? ' hurt' : '')}>
      <canvas ref={canvas} aria-label="Concert arena" />
      <div className="hud">
        <div className="vitals">
          <span>
            <Heart />
            {Math.ceil(stats.hp)}
            <i>
              <em style={{ width: stats.hp + '%' }} />
            </i>
          </span>
          <span>
            <Skull />
            {stats.kills}
            {m.goal ? ' / ' + m.goal : ''} <small>{p.lab ? 'Sandbox' : m.type}</small>
          </span>
        </div>
        <div className="track">
          <div>
            <Music2 />
            <strong>{song.title}</strong>
            <b>{section.name}</b>
            <time>
              {timeLabel(g.time)} / {timeLabel(duration(song, p.options.tempo))}
            </time>
          </div>
          <div className="timeline">
            {song.sections.map((s) => (
              <span key={s.beat} className={section === s ? 'current' : ''} style={{ flex: s.length }}>
                {s.name}
              </span>
            ))}
            <i style={{ width: stats.progress * 100 + '%' }} />
            {song.notes
              .filter((n) => n.effect === 'blast')
              .map((n) => (
                <em key={n.beat} style={{ left: (n.beat / song.beats) * 100 + '%' }} />
              ))}
          </div>
          <div className="upcoming">
            {g.boosted ? (
              <>
                <Zap /> Overdrive!
              </>
            ) : next ? (
              <>
                <Zap /> Power chord in {Math.ceil((next.beat - beat) * spb)}s
              </>
            ) : (
              'Final chord!'
            )}
          </div>
        </div>
        <Utility mute={p.mute} toggle={p.toggle}>
          <button aria-label="Pause" className="icon" onClick={() => pause.current()}>
            <Pause />
          </button>
        </Utility>
      </div>
      <div className="stick" ref={stick} hidden={p.options.mode === 'Stationary'}>
        <i />
      </div>
      <div className="abilities">
        {ability('pulse', 'Shockwave', 'Q')}
        {ability('boost', 'Overdrive', 'E')}
      </div>
      {g.time < 3 && !paused && (
        <div className="intro">
          {m.info}
          <small>
            {p.options.auto ? 'Notes fire automatically' : 'Point or drag to aim'} ·{' '}
            {p.options.mode === 'Stationary' ? 'Stationary' : 'WASD or joystick to move'}
          </small>
        </div>
      )}
      {(paused || error) && (
        <div className="veil">
          <div className="pauseBox block">
            <h2>{error ? 'WebGL unavailable' : 'Paused'}</h2>
            {error ? (
              <p>Enable WebGL 2 or try a different browser.</p>
            ) : (
              <>
                <p>
                  {m.info} Shockwave clears the area around Kit. Overdrive doubles power and adds shots
                  for 4 seconds.
                </p>
                <button className="primary" onClick={() => pause.current()}>
                  <Play />
                  Resume
                </button>
                <button onClick={p.restart}>
                  <RotateCcw />
                  Restart
                </button>
              </>
            )}
            <button onClick={p.exit}>
              <LogOut />
              Leave gig
            </button>
          </div>
        </div>
      )}
      <div className="rotate">
        <Smartphone /> Rotate for the best view
      </div>
    </main>
  )
}
