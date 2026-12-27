# Ingrid throws, Drive Impact and conditional moves

This is a comparison sheet for the [two Ingrid snapshots](../data/ingrid/README.md). The [pinned FAT table](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) supplies timings and source distance units. [Shoryu](https://shoryu.site/character/ingrid) and [dood](https://dood.gg/en/street-fighter-6/ingrid/frames/) provide cross-checks. Tables may share measurements. These are reference targets, independent of which interactions the current trainer supports.

Count from frame one, include both ends of an active interval and exclude hitstop from totals. KD means knockdown and HKD means hard knockdown. A positive number following either measures how many frames earlier Ingrid recovers than her opponent.

## Throws and Drive Impact

| Input | Action | Active | Recovery | Total | Range | Hitstop | Drive cost |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| LP + LK | Strange Knuckle | 5–7 | 23 on whiff | 30 on whiff | 0.80 | Unverified | 0 |
| Back + LP + LK | Gravity Drop | 5–7 | 23 on whiff | 30 on whiff | 0.80 | Unverified | 0 |
| HP + HK | Twinkle Kick | 26–27 | 35 | 62 | 2.483 | 25 | 1 bar |

| Action | Normal hit | Ordinary guard | Punish counter |
| --- | --- | --- | --- |
| Strange Knuckle | 1,200, KD +21 | Throw connects if target is throwable | 2,040, HKD +21 |
| Gravity Drop | 1,200, KD +20, switches sides | Same eligibility | 2,040, HKD +20, switches sides |
| Twinkle Kick | 800, KD +35 midscreen | −3 midscreen | 960, grounded crumple |

**Throws.** [The two throw entries](https://dood.gg/en/street-fighter-6/ingrid/frames/) distinguish the side switch and the 2,040 punish damage. FAT also lists one bar of Drive loss for the punished opponent. [Shoryu](https://shoryu.site/character/ingrid) gives the knockdown advantages and range. The successful grab sequence has no verified duration or discrete hitstop in these tables. Use the 30-frame duration for misses only. Guarding, being in blockstun and escaping a throw are separate cases. The sources disagree about the Drive reward for a throw escape. Shoryu gives half a bar, while [the May 2026 system guide](https://note.com/mochimochi_sf/n/n08a56f1b4f06?hl=en) gives a full bar.

**Twinkle Kick.** [The system damage example](https://note.com/finalmmin/n/nd17dcc2cc847?hl=en) confirms 960 on punish. [Shoryu](https://shoryu.site/character/ingrid) gives 34 frames of blockstun. The first active frame connects with two active frames and 35 recovery frames left, so 34 − 37 = −3. The [move table](https://dood.gg/en/street-fighter-6/ingrid/frames/) lists two hits of armor on frames 1–27. A grounded punish or a hit after absorbing an attack causes a crumple. Shoryu gives 21 frames of standing follow-up time, a juggle through frame 46 and HKD +104 if left alone.

FAT records defender Drive loss of 0.5 bars on block, 1 on hit, 1.25 on counter hit and 1.5 on punish. It also lists a 20% starter penalty and 200 chip damage in burnout. Wall contact can yield KD +65 on hit or HKD +72 on block. These vary with distance and height. A combo or gapless blockstring suppresses the usual splat. Armor absorption, clashes, parries and burnout stun require distinct tests beyond a passive midscreen dummy.

## Additional timing checks

**Vanishing Sun** uses all three kicks. [dood](https://dood.gg/en/street-fighter-6/ingrid/frames/) lists the airborne and invincible intervals. [Shoryu](https://shoryu.site/character/ingrid) supplies the distances and recovery split. All three cost zero Drive. The two striking versions have 15 frames of hitstop. Range is measured after repositioning.

| Input | Invincible | Airborne | Attack | Recovery | Total | Hit | Block | Distance |
| --- | --- | --- | --- | --- | ---: | --- | --- | --- |
| 4KKK | 13–26 | — | None | 22 | 48 | — | — | Retreat 1.74 |
| 6KKK | 13–27 | 21–46 | 36–39 | 7 + 11 landing | 57 | 1,000, KD +44 | −3 | Reach 1.16 |
| 2KKK | 13–27 | 20–48 | 43–46 overhead | 2 + 11 landing | 59 | 1,100, KD +48 | +2 | Reach 0.56 |

[The community move guide](https://newkyu.blog.jp/archives/1086321959.html) describes 6KKK appearing in front of the opponent for a dropkick and 2KKK seeking the opponent from above for a hip drop. Both attacks can start in opposite corners. The numerical ranges above apply after the teleport. [Compare the first active frames](ingrid-tracking.png) and [inspect the stick poses](ingrid-tracking-poses.png).

**Crouching heavy punch (2HP)** advances through a low turn. The [gallery](https://lowekeyflexin.github.io/sf6-moves/ingrid/) shows the motion, [Ingrid Laboratory](https://sf6-ingrid-laboratory.tech/normal.html) describes the advance, and [dood](https://dood.gg/en/street-fighter-6/ingrid/Crouching%20Heavy%20Punch/) lists activity on frames 12–14 with 20 recovery frames. The orange arc marks the strike beyond the arm. The extra area exposed on a miss lasts through frame 34, following [Shoryu's whiff note](https://shoryu.site/character/ingrid). The arc and vulnerable area use estimated dimensions.

**Sun Veil.** The [counter windows](https://dood.gg/en/street-fighter-6/ingrid/frames/) are 6–20 for 22K and 1–20 for OD 22KK. Both recover for 35 frames and finish in 55 on a miss. The regular counter costs zero Drive. OD costs two bars and also catches throws. Against an idle opponent neither version attacks. Absorbing a projectile alone does not trigger a retaliatory strike.

[Shoryu](https://shoryu.site/character/ingrid) lists retaliations with 12/3/21 and 6/6/21 startup, active and recovery frames respectively. Both reach 1.70, stop for 12 and leave Ingrid at −3 on block. A hit gives 1,000 and KD +23 or 1,200 and KD +52 for OD. The listed animation totals of 45 and 40 exceed the sums of the strike phases. Verify trigger freeze and counter timing separately before scheduling those strikes.

**Heavy Sun Rise.** [The three active windows](https://sf6-genten.com/character/ingrid) are 27–29, 34–35 and 50–53. Recovery is 25 + 16 landing frames, ending on frame 94 before freeze. The move costs zero Drive and gives KD +28 on hit or punish. [Shoryu](https://shoryu.site/character/ingrid) gives −25 on block, a 1.647–3.553 reach interval, hitstop values of 7, 7 and 15, and **four** damage events on hit for 200 + 200 + 500 + 400 = 1,300. Only three attacks occur on block or whiff. [dood](https://dood.gg/en/street-fighter-6/ingrid/frames/) gives frame 76 for action on hit. The trainer uses frame 77 from FAT and Shoryu. The exact fourth contact and its separate freeze remain unverified.

## Practice model and limits

The trainer uses original stick-figure motion. The following choices are adjustable estimates. The [gallery index](../data/ingrid/gallery.json) is a set of links for comparison. Neither poses nor game rectangles were extracted from the clips.

- A Drive Rush cancel costs three bars. The [pinned input notes](../data/ingrid/README.md) describe the input buffer and +4 hitstun or blockstun on normals. The trainer queues an attack after the cancel press, preserves it across nine ticks of freeze and starts it after nine ticks of movement. The remaining momentum tapers over eight ticks for normals. This velocity profile and the earliest buffer edge are estimates.
- Drive recovery is a practice rule. Refill and gradual recovery wait for the current exchange to finish. Gradual recovery adds 0.01 bars per simulation tick. Always full waives costs, including sustained parry. Reset only preserves spent bars. Replay uses the recorded pre-refill balance.
- [Route checks](ingrid-routes.md) cover grounded cancels, the launcher and airborne follow-ups. The trainer places a linked damage event two ticks after the last freeze of heavy and OD Sun Rise. Only the three published attack windows are tested against hurtboxes.
- Single attacks start immediately. The trainer pairs the two light button presses up to two ticks apart in either order. They can overlap or roll from one to the other. Back or down-back during the pair selects a back throw. All other combinations require overlap. Three kicks share the same two-tick window. The trainer recomputes those ticks to avoid double charging resources or adding latency to the first button.
- Throws use a body-range check and a two-tick grace period after stun. The connected forward and back throws use 38 and 44 ticks of original movement after capture, with no separate freeze. The 30-tick reference total describes the miss. In the inspector, switch between **Show throw** and **Show whiff**. Purple marks a grab. Throw escapes and an attacking opponent during a throw are outside the model.
- Drive Impact shortens its stride at close range. Gold outlines show the armor window. The trainer models midscreen hit, block, whiff and grounded crumple with a 21-tick follow-up window. Wall splats, the later juggle, burnout stun and the opponent's Drive loss remain unmodeled.
- In free practice, enable **Dummy jabs during defense**. Start a fresh attempt with parry, Sun Veil or Drive Impact. The dummy aims for frame 10 and repeats on frame 22 against Impact. A jab needs an overlapping hurtbox to count. These scheduled probes exclude separate armor freeze, additional damage to P1, Perfect Parry and parry rewards. A held parry spends half a bar initially and 0.025 bars for each tick beyond the initial 12.
- Green outlines show parry or counter frames. Sun Veil uses the 55-tick waiting action until a probe connects. The resulting retaliation places the unresolved 10 ticks (regular) or 8 ticks (OD) before the published startup. This models a specific response to a jab. It does not simulate incoming projectiles or throws.
- Vanishing Sun hides the figure while fully invulnerable. The trainer places the attacking versions at body separation on frame 28, the first vulnerable tick. This sampling tick, spacing and the vertical paths are estimates. The target can leave the attack after reappearance. Each active tick checks for contact until the first hit. The preview uses a stationary opponent 380 trainer units away.
- The [juggle rules](../src/engine/juggle.js) read start, increase and limit values from each patch. The launch sets a count. The next attack must reach the airborne body in time and its first connecting window must allow the count. The hip drop requires a free launch. Landing precedes wake-up by an estimated 32 ticks on the two [ranged routes](ingrid-routes.md#two-crest-follow-ups), 38 on a two-hit grounded beam, 30 after air beams and 20 after heavy Sun Rise. The airborne hip strike takes five ticks after freeze to send the dummy to the floor for the bounce. Exact trajectories, landing frames and other juggle branches remain unverified.
- OD bursts use two bars, with individual hit opportunities distributed over the published active span.
