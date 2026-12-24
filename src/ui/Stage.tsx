import { useEffect, useRef, useState } from 'react'
import {
  Pause,
  Play,
  RotateCcw,
  LogOut,
  Drum,
  Guitar,
  Heart,
  Skull,
  Smartphone,
  Music2,
} from 'lucide-react'
import { Game } from '../game/simulation'
import { Input } from '../game/input'
import { View } from '../render/view'
import { cue, Transport } from '../music/audio'
import { duration, timeLabel } from '../music/songs'
import { roles, missions, type Options } from '../game/content'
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
  const audio = useRef<Transport | null>(null),
    fps = useRef(0)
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
    const sound = (audio.current = new Transport(g.performance))
    let prev = performance.now()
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
    const interrupt = () => {
      if (!input.paused) pause.current()
    }
    window.addEventListener('pagehide', interrupt)
    hidden()
    function loop() {
      if (!input.paused) {
        const elapsed = sound.tick()
        if (elapsed >= 0) {
          g.advance(elapsed)
          g.noteIndex -= sound.release(g.noteIndex)
          for (const c of g.sounds) cue(c)
          const now = performance.now()
          fps.current = fps.current * 0.9 + 100 / Math.max(1, now - prev)
          prev = now
          g.sounds.length = 0
          view.draw()
          if (elapsed - last >= 0.05) {
            refresh(elapsed)
            last = elapsed
          }
        }
        if (g.done) {
          ended = true
          cue(results(g.stats).won ? 'win' : 'loss')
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
      window.removeEventListener('pagehide', interrupt)
      input.dispose()
      sound.stop()
      view.dispose()
    }
  }, [g])
  const { stats, song, spb, localBeat: beat } = g,
    m = missions[p.mission]
  const blasts = song.notes.filter(
    (n) =>
      n.effect === 'blast' &&
      (!n.lane || n.lane === (g.performance.choice === 'drums' ? 'break' : 'lead')),
  )
  const next = blasts.find((n) => n.beat > beat + 0.01)
  const section = song.sections.filter((s) => s.beat <= beat).at(-1)!
  const until = Math.max(0, (g.readyBeat - g.beat) * spb)
  const sound = audio.current,
    near = g.nearby
  const action = g.save.band.drums ? 'Fill' : 'Riff'
  const current = g.playingSolo ? g.performance.choice : null
  const tip = g.danger
    ? 'Dodge the red ring!'
    : near
      ? near.rift && !g.links(near)
        ? 'Link a gold amp on this line'
        : (near.rift ? 'Closing rift' : 'Linking amp') + ' · ' + Math.floor(near.charge * 100) + '%'
      : g.territory
        ? 'Gold amp → linked pink rift'
        : null
  return (
    <main className={'stage' + (g.time - g.hurt < 0.26 ? ' hurt' : '')}>
      <canvas ref={canvas} aria-label="Concert arena" />
      <div className="hud">
        <div className="vitals">
          <span>
            <Heart />
            {Math.ceil(stats.hp)}
            {g.shield > 0 && <small>+{Math.ceil(g.shield)}</small>}
            <i>
              <em style={{ width: stats.hp + '%' }} />
            </i>
          </span>
          <span>
            <Skull />
            {stats.kills}
            {g.territory ? ' · ' + g.closed + '/3 rifts' : m.goal ? ' / ' + m.goal : ''}{' '}
            <small>{p.lab ? 'Sandbox' : m.type}</small>
          </span>
        </div>
        <div className="track">
          <div>
            <Music2 />
            <strong>{song.title}</strong>
            <b>{section.name}</b>
            <time>
              {timeLabel(beat * spb)} / {timeLabel(duration(song, p.options.tempo))}
            </time>
          </div>
          <div className={'timeline' + (g.territory ? ' medley' : '')}>
            {song.sections.map((s) => (
              <span key={s.beat} className={section === s ? 'current' : ''} style={{ flex: s.length }}>
                {s.choice ? '★ ' : null}
                {s.name}
              </span>
            ))}
            <i style={{ width: (beat / song.beats) * 100 + '%' }} />
            {blasts.map((n) => (
              <em key={song.notes.indexOf(n)} style={{ left: (n.beat / song.beats) * 100 + '%' }} />
            ))}
          </div>
          <div className="upcoming">
            {tip ||
              (current
                ? current === 'guitar'
                  ? 'Kit • piercing solo'
                  : 'Boom • drum break'
                : g.fill
                  ? action + ' live!'
                  : g.decision
                    ? 'Choose a solo'
                    : next
                      ? 'Blast in ' + Math.ceil((next.beat - beat) * spb) + 's'
                      : 'Keep playing!')}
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
      {p.options.diagnostics && sound && (
        <aside className="diag">
          Bar {1 + Math.floor(beat / 4)} • {((beat % 4) + 1).toFixed(1)} • {song.bpm * p.options.tempo}{' '}
          BPM • {Math.round(fps.current)} fps
          <br />
          Played / combat / scheduled
          {roles.map((r) => (
            <div key={r}>
              {r} {sound.played[r]} / {g.counts[r]} / {sound.scheduled[r]}
            </div>
          ))}
          {sound.voices} voices • {g.bolts.length} bolts • {sound.late} late
        </aside>
      )}
      {g.territory && (
        <div className="districts">
          {['North', 'West', 'East'].map((name, i) => (
            <span key={name}>
              {name} {g.sites[i].charge === 1 ? '✓' : g.links(g.sites[i]) + '/2'}
            </span>
          ))}
        </div>
      )}
      <div className="abilities">
        {g.decision > 0 ? (
          <div className="decision">
            <strong>Solo · {Math.ceil(g.decision)}s</strong>
            {(['guitar', 'drums'] as const).map((id, i) => (
              <button
                key={id}
                aria-pressed={g.performance.choice === id}
                aria-label={i ? 'Drums' : 'Guitar'}
                className="skill"
                style={{
                  background:
                    'conic-gradient(#1b1834 ' +
                    (100 - g.decision * 10) +
                    '%, ' +
                    (i ? '#047398' : '#b64430') +
                    ' 0)',
                }}
                onPointerDown={() => g.choose(id)}
                onClick={() => {
                  g.choose(id)
                  refresh(g.time)
                }}
              >
                <kbd>{i + 1}</kbd>
                {i ? <Drum /> : <Guitar />}
                {i ? 'Drums' : 'Guitar'}
              </button>
            ))}
          </div>
        ) : (
          <button
            className={'skill ' + (until ? 'cooling' : '')}
            aria-label={action}
            disabled={!!until || current === 'drums'}
            onClick={() => {
              g.call()
              refresh(g.time)
            }}
          >
            <kbd>Q</kbd>
            {until ? <b>{until.toFixed(1)}</b> : g.save.band.drums ? <Drum /> : <Guitar />}
            <span>{g.fill ? 'LIVE' : g.performance.fillStart > g.beat ? 'Queued' : action}</span>
          </button>
        )}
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
                  {m.info}{' '}
                  {g.territory
                    ? 'Dodge red rings. Two gold amps protect their rift.'
                    : 'Kit pierces lines. Boom sweeps crowds.'}{' '}
                  Q calls a {action.toLowerCase()} through the end of the two-bar phrase.
                </p>
                {g.options.diagnostics && (
                  <details className="history">
                    <summary>Last {g.history.length} attacks</summary>
                    <table>
                      <thead>
                        <tr>
                          <th>Beat</th>
                          <th>Track</th>
                          <th>MIDI</th>
                          <th>Length</th>
                          <th>Vel.</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.history.map((n, i) => (
                          <tr key={i}>
                            <td>{n.beat.toFixed(2)}</td>
                            <td>{n.role}</td>
                            <td>{n.pitch}</td>
                            <td>{n.duration.toFixed(2)}</td>
                            <td>{Math.round(n.velocity * 100)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                )}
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
