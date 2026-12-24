# Performance engine

## Material

Sidewalk Static (120 BPM, 36 bars) and After Hours (132 BPM, 40 bars) use the project's original Sound performances. The available Sound tool supplies waveform and continuation data, with no editable MIDI output. The original onset lists were checked against spectral peaks in the authorized isolated recordings, fundamentals re-estimated, selected simultaneous tones retained and percussion classified. Timing is largely snapped to sixteenths. Boom's new Sound take is an isolated 14.5-second rock drum break transcribed into 81 attacks. The first two bars supply the call. Block Party concatenates the two existing sets at 126 BPM, looping every 304 beats. It is a medley. These are approximate transcriptions, particularly the inner voices, percussion identities, and bass register.

## Data contract

The runtime and studio both use Song and Note in src/music/songs.ts. The compact source rows in sidewalk.json and hours.json hold beat, MIDI pitch or pitch array, normalized velocity and optional accent. The loader expands arrays, estimates default gates from the next onset, marks the simple/standard/advanced guitar voices and assigns branch lanes. boom.json holds the transcribed percussion rows. The editor exports expanded Song JSON, preserving each editable duration independently.

| Field | Meaning |
| --- | --- |
| id, title, bpm, meter, beats | Stable identifier, display name, quarter notes per minute, 4/4 and total quarter beats |
| sections | Named spans with zero-based beat, length and optional choice flag |
| notes[].role | guitar, drums, keys, bass |
| beat, duration | Absolute onset and gate in quarter beats. Empty space is a rest. Equal beats form a chord. |
| pitch, velocity | MIDI integer 0–127 and normalized attack in (0,1]. Percussion uses drumNames. |
| effect | Optional blast or crash accent |
| tier | Minimum gear tier. The internal fill candidates use zero, excluded from imports. |
| lane | Absent for common material, lead for Kit's branch, break for Boom's branch |

Imports validate note ranges and identity and keep the built-in form and tempo. An editor file can hold up to 20,000 notes. Use ordinary musical density. This is not a performance guarantee for arbitrary inputs. Future MIDI conversion can multiply absolute beats by ticks per quarter and expand gates to note-offs. Bends, pedal, tempo maps, mixed meter and articulation curves remain future work.

## Selection, timing and dispatch

1. Performance selects equipped roles, tier, branch and any active call before publishing EventNote objects. A chord assigns distinct launch directions. Calls replace the remaining drum events through the next multiple of eight beats. The drum break takes priority. Gear filters apply before the performance. There are no weapon cooldowns.
2. A user gesture resumes AudioContext and decodes the required banks. Transport schedules 340 ms ahead every 24 ms and again on animation frames. Each source starts at a common origin plus absolute beat × 60 / (BPM × tempo). Loop numbers multiply the original length. Individual notes can ring over transitions. Late events start immediately and increment the late counter. Extreme main-thread stalls can compress attacks.
3. Tempo changes beat spacing and gate duration. Pitch is set only by the difference from the selected sample root. Percussion is one-shot with a release tail. The one-string shortens its gates. Very long melodic notes loop a sample tail. This is a compact sampler with one dynamic layer, so repeated attacks and extreme transpositions can sound mechanical.
4. Input can revise the solo until the countdown expires at the scheduling frontier, around a third of a second before the audible change plus device latency. This avoids replacing audio already in the device queue. A call takes the next available whole beat. The sandbox changes tempo before a gig. The editor rebuilds its preview at the cursor when settings or the score change.
5. The 60 Hz game consumes the same events against elapsed audio time with output latency compensation capped at 250 ms and a compressor allowance. Each dispatch increments one role counter, updates the model pose and environment and resolves that instrument's effect. Additional fan bolts or relay pulses are consequences of the event. A defensive relay uses the first eligible event after a 1.75-beat recovery. The mixer never doubles an amp signal. The shared queue drops consumed pages after 2,048 entries. Pausing suspends the context and clears movement. Quit stops pending voices.

## Diagnostics and costs

In Sandbox toggle **Sync diagnostics**. Compare played, combat and scheduled per role. Played counts onsets due on the compensated clock, not sound measured at a speaker. One simulation step can separate the first two columns. Scheduled includes lookahead. Pause to inspect the last twelve dispatches. Voice count includes pending sources. Check the late counter under load.

The eight banks total about 3 MiB compressed. Mono buffers stay decoded after first use for this page. At 48 kHz all banks together occupy about 55 MiB. Low quality limits pixel ratio, disables antialiasing and reduces cosmetic work. Three.js merges static geometry, morphs playing hands, and instances enemies, bolts and particles. Cosmetic batches can fill. The simulation retains the attacks. The endless pier limits simultaneous enemies to 200. Collision checks remain linear per projectile. Listen on a device for onset alignment, pitch extraction artifacts, clipping, voice balance and long-note loop seams.
