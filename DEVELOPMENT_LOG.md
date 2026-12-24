# Development log

## 2026-12-24 • Baseline

Clean main at ce4d2555ee3f7c5936a3f72b08d95f7c8c09f924. Read both design docs, the Pages action, tests and game. Node 24.22.3, npm ci, 20 passing tests, relative Vite production build. Entered Sunset Square in Chromium with the one-string, observed moving enemies, auto fire, HUD and gold blast countdown. Keep the rooftop, responsive buttons, small merged models, instanced FX, thumbstick, and deterministic simulation. The old transport joins regions of a stem and changes playback rate, so the old note numbers don't determine audible pitch.

## Archive first

Froze that build before editing game code. Git shares identical blobs, including MP3s. Each build includes its own scope-relative worker, fonts and manifest. The old worker rewrites every navigation in scope to index, so the latest worker must bypass the archive tree. Leave the original save key to 001. Archive source is identified by full commit rather than a movable branch.

## Source material and voice tests

Loaded the archived URL in Chromium and observed 5 KOs and 4 seconds on the independent clock. Sound returns WAV and continuation data, with no editable MIDI. Requested a dry 132 BPM drum solo. Its peaks show four closely repeated phrases around 3.636 seconds each. Transcribed the new take with spectral flux, classifying low, tom, snare and high bands and snapping to sixteenths. For the two existing Sound performances, compared spectral peaks and harmonic energy at the repository's original onsets. The first Sidewalk guitar onset has a strong second harmonic and bass has substantial octave errors. Re-estimated fundamentals, retained some simultaneous pitches and tightened transients. Kept this imperfect transcription editable.

Compared installed TimGM (GPL) and FluidR3 (MIT). Extracted isolated voices of the latter into mono, three-second MP3 sample cells at minor-third intervals. No score is rendered into the samples. Separate banks keep a starter run small.

## Combat and balance

Kept whole-band motion by default. Added active-only score filtering and one combat dispatch per emitted note. Slower guitar attacks can pierce. Chord members fan from the same aim point. Swapped Shockwave and Overdrive for next-beat calls and a two-path solo. Added a shared-health shield instrument and directional bass cones.

The first stationary one-string simulation died at 35 seconds. Tested several opening densities and lower opening health, then added duration-based piercing. At 82% opening density the stationary scripted calls survived with 51 HP and the fully equipped crew finished untouched. A moving circle is often more dangerous than staying near the middle. A separate real-time headless Chromium clear with eight calls earned 145 coins and 55 XP. This buys either Tier 2 guitar plus Bucket Brigade. Tier 3 stays locked until Midnight Market.

Riverside festival route tests initially took about 119 seconds but some bands barely took damage. Added telegraphed red strikes, permanent sanctuaries, and optional second links to make greed versus safety a real choice. A three-link acoustic trio then died at 113 seconds on the direct route without dodging. The full band cleared it. Real phone testing and human routing still needed.

## Production verification before freeze

The outer shop screen used the same class as its inner two-column layout. Renamed the outer screen and verified bottom-row equipment at 740×320. Inspected the home, tour cards, stage, result, editor, decision buttons and waterfront in Chromium. Fixed the park's framing and abbreviated the medley timeline on narrow displays. A second thumb can change the solo while the stick stays captured. The first controlled campaign test left the mock audio clock frozen while checking a HUD repaint. Advancing it through one refresh demonstrated the choice, then both branches and all rifts passed.

At 2× on the software renderer the initial 180 ms lookahead showed seven late starts. Moved it to 340 ms to cover initial shader compilation and long frames. A repeat measurement during Boom's break showed 200 drum events and 200 combat dispatches, zero late starts, and a master peak around 0.61. This is a short instrumented run, not a fidelity or device benchmark. A Playwright spy also checked real source offsets, playback rates, gates and scheduled times at 1× and 2×. Added a paused event inspector, bounded history and queue release for long loops. Kept the timing tradeoff visible in the docs.

Pages-style preview passed gallery navigation, including returning after a worker claimed the page. Dev mode initially returned the latest game at the gallery directory. Added a Vite dev directory-index rewrite and retested 001. Keep the release snapshot independent of the Gallery and later commits.

## Freeze and delivery

Archived 002 from 35fb5f8382a92d24422b59165e327659eb78ec6b. The sandbox denied the child Git process on the first archive invocation. Running the same release command with the workspace's command approval completed successfully. Built again under /against-the-quiet/ with both archives present. Vitest passed 31 tests and Playwright passed 10 production journeys. Offline Chromium checks launched 001 and latest after worker installation and an automated check loaded 002 offline with a distinct score namespace. Touch emulation covered 740×320, 844×390 and 1024×768. No physical phone, speaker listening or public deployment was verified.
