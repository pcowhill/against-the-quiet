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
  Trash2,
  Gift,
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
import { defaults, missions, type Item, type Options } from './game/content'
import {
  readSave,
  persist,
  settle,
  fresh,
  grant,
  equip,
  results,
  type Stats,
  type Save,
} from './game/save'
import { unlock } from './music/audio'
import { duration, songs, timeLabel } from './music/songs'
import { Config, Lineup, Shop, Utility, Cash } from './ui/common'
import { Stage } from './ui/Stage'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow/latin-800.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900-italic.css'
import './style.css'

const headings = {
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
    band: { guitar: 'wire' },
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
  const [loading, setLoading] = useState(false)
  const [notice, message] = useState('')
  const band = lab ? testBand : save,
    o = lab ? sandbox : normal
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
    else update(equip(save, id))
  }
  function back() {
    message('')
    if (screen === 'shop' || screen === 'loadout') show(returnTo)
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
    if (loading) return
    setLoading(true)
    try {
      await unlock(mute, songs[mission], band.band)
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
    if (!lab) update(settle(save, s))
    setStats(s)
    show('results')
  }
  function modify(reset: boolean) {
    if (
      !confirm(
        reset
          ? 'Permanently erase your band, cash and records on this device?'
          : 'Replace your regular save with a full band, max traits and 999 coins?',
      )
    )
      return
    update(reset ? fresh() : grant())
    message(reset ? 'Progress reset' : 'Full band granted')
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
    <div className={'app ' + screen}>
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
          <span className="version">Prototype v0.1</span>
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
            {(screen === 'missions' || screen === 'sandbox') && (
              <div className="columns">
                <div className="gigs">
                  {missions.map((m, i) => {
                    const song = songs[i],
                      best = save.best[i]
                    return (
                      <button
                        key={i}
                        className={'gig block ' + (i ? 'night ' : '') + (i === mission ? 'chosen' : '')}
                        onClick={() => select(i)}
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
                          {timeLabel(duration(song, o.tempo))}
                          {!lab && <Cash value={m.pay} />}
                        </span>
                      </button>
                    )
                  })}
                  <Lineup save={band} open={openShop} />
                </div>
                <div className="options">
                  <Config o={o} change={change} compact={!lab} lab={lab} />
                  {!lab && (
                    <div className="block hint">
                      <h3>
                        <Zap /> Power chords
                      </h3>
                      <p>
                        Gold markers on the song timeline signal a blast around Kit. Draw shadows close
                        before it hits!
                      </p>
                      <button className="text" onClick={openShop}>
                        <Guitar />
                        Change band <ChevronRight />
                      </button>
                    </div>
                  )}
                  {lab && (
                    <div className="block devSave">
                      <h3>Regular save</h3>
                      <p>These actions change your permanent band.</p>
                      <div>
                        <button onClick={() => modify(false)}>
                          <Gift />
                          Grant all
                        </button>
                        <button onClick={() => modify(true)}>
                          <Trash2 />
                          Reset
                        </button>
                      </div>
                    </div>
                  )}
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
                  Shockwave · Q or Space
                </h3>
                <p>Blast nearby enemies away. Recharges in 8 seconds.</p>
                <h3>
                  <Zap />
                  Overdrive · E
                </h3>
                <p>Double damage and add two bolts per note for 4 seconds. Recharges in 14 seconds.</p>
                <p>Tap abilities on screen. Escape pauses or resumes a gig.</p>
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
                    [stats.uses, 'Abilities'],
                    [Math.floor(stats.progress * 100) + '%', 'Song'],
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
                    <Cash value={report.coins} />
                    <Star />+{report.xp} XP per player
                  </div>
                )}
                <button className="primary" onClick={play}>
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
                {missions[mission].name}{' '}
                <small> / {Math.round(songs[mission].bpm * o.tempo)} BPM</small>
              </span>
              <button className="primary" onClick={play}>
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
