# Lead the band

## Keep from the first prototype

Playing should sound like the gear you earned. The game handles musical timing and aim while the player leads the band, positions it and spends the fee. Encounters stay fixed as the band grows. A player who struggled alone should eventually clear the opening gig without moving. Keep the cheerful rooftop, familiar musicians, short missions and environmental reactions.

## Prototype 2 experiments

**Kit** targets the closest shadow with extra priority for volatile bombs. Each performed note creates one attack. A chord fans its members across the target. Long notes get extra power and piercing. Gold timeline diamonds mark local blasts. The Tin Can filters and shortens a reduced line. Sunburst fires three bolts per attack. Needle & Thread trades the fan for long piercing shots. Redline adds distortion, deeper piercing and access to advanced chord tones.

**Boom** plays paired hand drums with a strong shove or a louder full kit with wide crash damage. The pulses center on Boom. **Pip** heals shared health or banks a shield up to 30. A green beam connects Pip to Kit. **Rue** projects violet arcs toward threats. Choose broad, lingering armor removal and slow, or a narrow, high-amplification slap with stun. Benching a player also removes their audio.

Calling a **Fill** replaces Boom's groove with the remaining part of a two-bar passage beginning at the next unscheduled whole beat. Without drums, **Riff** lets Kit play the full lead with added power, spread and piercing. A late call may only get a short flourish. Reuse takes 16 beats from onset. The on-screen call yields to solo controls during selection. No beat accuracy is required.

The ten-second **Solo** countdown selects one of two eight-bar performances in After Hours. Kit's lead pierces deep lines. Boom takes the lead with fast, wide drum strikes while Kit rests. Bass and keys keep their existing parts. Choose repeatedly until the scheduling cutoff or accept the default. Both routes rejoin the finale.

## Tour and rewards

| Gig | Requirement | Objective | Fee |
| --- | --- | --- | --- |
| Sunset Square | Kit | Survive 72 s | 115 |
| Midnight Market | Clear Sunset, Tier 2+ guitar and Boom | Survive about 73 s with 205 KOs | 170 |
| Take Back the Block | Clear Market, Tier 2+ guitar, Boom and Rue | Close three rifts on the river pier | 235 |

A clear gives 55 XP to each participating player. Each 100 XP adds 15 percentage points of base trait strength through level 5. Kit increases bolt power, Boom impact damage, Pip healing or shielding, Rue damage amplification. Every clear can earn three permanent stamps, each worth 30 coins the first time. Goals include one-string, flawless and full-band clears, both solos, a duo, all six amps, north first and no keys. Tier 3 purchases require a Market clear. Losses award up to 55% of the fee and up to 35 XP proportional to progress. A failed objective is a D. Remaining HP determines C, B or A. S needs no hits plus 110 KOs at Sunset or 235 elsewhere.

## River pier

Three districts each have one enemy source and two wired amps. Each open rift spawns a stream of enemies. Stay within 1.85 units of a speaker for 13 seconds of musical presence. Charge persists when you leave. Short rests are safe. After linking one speaker, hold its rift for 24 seconds. A second shortens the hold to 14 seconds and protects that rift from new red strikes. Strikes mark your current position 1.65 seconds before impact. Move out before the white ring collapses. Charged sites shelter nearby players from new strikes.

Each captured site restores 15 health, lights up and relays the next eligible note as a local defensive pulse. No audio copy is played. Every amp adds 14% of base instrument power. Closing a rift permanently stops that stream. More territory brightens the pier and slows the hazards. The medley repeats until victory or defeat. The progress fraction counts up to three amps for one quarter and the three rift charges for the rest. Normal movement is required.

## Extending the game

Add a gear row in src/game/content.ts with role, family, tier, cost, sound bank, power and range. Check the voice mapping in src/music/audio.ts, attacks in simulation.ts, model colors and comparison units. For a new mission, append matching entries in missions, songs and waves. Define its requirement and three stamps in save.ts, extend saved stamp validation, choose a venue in render/view.ts and set its strength, objective and end condition in simulation.ts. Update the art, tour help, tests and balance matrix. The current numeric mission indices and gear IDs are save identifiers. Preserve them or write a migration.

Open questions include how often to offer live decisions, whether sparse passages feel fair, and whether players enjoy a double-link detour. See FUTURE_EXPERIMENTS.md for speculative work.
