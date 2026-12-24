# Against the Quiet • Prototype 2

A four-piece street band fights back with every note. Steer the formation, buy instruments and call the next solo. A static React, TypeScript, Three.js and Web Audio game for WebGL 2 browsers. Landscape recommended.

[Play on Pages](https://pcowhill.github.io/against-the-quiet/) · [Tour archive](https://pcowhill.github.io/against-the-quiet/prototypes/) · [Design and progression](GAME_DESIGN.md) · [Music engine](MUSIC_ENGINE.md) · [Editor](MUSIC_EDITOR.md)

Pages updates after the main branch deploys. A pull request does not publish the game.

## Local play

Use Node 22.13+ or 24 with npm. No account, API key or music download is required to play.

```sh
npm ci
npm run dev
```

Open Vite’s printed URL. For a phone on a trusted LAN, run `npm run dev -- --host 0.0.0.0` and use the computer’s LAN address. Use HTTPS or localhost for service workers. For a relative production build run `npm run build` then `npm run preview`. Serve dist over HTTP. File URLs cannot load the game correctly.

## First tour

1. **Play → Sunset Square → Start gig**. Try the center and use **Riff** when the crowd builds. Staying alive until the last note is enough. Defeat still earns progress.
2. Spend 70 coins on Sunburst or 75 on Needle & Thread, plus 65 on Bucket Brigade. Buying a first instrument recruits its player. **Remove** benches a support musician. Return here to hear the difference.
3. Clear **Midnight Market** with at least 205 KOs. Choose the piercing guitar lead or a wide drum break before the star on the timeline. Both have a stamp for 215 KOs.
4. Recruit Rue. At **Take Back the Block**, hold a gold speaker, follow its lit cable and hold the pink rift. Dodge shrinking red circles. A second speaker on that line makes the rift safer and faster. Close all three.

| Action | Keyboard and pointer | Phone |
| --- | --- | --- |
| Move | WASD, arrows or stick | Drag left stick |
| Override auto-aim | Hold or drag in arena | Touch arena |
| Call fill or riff | Q, Space or click | Tap right circle |
| Select solo | 1 or 2, or click | Tap either circle before it dims |
| Pause and resume | Escape or pause button | Pause button |
| Restart or leave | Pause menu | Pause menu |

Whole-band movement and auto-aim are defaults. Try Lead to park support musicians or Stationary for hands-off play in the first two gigs. Change graphics quality, camera and aiming in Settings. The game pauses on tab hide. A quit or restart forfeits the run.

Progress lives in localStorage under `against-the-quiet.v2`. Saves are local to the browser and origin. Sandbox unlocks gear temporarily, uses level-one characters and never awards or spends career currency. Its score edits are separately saved. **Reset sandbox** resets the temporary setup. Clearing site data removes progress.

## Verification

```sh
npm test
npm run balance
npx playwright install chromium
npm run test:browser
BASE_PATH=/against-the-quiet/ npm run build
PRODUCTION=1 npm run test:browser
BASE_PATH=/against-the-quiet/ npm run preview
```

With an existing Chromium, skip the browser installation and set `CHROMIUM_PATH=/usr/bin/chromium` for Playwright. The runner uses 5174 for Vite dev and 4174 for the Pages build. Visit the printed base URL including the trailing slash. The balance script prints loadout index, mission index and seconds/HP/KOs/amps for stationary, stationary with calls, and moving with calls. Market columns pair Kit and Boom in that order. Edit the crew or routes in scripts/balance.ts for additional comparisons.

The career and two-thumb tests advance a controlled audio clock. Separate tests use real Web Audio scheduling, including a source spy at two tempos. Browser emulation cannot establish physical device performance, perceived timing or audio quality.

## Deployment and further work

In GitHub Settings → Pages select GitHub Actions. The existing workflow runs npm ci, Vitest and the Pages-base production build for PRs. Push to main or dispatch on main to publish dist with Pages and OIDC permissions. Run Playwright separately before release. The production worker caches its own game for offline play, with cache keys derived from scope and contents. Visit each version online and wait for its install before going offline. The gallery itself needs a connection. Close older tabs to activate a waiting update.

- [History and archive procedure](PROTOTYPE_HISTORY.md)
- [Development log and findings](DEVELOPMENT_LOG.md)
- [Asset sources and licenses](ASSETS.md)
- [Future experiments](FUTURE_EXPERIMENTS.md)
