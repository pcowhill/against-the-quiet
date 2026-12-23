# Against the Quiet

A short, single-player 3D action RPG for desktop and mobile browsers. Take Kit and a homemade one-string into a plaza full of shadows. The song fires your attacks. You handle positioning, targeting and two tactical abilities.

## Run locally

Use Node 22.13+ or 24 and npm. No server-side application, API keys or engine installation are required.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. On a trusted LAN, use `npm run dev -- --host 0.0.0.0` and open the computer’s network address on a phone. Use a modern browser with WebGL 2 and Web Audio. For production output use `npm run build`, then `npm run preview`. Serve the contents of `dist/` over HTTP or HTTPS. Opening the HTML directly as a file will not work.

## First gig

1. Pick **Play → Sunset Square → Start gig**. Audio starts with this gesture. Stay near the center, watch Kit’s health and let auto-target handle the closest threats.
2. Push enemies away with **Shockwave**. Save **Overdrive** for packs of armored shadows. Gold diamonds mark power chords that clear space around Kit.
3. Spend the first 80 coins on the acoustic guitar in **Band & shop** or save up for a drummer. Buying a role’s first instrument recruits the musician. Select **Remove** to bench a support musician without losing the item.
4. Try **Midnight Market** with a stronger band. You need 210 KOs and must still finish the song. The exit button abandons the gig. Defeat pays partial rewards based on progress.

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD, arrows or drag left stick | Drag left stick |
| Aim | Hold primary button to override auto, or move pointer in manual mode | Press or drag in arena |
| Shockwave | Q, Space or click | Tap cyan button |
| Overdrive | E or click | Tap gold button |
| Pause / resume | Escape or pause button | Pause button |
| Restart / leave | Pause menu | Pause menu |

Play in landscape on phones. **Lead** moves Kit while support stays put. **Band** moves the group together. **Stationary** leaves only aim and tactical commands. Settings include camera tilt, zoom, auto-target and graphics quality. Low limits pixel density, simplifies particles and skips multisampling. Fullscreen is shown where supported. The game pauses when its tab is hidden.

## Sandbox and saves

**Sandbox** offers all instruments at level one. Open **Your band** to choose them. Scroll the settings area for normal controls, speed, density, and 1×, 1.25×, 1.5× and 2× tempo. Choose these before a gig. Replay keeps your test setup. Sandbox runs do not pay out or save equipment. The separate, confirmed **Grant all** and **Reset** actions replace the regular save.

Coins, owned items, active band, XP and best ranks are saved in localStorage under `against-the-quiet.v1`. Clearing site data erases progress. Browser profiles, devices and origins have separate saves. Controls and graphics choices last for this page session.

## GitHub Pages and installation

1. In **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source.
2. Merge to `main` or manually run **Build and deploy Pages** on `main`. Pull requests run the build and unit tests only. The deployment job needs Pages write access and an OIDC token.
3. Open the URL reported by the deployment. The expected project URL is <https://pcowhill.github.io/against-the-quiet/>. The workflow sets Vite’s base to the repository path. To reproduce locally use `BASE_PATH=/against-the-quiet/ npm run build` and `BASE_PATH=/against-the-quiet/ npm run preview`. An ordinary build uses relative URLs.
4. On HTTPS, use **Install app** in a supporting Android browser or **Share → Add to Home Screen** in iOS Safari. The production service worker caches the game for offline return visits after the first successful load. Close all game tabs to allow a waiting update to activate.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Vitest runs deterministic score, targeting, cooldown, wave, reward, purchase and save checks. Playwright starts a local Vite server and exercises a full-length gig, replay, persistence and a phone-sized touch sandbox. With an existing Chromium installation, skip the install and use `CHROMIUM_PATH=/usr/bin/chromium npm run test:browser`. Browser tests use software WebGL where needed. They do not measure audio fidelity or physical phone performance.

## Project layout

- `src/music/` contains two original Sound score transcriptions, timing functions, instrument processing and the Web Audio scheduler. The isolated instrument recordings and effects are in `public/music/`.
- `src/game/` contains fixed-step combat, authored waves, input handling, instrument definitions and save rules. The simulation has no DOM, Web Audio or renderer dependency.
- `src/render/` builds Three.js models, plaza textures, lighting, particles and camera.
- `src/main.tsx` and `src/ui/` provide React screens and the game loop.
- `public/` contains original generated title artwork, install icons and the manifest. Fonts are bundled from Fontsource (Barlow and Barlow Condensed, SIL OFL). Icons use Lucide. No game assets or music are fetched from third parties at runtime.
- [GAME_DESIGN.md](GAME_DESIGN.md) records the design, limitations and next experiments.
