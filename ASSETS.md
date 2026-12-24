# Asset ledger

| Assets | Source and use |
| --- | --- |
| public/rooftop.webp, title.webp, icons | Original generated Against the Quiet art retained from Prototype 1. |
| public/venues.webp | New original generated three-panel environment illustration for this project. Each venue card selects a different strip. |
| src/render | Project geometry, procedural canvas surfaces and animation. Includes the new river pier. |
| src/music/sidewalk.json, hours.json | Revised event transcriptions of the project's existing original Sound material. Original recordings are frozen in 001 only. |
| src/music/boom.json | Transcription of a new Sound isolated rock drum performance generated for Prototype 2. Only events ship. |
| public/music/cues.mp3 | Original project effects bank reused for UI feedback, hits and outcomes. |
| public/bank/*.mp3 | Individual mono instrument samples derived from FluidR3 GM by Frank Wen and contributors under MIT. [Full notice](public/bank/LICENSE.txt) travels with the assets. |
| Fonts and UI | Barlow and Barlow Condensed from Fontsource under SIL OFL 1.1. Lucide React under ISC with Feather-derived portions under MIT. |
| Runtime | React and Three.js under MIT. Dependency versions are pinned in package-lock.json. |

## Rebuilding the optional sample bank

The checked-in samples are sufficient to build and play. The extraction used [Debian fluid-soundfont-gm 3.1-5.3](https://deb.debian.org/debian/pool/main/f/fluid-soundfont/fluid-soundfont-gm_3.1-5.3_all.deb), FluidSynth 2 (libfluidsynth.so.3), Python 3 with NumPy and FFmpeg. Extract the package with dpkg-deb -x and run `python scripts/samples.py /path/to/FluidR3_GM.sf2` from the project root. Preserve the package copyright notice. The script extracts single samples at fixed velocity, trims quiet attacks, normalizes headroom and packs three-second cells. It does not render a score.

| Bank | Zero-based General MIDI program |
| --- | --- |
| steel, clean, drive | 25, 27, 30 |
| finger, slap | 33, 36 |
| piano, tines | 0, 4 |
| drums | Percussion bank 128, program 0, hits 36, 38, 42, 45, 49, 60 and 61 |

A new voice needs a licensed sample bank, its root range and sample lookup in audio.ts, an Instrument voice and catalog row, then a test of pitch, latency and headroom. The game loads no remote assets at runtime. Project assets and third-party licenses remain distinct.
