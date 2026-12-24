import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Settings,
  Gamepad2,
  ChevronRight,
  Play,
  Guitar,
  FlaskConical,
  ArrowLeft,
  Music2,
  Clock,
  Check,
  Users,
  RotateCcw,
  MapPin,
  Trophy,
  Zap,
  Radio,
  Crosshair,
  Move,
  Star,
  Sunset,
  MoonStar,
} from 'lucide-react'
import { Editor } from './ui/Editor'
import { roles, roster, gear, defaults, missions, type Item, type Options } from './game/content'
import {
  readSave,
  requirement,
  awards,
  bonus,
  level,
  persist,
  settle,
  fresh,
  grant,
  equip,
  results,
  type Stats,
  type Save,
} from './game/save'
import { unlock, cue } from './music/audio'
import { localSong, duration, songs, timeLabel } from './music/songs'
import { Config, Lineup, Shop, Utility, Cash } from './ui/common'
import { Stage } from './ui/Stage'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-800.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './style.css'

const headings = {
  editor: 'Score studio',
  missions: 'Select gig',
  shop: 'Band & shop',
  sandbox: 'Sandbox',
  settings: 'Settings',
  help: 'Controls',
  loadout: 'Sandbox band',
  results: 'Gig results',
}
type Screen = keyof typeof headings | 'home' | 'stage'
function App() {
  const [screen, show] = useState<Screen>('home')
  const [returnTo, setReturn] = useState<Screen>('home')
  const [save, setSave] = useState(() => readSave())
  const [testBand, setTestBand] = useState<Save>(() => ({
    ...grant(),
    xp: fresh().xp,
    band: grant().band,
  }))
  const [saved, setSaved] = useState(true)
  const [normal, setNormal] = useState<Options>(() => ({
    ...defaults,
    quality: matchMedia('(pointer:coarse)').matches ? 'Low' : 'High',
  }))
  const [sandbox, setSandbox] = useState<Options>(normal)
  const [mission, select] = useState(0)
  const [lab, setLab] = useState(false),
    [mute, setMute] = useState(false)
  const [session, start] = useState(0),
    [stats, setStats] = useState<Stats>()
  const [editorDirty, dirty] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, message] = useState('')
  const band = lab ? testBand : save,
    o = lab ? sandbox : normal
  const gate = lab
    ? ''
    : requirement(save, mission) ||
      (mission === 2 && o.mode === 'Stationary' ? 'Switch to Band or Lead to move' : '')
  const utility = { mute, toggle: () => setMute(!mute) }
  function change(v: Partial<Options>) {
    ;(lab ? setSandbox : setNormal)((prev) => ({ ...prev, ...v }))
  }
  function update(s: Save) {
    setSaved(persist(s))
    setSave(s)
  }
  function openShop() {
    setReturn(screen)
    show(lab ? 'loadout' : 'shop')
  }
  function buy(id: Item) {
    if (lab) setTestBand(equip(testBand, id))
    else {
      const next = equip(save, id)
      if (next.coins < save.coins) {
        message(gear[id].name + ' equipped!')
        window.setTimeout(() => message(''), 1800)
        void unlock(mute, next.band)
          .then(() => cue('buy'))
          .catch(() => {})
      }
      update(next)
    }
  }
  function back() {
    message('')
    if (screen === 'editor') {
      if (!editorDirty || confirm('Leave without saving edits?')) {
        dirty(false)
        show('sandbox')
      }
    } else if (screen === 'shop' || screen === 'loadout') show(returnTo)
    else if (screen === 'results') show(lab ? 'sandbox' : 'missions')
    else {
      setLab(false)
      show('home')
    }
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!loading && e.key === 'Escape' && screen !== 'stage') back()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  async function play() {
    if (loading || gate) return
    setLoading(true)
    try {
      await unlock(mute, band.band)
    } catch {
      message('Audio could not start. Allow audio in this browser and try again.')
      return
    } finally {
      setLoading(false)
    }
    message('')
    start((n) => n + 1)
    show('stage')
  }
  function finish(s: Stats) {
    if (!lab) {
      const next = settle(save, s)
      s.stamps = awards(save, s)
      s.levels = roles.filter((r) => level(save.xp[r]) < level(next.xp[r]))
      if (s.levels.length) cue('buy')
      update(next)
    }
    setStats(s)
    show('results')
  }
  function resetLab() {
    setTestBand({ ...grant(), xp: fresh().xp })
    select(0)
    setSandbox({ ...defaults, quality: normal.quality })
  }
  if (screen === 'stage')
    return (
      <Stage
        key={session}
        {...utility}
        options={o}
        mission={mission}
        lab={lab}
        save={band}
        restart={play}
        exit={() => show(lab ? 'sandbox' : 'missions')}
        finish={finish}
      />
    )
  const report = stats && results(stats)
  return (
    <div className={'app ' + (screen === 'shop' ? 'store' : screen)}>
      {screen === 'home' ? (
        <>
          <div className="corner">
            <Utility {...utility}>
              <button
                className="icon"
                aria-label="Settings"
                title="Settings"
                onClick={() => show('settings')}
              >
                <Settings />
              </button>
            </Utility>
          </div>
          <main className="start">
            <h1>
              <img src="./title.webp" alt="Against the Quiet" draggable="false" />
            </h1>
            <nav aria-label="Main menu">
              <button className="menu mainPlay" onClick={() => show('missions')}>
                <Play fill="currentColor" />
                Play
                <ChevronRight />
              </button>
              <button className="menu bandBtn" onClick={openShop}>
                <Guitar />
                Band & shop
                <ChevronRight />
              </button>
              <button
                className="menu labBtn"
                onClick={() => {
                  setLab(true)
                  show('sandbox')
                }}
              >
                <FlaskConical />
                Sandbox
                <ChevronRight />
              </button>
            </nav>
          </main>
          <button className="controlsLink" onClick={() => show('help')}>
            <Gamepad2 />
            Controls
          </button>
          <a className="version" href={import.meta.env.VITE_ARCHIVE ? '../' : './prototypes/'}>
            Prototype 02 · Gallery ↗
          </a>
        </>
      ) : (
        <div className="overlay">
          {loading && (
            <div className="veil" role="status">
              <h2>Tuning up…</h2>
            </div>
          )}
          <header>
            <button className="icon" aria-label="Back" title="Back" onClick={back}>
              <ArrowLeft />
            </button>
            <h2>{headings[screen]}</h2>
            {lab ? <strong className="labLabel">No rewards</strong> : <Cash value={save.coins} />}
            <Utility {...utility} />
          </header>
          <main key={screen} className="content">
            {screen === 'editor' && (
              <Editor
                onDirty={dirty}
                initial={mission}
                mute={mute}
                useSong={(i) => {
                  dirty(false)
                  select(i)
                  change({ local: true, practice: -1 })
                  show('sandbox')
                }}
              />
            )}
            {(screen === 'missions' || screen === 'sandbox') && (
              <div className="columns">
                <div className="gigs">
                  {missions.map((m, i) => {
                    const song = songs[i],
                      best = save.best[i]
                    return (
                      <button
                        key={i}
                        style={{
                          backgroundImage:
                            'linear-gradient(92deg,#151332 0%,#151332ed 35%,#15133242),url(./venues.webp)',
                          backgroundPosition: 'center,right ' + i * 50 + '%',
                        }}
                        className={'gig block ' + (i ? 'night ' : '') + (i === mission ? 'chosen' : '')}
                        onClick={() => {
                          select(i)
                          change({ practice: -1 })
                        }}
                        aria-pressed={i === mission}
                      >
                        <span className="gigLabel">
                          {i ? <MoonStar /> : <Sunset />} 0{i + 1} / {m.type}
                          {best && !lab && (
                            <b>
                              <Trophy />
                              {best}
                            </b>
                          )}
                          {i === mission && <Check />}
                        </span>
                        <h3>{m.name}</h3>
                        <p>{m.info}</p>
                        <span className="meta">
                          <Music2 />
                          {song.title}
                          <Clock />
                          {i === 2 ? 'Loop' : timeLabel(duration(song, o.tempo))}
                          {!lab && <Cash value={m.pay} />}
                        </span>
                      </button>
                    )
                  })}
                  <Lineup save={band} open={openShop} />
                </div>
                <div className="options">
                  {lab ? (
                    <div className="block labtools">
                      <button className="studioBtn" onClick={() => show('editor')}>
                        <Music2 /> Music editor
                      </button>
                      <p>All gear unlocked • No permanent changes</p>
                      <label>
                        Score
                        <select
                          value={o.local ? 'Local' : 'Built-in'}
                          onChange={(e) => change({ local: e.target.value === 'Local' })}
                        >
                          <option>Built-in</option>
                          <option>Local</option>
                        </select>
                      </label>
                      {o.local && (
                        <p>
                          {localSong(mission) === songs[mission]
                            ? 'No edits yet • using original'
                            : 'Playing local variation'}
                        </p>
                      )}
                      <label>
                        Practice
                        <select
                          value={o.practice}
                          onChange={(e) => change({ practice: +e.target.value })}
                        >
                          <option value={-1}>Whole gig</option>
                          {songs[mission].sections.map((s, i) => (
                            <option key={i} value={i}>
                              {i + 1} · {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Guitar
                        <select
                          value={o.arrangement}
                          onChange={(e) =>
                            change({ arrangement: e.target.value as Options['arrangement'] })
                          }
                        >
                          <option>Auto</option>
                          <option>Simple</option>
                          <option>Full</option>
                        </select>
                      </label>
                      <label>
                        Solo
                        <select
                          value={o.solo}
                          onChange={(e) => change({ solo: e.target.value as Options['solo'] })}
                        >
                          <option value="guitar">Kit</option>
                          <option value="drums">Boom</option>
                        </select>
                      </label>
                      <button onClick={resetLab}>
                        <RotateCcw />
                        Reset sandbox
                      </button>
                      <details>
                        <summary>Inspect regular save</summary>
                        {save.coins} coins · {save.owned.length} items · {save.stamps.length} stamps
                        {roles.map((r) => (
                          <p key={r}>
                            {roster[r].name} · {save.xp[r]} XP
                          </p>
                        ))}
                      </details>
                    </div>
                  ) : (
                    <div className="block hint">
                      <h3>
                        <Trophy /> Gig stamps
                      </h3>
                      <p>Clear the gig to earn {bonus} coins per new stamp.</p>
                      {missions[mission].bonus.map((v, i) => (
                        <p key={v} className="stamp">
                          {save.stamps.includes(mission + '-' + i) ? '★' : '☆'} {v}
                        </p>
                      ))}
                      <p>
                        {
                          [
                            'Stay near center. Call a riff just before the crowd reaches you.',
                            'Kit pierces lines of brutes. Boom clears a wide circle.',
                            'Follow each cable. Two amps on one rift stop its red rings and shorten the hold.',
                          ][mission]
                        }
                      </p>
                      <button className="text" onClick={openShop}>
                        <Guitar /> Change band <ChevronRight />
                      </button>
                    </div>
                  )}
                  <Config o={o} change={change} compact={!lab} lab={lab} />
                </div>
              </div>
            )}
            {(screen === 'shop' || screen === 'loadout') && (
              <Shop save={band} onEquip={buy} free={lab} />
            )}
            {screen === 'settings' && (
              <div className="single">
                <Config o={normal} change={change} />
                <button onClick={() => setNormal(defaults)}>
                  <RotateCcw />
                  Restore defaults
                </button>
              </div>
            )}
            {screen === 'help' && (
              <div className="block help single">
                <h3>
                  <Music2 />
                  Every note is an attack
                </h3>
                <p>
                  Stay alive until the last note. Your band plays automatically. No tapping to the beat
                  required.
                </p>
                <h3>
                  <Move />
                  Move
                </h3>
                <p>
                  Use WASD, arrow keys or the left thumbstick. All enemies chase Kit, the guitarist.
                </p>
                <h3>
                  <Crosshair />
                  Aim
                </h3>
                <p>
                  Auto-target favors nearby threats. Hold and drag to override it. With auto-target off,
                  point or drag to steer.
                </p>
                <h3>
                  <Radio />
                  Lead the band · Q or Space
                </h3>
                <p>
                  Call a drum fill on the next available beat. Without Boom, Kit opens up a riff. Both
                  last to the end of the two-bar phrase. Call early for more notes. Recharge takes 16
                  beats.
                </p>
                <h3>
                  <Zap /> Solo · 1 or 2
                </h3>
                <p>
                  Pick Kit for piercing bolts or Boom for wide pulses during the countdown. Tap either
                  circle to change your mind. Escape pauses.
                </p>
                <h3>Take Back the Block</h3>
                <p>
                  Hold gold amps to activate them. Follow a lit cable to a pink rift and hold it until
                  closed. Dodge red rings. Double links shorten the hold and stop hazards there.
                </p>
              </div>
            )}
            {screen === 'results' && stats && report && (
              <div className="single block report">
                <div className="rank">{report.rank}</div>
                <h2>
                  {report.won ? 'Crowd goes wild!' : stats.hp <= 0 ? 'Lights out!' : 'Target missed'}
                </h2>
                <p>
                  {missions[mission].name} · {songs[mission].title}
                </p>
                <div className="numbers">
                  {[
                    [stats.kills, 'KOs'],
                    [Math.round(stats.damage), 'Damage'],
                    [stats.hits, 'Hits taken'],
                    [stats.uses, 'Calls'],
                    [Math.floor(stats.progress * 100) + '%', 'Goal'],
                  ].map(([v, k]) => (
                    <div key={k}>
                      <b>{v}</b>
                      <p>{k}</p>
                    </div>
                  ))}
                </div>
                {lab ? (
                  <p>Sandbox • No permanent rewards</p>
                ) : (
                  <div className="rewards">
                    <Cash value={report.coins + (stats.stamps?.length ?? 0) * bonus} />
                    <Star />+{report.xp} XP per player
                  </div>
                )}
                <div className="earned">
                  {stats.stamps?.map((id) => (
                    <p key={id}>
                      ★ {missions[mission].bonus[+id.at(-1)!]} +{bonus}
                    </p>
                  ))}
                  {stats.levels?.map((r) => (
                    <p key={r}>
                      {roster[r].name} reached Lv. {level(save.xp[r])} • +15% {roster[r].trait}
                    </p>
                  ))}
                  {gate && <p>{gate}</p>}
                </div>
                <button className="primary" disabled={!!gate} onClick={play}>
                  <RotateCcw />
                  Replay
                </button>
                <button onClick={openShop}>
                  <Users />
                  {lab ? 'Sandbox band' : 'Band & shop'}
                </button>
                <button onClick={back}>
                  <MapPin />
                  Choose gig
                </button>
              </div>
            )}
          </main>
          {(!saved || notice) && (
            <div className="notice">
              {!saved ? 'Browser storage unavailable. Progress is temporary.' : notice}
            </div>
          )}
          {(screen === 'missions' || screen === 'sandbox') && (
            <footer>
              <span>
                {gate || missions[mission].name}{' '}
                <small> / {Math.round(songs[mission].bpm * o.tempo)} BPM</small>
              </span>
              <button className="primary" disabled={!!gate} onClick={play}>
                <Play fill="currentColor" />
                Start gig
              </button>
            </footer>
          )}
          {(screen === 'shop' || screen === 'loadout') && (
            <footer>
              <span>{Object.keys(band.band).length} / 4 musicians</span>
              <button className="primary" onClick={back}>
                <Check />
                Done
              </button>
            </footer>
          )}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + 'sw.js')
    .catch((error) => console.warn('Offline cache unavailable', error))
}
