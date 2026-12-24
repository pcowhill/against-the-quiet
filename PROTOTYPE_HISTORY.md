# Tour archive

The root is the latest build. [Gallery](https://pcowhill.github.io/against-the-quiet/prototypes/) entries point to numbered, independent production snapshots. Dates identify the source release or freeze, not the later Pages deployment.

| Snapshot | Date | Source | Save namespace |
| --- | --- | --- | --- |
| [001 Garage beginnings](https://pcowhill.github.io/against-the-quiet/prototypes/001/) | 2026-12-23 | [ce4d2555ee3f7c5936a3f72b08d95f7c8c09f924](https://github.com/pcowhill/against-the-quiet/tree/ce4d2555ee3f7c5936a3f72b08d95f7c8c09f924) | against-the-quiet.v1 |
| [002 Lead the band](https://pcowhill.github.io/against-the-quiet/prototypes/002/) | 2026-12-24 | [35fb5f8382a92d24422b59165e327659eb78ec6b](https://github.com/pcowhill/against-the-quiet/tree/35fb5f8382a92d24422b59165e327659eb78ec6b) | against-the-quiet.archive-002 |

001 retains original stem playback, artwork, service worker, tactical buttons, equipment and save behavior. Players with an existing first-prototype save on this origin can continue it. 002 includes the new runtime, score studio and pier. The latest build uses against-the-quiet.v2 independently.

## Freeze a future release

1. Choose a new three-digit directory. Keep the current app's save prefix unique for incompatible changes. Verify the latest game, then commit the exact playable source and ensure the worktree is clean. Keep that commit reachable in upstream history. If squashing a development branch, preserve the source commits with permanent refs before deleting the branch.
2. With Node 22.13+ or 24, run npm ci, npm test and `npm run archive -- 003`. The script refuses a dirty tree or existing archive, records Git HEAD, sets BASE_PATH to ./ and VITE_ARCHIVE to archive-003, runs the build and copies its game files into public/prototypes/003. It omits the entire nested prototypes tree. The generated REVISION records the full source hash. For 001, before this script existed, the same relative build was copied directly at the original revision. Never replace an existing snapshot in place.
3. Add the entry in public/prototypes/index.html with frozen artwork, a trailing-slash play URL, permanent tree URL, experiments and lessons. Update this document. Run the Pages-base build again to repopulate dist with the gallery and all versions. Keep the root worker's prototypes exclusion in both the precache generator and fetch handler. Cache names include registration scope. Each archived worker sees only the directory containing its own sw.js.
4. Run the production browser tests in README.md. Verify the new version from a controlled latest tab, initial assets and sound, reload, save isolation, offline return and older snapshots. Commit the new directory, gallery, notes and tests. Leave old builds untouched. Git stores identical blobs once. Pages transfers separate copies to keep each URL self-contained. The latest offline cache excludes archive files.
5. Open a PR. Deploy only through the main Pages workflow. Check the gallery and each play URL from the deployment. An installed older root worker may keep serving the prior build until older game tabs close.

To reproduce 001 separately, use a clean checkout of its source SHA, npm ci and npm run build with BASE_PATH unset. For 002 set VITE_ARCHIVE=archive-002 and BASE_PATH=./, then omit dist/prototypes from that snapshot. The checked-in production files preserve the original build even if future toolchains differ.
