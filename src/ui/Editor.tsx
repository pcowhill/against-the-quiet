import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Play, Pause, Square, Undo2, Redo2, Trash2 } from 'lucide-react'
import {
  roles,
  roster,
  gear,
  choices,
  defaults,
  type Band,
  type Role,
  type Solo,
} from '../game/content'
import { Transport, unlock } from '../music/audio'
import {
  Performance,
  drumNames,
  editKey,
  localSong,
  parseSong,
  secondsPerBeat,
  songs,
  sortNotes,
  type Note,
} from '../music/songs'
import { icons } from './common'

const pitchName = (p: number) =>
  'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[p % 12] + (Math.floor(p / 12) - 1)
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))
const height = 23
export function Editor({
  initial,
  mute,
  useSong,
  onDirty,
}: {
  onDirty: (dirty: boolean) => void
  initial: number
  mute: boolean
  useSong: (i: number) => void
}) {
  const [index, select] = useState(initial)
  const [song, update] = useState(() => localSong(initial))
  const [track, setTrack] = useState<Role>('guitar')
  const [band, equip] = useState<Band>({
    guitar: 'electric',
    keys: 'piano',
    drums: 'kit',
    bass: 'bass',
  })
  const [silent, setSilent] = useState<Role[]>([]),
    [only, setOnly] = useState<Role>()
  const [branch, setBranch] = useState<Solo>('guitar')
  const [selected, pick] = useState<Note>()
  const undo = useRef<Note[][]>([]),
    redo = useRef<Note[][]>([])
  const grid = useRef<HTMLDivElement>(null),
    file = useRef<HTMLInputElement>(null)
  const [zoom, scale] = useState(72),
    [snap, quant] = useState(0.25)
  const [pos, seek] = useState(0),
    [playing, setPlaying] = useState(false),
    [tempo, speed] = useState(1)
  const [loop, repeat] = useState(false),
    [a, start] = useState(0),
    [b, end] = useState(16)
  const [status, tell] = useState(''),
    [dirty, mark] = useState(false)
  const rows =
    track === 'drums'
      ? Object.keys(drumNames).map(Number).reverse()
      : Array.from({ length: 128 }, (_, i) => 127 - i)
  const label = (p: number) => (track === 'drums' ? drumNames[p] : pitchName(p))
  const snapTo = (x: number) => Math.round(x / snap) * snap
  const lane = branch === 'drums' ? 'break' : 'lead'
  const visible = (n: Note) => n.role === track && (!n.lane || n.lane === lane)
  useEffect(() => onDirty(dirty), [dirty, onDirty])
  function jump(beat: number) {
    seek(beat)
    if (grid.current) grid.current.scrollLeft = beat * zoom
  }
  useEffect(() => {
    const el = grid.current!
    const n = song.notes.find((n) => visible(n) && n.beat >= pos) ?? song.notes.find(visible)
    el.scrollTop = n ? rows.indexOf(n.pitch) * height - el.clientHeight * 0.4 : 0
  }, [track, index, branch])
  useEffect(() => {
    const hide = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  useEffect(() => {
    if (!playing) return
    let disposed = false,
      t: Transport | undefined,
      frame = 0
    const from = loop ? a : 0,
      to = loop ? b : song.beats
    const first = pos >= to || pos < from ? from : pos
    // Start at the cursor, then wrap back to the selected loop in the same transport.
    const length = to - from,
      offset = first - from
    const notes = song.notes
      .filter(
        (n) =>
          n.beat >= (loop ? from : first) &&
          n.beat < to &&
          (!n.lane || n.lane === lane) &&
          !silent.includes(n.role) &&
          (!only || only === n.role),
      )
      .map((n) => ({
        ...n,
        beat: (n.beat - first + length) % length,
        lane: undefined,
        duration: Math.min(n.duration, to - n.beat),
      }))
      .sort(sortNotes)
    const clip = { ...song, beats: length, notes, sections: [] }
    const spb = secondsPerBeat(song, tempo)
    unlock(mute, band)
      .then(() => {
        if (disposed) return
        t = new Transport(new Performance(clip, band, { ...defaults, tempo }, loop))
        const draw = () => {
          const beat = Math.max(0, t!.tick() / spb) + offset
          t!.release()
          if (!loop && beat >= length) {
            setPlaying(false)
            seek(0)
            return
          }
          const now = from + (beat % length)
          seek(now)
          const el = grid.current
          if (el && (now * zoom < el.scrollLeft || now * zoom > el.scrollLeft + el.clientWidth - 110))
            el.scrollLeft = now * zoom
          frame = requestAnimationFrame(draw)
        }
        draw()
      })
      .catch(() => {
        if (!disposed) {
          tell('Unable to start audio')
          setPlaying(false)
        }
      })
    return () => {
      disposed = true
      cancelAnimationFrame(frame)
      t?.stop()
    }
  }, [playing, tempo, song, band, branch, only, silent, loop, a, b, zoom])
  function commit(notes: Note[], n?: Note) {
    undo.current = [...undo.current.slice(-79), song.notes]
    redo.current = []
    replace(notes, n)
  }
  function replace(notes: Note[], n?: Note) {
    mark(true)
    tell('')
    update({ ...song, notes: [...notes].sort(sortNotes) })
    pick(n)
  }
  function history(back: boolean) {
    const [src, dst] = back ? [undo, redo] : [redo, undo]
    const notes = src.current.pop()
    if (!notes) return
    dst.current.push(song.notes)
    replace(notes)
  }
  function modify(n: Note, patch: Partial<Note>) {
    const changed = { ...n, ...patch }
    commit(
      song.notes.map((v) => (v === n ? changed : v)),
      changed,
    )
  }
  function remove() {
    if (selected) commit(song.notes.filter((n) => n !== selected))
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches('input,select')) return
      if (e.key === 'Delete' || e.key === 'Backspace') remove()
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        history(!e.shiftKey)
      }
      if (e.code === 'Space') {
        e.preventDefault()
        setPlaying((v) => !v)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function drag(e: PointerEvent<HTMLButtonElement>, n: Note) {
    e.stopPropagation()
    pick(n)
    const target = e.currentTarget
    const resize = e.clientX > target.getBoundingClientRect().right - 7
    target.setPointerCapture(e.pointerId)
    const move = (p: globalThis.PointerEvent) => {
      const dx = snapTo((p.clientX - e.clientX) / zoom),
        dy = Math.round((p.clientY - e.clientY) / height)
      const beat = clamp(n.beat + dx, 0, song.beats - snap)
      const pitch = rows[clamp(rows.indexOf(n.pitch) + dy, 0, rows.length - 1)]
      const duration = clamp(snapTo(n.duration + dx), snap, 32)
      if (resize) target.style.width = duration * zoom + 'px'
      else
        target.style.transform =
          'translate(' +
          (beat - n.beat) * zoom +
          'px,' +
          (rows.indexOf(pitch) - rows.indexOf(n.pitch)) * height +
          'px)'
      return resize ? { duration } : { beat, pitch }
    }
    target.onpointermove = move
    target.onpointerup = (p) => {
      const patch = move(p)
      target.style.transform = ''
      target.style.width = Math.max(9, n.duration * zoom - 1) + 'px'
      if (Math.hypot(e.clientX - p.clientX, e.clientY - p.clientY) > 3) {
        const beat = patch.beat ?? n.beat
        const split = song.sections.some((s) => s.choice && beat >= s.beat && beat < s.beat + s.length)
        modify(n, {
          ...patch,
          lane: split && (n.role === 'guitar' || n.role === 'drums') ? lane : undefined,
        })
      }
      target.onpointermove = null
      target.onpointerup = null
    }
  }
  function load(i: number, restore = false) {
    if (
      (restore || dirty) &&
      !confirm(
        restore
          ? 'Delete this local variation and reopen the built-in score?'
          : 'Discard unsaved changes?',
      )
    )
      return
    if (restore)
      try {
        localStorage.removeItem(editKey(i))
      } catch {
        tell('Storage unavailable')
        return
      }
    setPlaying(false)
    select(i)
    update(localSong(i))
    mark(false)
    tell('')
    pick(undefined)
    undo.current = []
    redo.current = []
    jump(0)
    start(0)
    end(16)
  }
  function save() {
    try {
      const raw = JSON.stringify(song)
      parseSong(index, raw)
      localStorage.setItem(editKey(index), raw)
      mark(false)
      tell('Saved on this device')
      update({ ...song })
      return true
    } catch {
      tell('Save failed • check storage and note values')
      return false
    }
  }
  const exportSong = () => {
    const link = document.createElement('a')
    link.download = song.id + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(song, null, 2)], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <div className="studio">
      <div className="strip">
        <select aria-label="Song" value={index} onChange={(e) => load(+e.target.value)}>
          {songs.map((s, i) => (
            <option key={s.id} value={i}>
              {s.title}
            </option>
          ))}
        </select>
        <strong>{dirty ? 'Unsaved' : song === songs[index] ? 'Built-in' : 'Local'}</strong>
        <button onClick={() => save()}>Save local</button>
        <button onClick={exportSong}>Export</button>
        <button onClick={() => file.current?.click()}>Import</button>
        <input
          ref={file}
          type="file"
          hidden
          accept=".json"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              commit(parseSong(index, await f.text()).notes)
              tell('Imported • save to keep')
            } catch {
              tell('Invalid file • choose the matching song')
            }
          }}
        />
        <button onClick={() => load(index, true)}>Restore</button>
        <button className="studioBtn" onClick={() => save() && useSong(index)}>
          Test in sandbox
        </button>
        <span role="status">{status}</span>
      </div>
      <div className="tracks">
        {roles.map((r) => {
          const I = icons[r]
          return (
            <div key={r} style={{ color: roster[r].color }}>
              <button
                aria-pressed={track === r}
                onClick={() => {
                  setTrack(r)
                  pick(undefined)
                }}
              >
                <I />
                {roster[r].name}
              </button>
              <button
                aria-label={'Mute ' + r}
                aria-pressed={silent.includes(r)}
                onClick={() =>
                  setSilent(silent.includes(r) ? silent.filter((v) => v !== r) : [...silent, r])
                }
              >
                M
              </button>
              <button
                aria-label={'Solo ' + r}
                aria-pressed={only === r}
                onClick={() => setOnly(only === r ? undefined : r)}
              >
                S
              </button>
              <select
                aria-label={r + ' sound'}
                value={band[r]}
                onChange={(e) => equip({ ...band, [r]: e.target.value })}
              >
                {choices(r).map((id) => (
                  <option key={id} value={id}>
                    {gear[id].name}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>
      <div className="strip">
        <button aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause /> : <Play />}
        </button>
        <button
          aria-label="Stop"
          onClick={() => {
            setPlaying(false)
            jump(loop ? a : 0)
          }}
        >
          <Square />
        </button>
        <strong>
          Bar {Math.floor(pos / 4) + 1} · {((pos % 4) + 1).toFixed(1)}
        </strong>
        <select aria-label="Tempo" value={tempo} onChange={(e) => speed(+e.target.value)}>
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
        <button
          aria-pressed={loop}
          onClick={() => {
            repeat(!loop)
            if (!loop) jump(a)
          }}
        >
          Loop
        </button>
        Bars{' '}
        <input
          aria-label="First bar"
          type="number"
          value={a / 4 + 1}
          onChange={(e) => start(clamp(Math.floor(+e.target.value - 1) * 4, 0, b - 4))}
        />
        –
        <input
          aria-label="Last bar"
          type="number"
          value={b / 4}
          onChange={(e) => end(clamp(Math.floor(+e.target.value) * 4, a + 4, song.beats))}
        />
        <select
          aria-label="Branch"
          value={branch}
          onChange={(e) => {
            setBranch(e.target.value as Solo)
            pick(undefined)
          }}
        >
          <option value="guitar">Kit solo</option>
          <option value="drums">Boom solo</option>
        </select>
        Zoom
        <input
          aria-label="Zoom"
          type="range"
          min={24}
          max={180}
          value={zoom}
          onChange={(e) => {
            scale(+e.target.value)
            grid.current!.scrollLeft = pos * +e.target.value
          }}
        />
      </div>
      <div className="sections">
        {song.sections.map((s) => (
          <button
            key={s.beat}
            aria-pressed={pos >= s.beat && pos < s.beat + s.length}
            style={{ flex: s.length }}
            onClick={() => {
              setPlaying(false)
              jump(s.beat)
              start(s.beat)
              end(s.beat + s.length)
            }}
          >
            {s.choice ? '★ ' : ''}
            {s.name}
          </button>
        ))}
      </div>
      <div className="strip">
        <button aria-label="Undo" disabled={!undo.current.length} onClick={() => history(true)}>
          <Undo2 />
        </button>
        <button aria-label="Redo" disabled={!redo.current.length} onClick={() => history(false)}>
          <Redo2 />
        </button>
        Snap
        <select aria-label="Snap" value={snap} onChange={(e) => quant(+e.target.value)}>
          {[1, 0.5, 0.25, 0.125].map((v) => (
            <option key={v} value={v}>
              1/{4 / v}
            </option>
          ))}
        </select>
        {selected ? (
          <>
            <b>{label(selected.pitch)}</b>
            Beats
            <input
              aria-label="Duration"
              type="number"
              min={0.0625}
              max={32}
              step={snap}
              value={+selected.duration.toFixed(3)}
              onChange={(e) => modify(selected, { duration: clamp(+e.target.value, 0.0625, 32) })}
            />
            Velocity
            <input
              type="range"
              aria-label="Velocity"
              min={1}
              max={100}
              value={selected.velocity * 100}
              onChange={(e) => modify(selected, { velocity: +e.target.value / 100 })}
            />
            {Math.round(selected.velocity * 100)}
            {track === 'guitar' && (
              <select
                aria-label="Minimum tier"
                value={selected.tier ?? 1}
                onChange={(e) => modify(selected, { tier: +e.target.value })}
              >
                {[1, 2, 3].map((t) => (
                  <option key={t} value={t}>
                    Tier {t}+
                  </option>
                ))}
              </select>
            )}
            <button aria-label="Delete" onClick={remove}>
              <Trash2 />
            </button>
          </>
        ) : (
          <span>Double-click to add • Drag to move or pull the right edge • Click ruler to seek</span>
        )}
      </div>
      <div className="roll" ref={grid}>
        <div style={{ width: song.beats * zoom + 76, position: 'relative' }}>
          <div className="ruler" style={{ paddingLeft: 76 }}>
            {Array.from({ length: song.beats }, (_, i) => (
              <button
                key={i}
                style={{ width: zoom }}
                onClick={() => {
                  setPlaying(false)
                  jump(i)
                }}
              >
                {i % 4 === 0 ? '▸ ' + (i / 4 + 1) : '· ' + ((i % 4) + 1)}
              </button>
            ))}
          </div>
          <div
            className="lanes"
            style={{
              marginLeft: 76,
              position: 'relative',
              backgroundSize: zoom * 4 + 'px 100%, ' + zoom + 'px 100%, ' + zoom * snap + 'px 100%',
            }}
          >
            {rows.map((p) => (
              <div
                className={'lane ' + (label(p).includes('♯') ? 'black' : '')}
                key={p}
                style={{ height }}
                onDoubleClick={(e) => {
                  const beat = clamp(
                    snapTo((e.clientX - e.currentTarget.getBoundingClientRect().left) / zoom),
                    0,
                    song.beats - snap,
                  )
                  const split = song.sections.some(
                    (s) => s.choice && beat >= s.beat && beat < s.beat + s.length,
                  )
                  const n: Note = {
                    role: track,
                    beat,
                    pitch: p,
                    duration: snap,
                    velocity: 0.8,
                    lane: split && (track === 'guitar' || track === 'drums') ? lane : undefined,
                  }
                  commit([...song.notes, n], n)
                }}
              >
                <span>{label(p)}</span>
              </div>
            ))}
            {song.notes.filter(visible).map((n, i) => (
              <button
                key={i}
                className="note"
                onFocus={() => pick(n)}
                aria-pressed={selected === n}
                title={
                  label(n.pitch) + ' • beat ' + n.beat + ' • velocity ' + Math.round(n.velocity * 100)
                }
                style={{
                  top: rows.indexOf(n.pitch) * height + 1,
                  left: n.beat * zoom,
                  width: Math.max(9, n.duration * zoom - 1),
                  opacity: 0.54 + n.velocity * 0.46,
                  backgroundColor: roster[track].color,
                }}
                onPointerDown={(e) => drag(e, n)}
              >
                {label(n.pitch)}
              </button>
            ))}
            <i className="cursor" style={{ left: pos * zoom }} />
          </div>
        </div>
      </div>
    </div>
  )
}
