# Against the Quiet

## Why a garage band?

The Quiet turns ordinary streets into trouble spots. Live music drives the shadows back. Kit starts with a tin, a wire and unreasonable confidence. A good run buys the next piece of gear. That gear should sound different, look different and change how the next run plays.

The prototype asks whether positioning a band while its music fights for you is fun. Timing inputs to a beat is never required. Missions are short enough that trying the wrong loadout is cheap. Earlier wave charts stay fixed so a practiced, well-equipped band can come back and overwhelm them.

## The first two gigs

| Venue | Song | Form | Clear condition |
| --- | --- | --- | --- |
| Sunset Square | Sidewalk Static, 120 BPM, 4/4 | 36 bars, 72 s. Intro, verse, chorus, solo, finale | Survive. Earn 80 coins. |
| Midnight Market | After Hours, 132 BPM, 4/4 | 40 bars, about 73 s. Intro, verse, chorus, break, solo, finale | Survive with at least 210 KOs. Earn 125 coins. |

The first song uses a bright major-key hook. The second uses syncopation and a minor center. Faster passages increase fire rate. A power chord fans out and blasts nearby shadows. The timeline forecasts these moments. Drummers with a kit add a crash. Finale waves overlap and speaker rings light up on the beat.

## Rules worth testing

- Kit has 100 health. All enemies chase Kit, even with support present. Other musicians act as independent emitters and share the outcome. Moving away from a stationary drummer costs protection. Moving the band preserves it.
- Imps swarm, volatile red shadows detonate on contact, and plated brutes take 28% less damage unless weakened. Auto-target prioritizes nearby threats, with extra weight for volatile enemies.
- Shockwave deals 32 damage and pushes nearby threats back every eight seconds when used. Overdrive doubles guitar bolt damage and adds two shots for four seconds, with a 14-second cooldown.
- The homemade string fires limited-range bolts. The acoustic produces a three-shot fan and the electric pierces five enemies. Boom’s bongo pushes nearby enemies away. A full kit adds wider pulses and crashes. Pip heals with keys. Rue’s bass strips armor and amplifies damage for two seconds.
- A successful set awards 55 XP to each active musician. Each 100 XP automatically adds a trait level up to level five. Each level adds 15% of base power to damage, drum impact, healing or amplification. A failed run pays up to 55% of the normal fee and 35 XP scaled by the fraction played. No rare drops.
- D means the objective failed. C, B and A are clears with under 40, at least 40 and at least 75 health respectively. S requires zero hits and at least 130 or 235 KOs depending on the venue. Best clear ranks persist.

## Timing and content

Two original Sound performances were separated into guitar, drums, piano and bass with Demucs. The JSON transcriptions group events by role. Each row stores an onset in quarter-note beats, an estimated MIDI pitch, normalized velocity and an optional combat cue. Spectral changes identify attacks, and strong attacks near section landmarks carry the blast and crash markers. Some notes can merge or split, and the strongest frequency may be an overtone. The pitch field describes the recording and does not retune it.

The loader computes each region’s duration to the next onset and retains the original source offset separately from the play beat. Sections assume four beats per bar. Web Audio joins contiguous regions into gapless runs and schedules separate sources for moved or cut regions. Band selection controls which parts load. Different guitars and drum setups apply distinct EQ or overdrive to the same underlying performance.

The audio transport schedules selected parts slightly ahead of Web Audio currentTime. Both transport and simulation convert beats using 60 / (BPM × tempo multiplier). A 60 Hz fixed-step simulation consumes the same score against elapsed audio time. Pausing suspends the audio context. During slow frames the scheduled audio continues as the simulation catches up. Sandbox speed uses playback rate, so higher tempos also raise pitch. Wave starts use musical beats. Movement, cooldowns and projectile travel use real seconds, so speed changes also affect difficulty.

Gear is a catalog of role, price, sound voice and behavior parameters. New variants can reuse those parameters. Entirely new attack families, effects or audio processing require code. A future studio should validate ranges, meter, section boundaries, event ordering and references before exporting a score.

## Scope and next experiments

Both venues share one plaza layout with different lighting and props. Some separation bleed is possible. The drum and guitar upgrades are timbre variations on shared parts. The progression curve and ranks are provisional. There is no cloud save, custom song editor, campaign or narrative sequence.

1. Play Sunset Square with the same loadout in all three modes. Compare damage taken, deliberate movement and how often a player can explain which effect saved them.
2. Compare the acoustic and electric on Midnight Market, especially against armor. See whether the fan rewards closing distance enough to compete with piercing.
3. Try the full band on a physical phone at normal speed and 1.5×. Check thumb reach, heat, sound interruptions, timing and how readable simultaneous colored effects remain.
4. Test a defend-the-amp objective to give movement a cost beyond personal safety. Retune prices only after observing how many replays people enjoy.

## Longer term

Build a finite campaign on a branching world map with venue-specific unlocks and varied mission types. Give completionists a reason to revisit every stage for S ranks, achievements, reputation, fame and fans. Keep individual traits capped.

Expand instrument collections through purchases, loot and crafting. Add specialists and guest musicians. Permanent rehearsal space and band infrastructure could unlock amplifiers, speakers, microphones and portable power. Portability limits, touring vehicles and mobile stages could make bringing heavy equipment an interesting decision.

Keep creation separate from combat. A standalone song studio could offer a piano roll, part previews, tempo and section editing, MIDI import/export and explicit combat event tracks. A song should remain playable without shipping the editor.
