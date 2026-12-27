# Ryu spacing and contact

The public references give us timings, ranges and examples of what connects. I could not verify a current, openly reusable set of Ryu's attack and hurt rectangles for every animation frame. The trainer uses original geometry. Its tests measure consistency with the selected data and the examples below. The exact boundaries still need independent measurements.

## Where to look

| Reference | Useful for | Limitation |
| --- | --- | --- |
| [Shoryu's Ryu page](https://shoryu.site/character/ryu) | Move-level Hitbox controls, reach, hitstop, conditional recovery and change history | Check the displayed patch. Historical pushback measurements can change. |
| [FAT](https://fat.fullmeter.com/framedata/SF6/Ryu) and [pinned measurements](sources.md) | Versioned startup, active windows, damage, movement, ranges and conditional notes | A single horizontal reach does not specify the shape, height or movement of a box. |
| [dood move guide](https://dood.gg/en/street-fighter-6/ryu/how-to-use/) and [light punch examples](https://dood.gg/en/street-fighter-6/ryu/Standing%20Light%20Punch/) | Cross-up choices, relative pushback and practical light chains | A working combo confirms one setup. Spacing, opponent and patch matter. |
| [colefoster/sf6-remake](https://github.com/colefoster/sf6-remake#Set-up-the-geometry-data) | Open-source headless interaction tests and a frame viewer | The repository explicitly excludes per-frame hitbox and hurtbox geometry. |
| [PsychoDrive](https://github.com/PsychoDrive-Dictator/psychodrive) | A simulator with an input timeline | Requires game ownership and describes partial support. |
| [SF6 Tools](https://github.com/Wael3rd/SF6_Tools) | PC training tools for observing distance and interactions | A local observation tool, separate from a versioned public dataset. |

[Ultimate Frame Data](https://ultimateframedata.com/sf6/) displayed a removal notice. I could not verify the current contents of [SF6Frames](https://sf6frames.com/ryu) or [SF6Boxes](https://sf6boxes.com/) during this review. The trainer has no runtime dependency on these services.

## Inspect a contact

Press **B** in free practice or a demo. Red shows each melee attack, orange marks the box that connected, blue shows vulnerable areas and gray marks body width. Press **Space** to pause, then **.** to step. Camera scale stays constant for a given viewport. The floor and grid provide a stable reference.

[The action clock](../src/engine/track.js) counts from one and pauses in hitstop. [The spatial check](../src/engine/spatial.js) projects the locked part of a move against the passive dummy on a copy of the movement state. This includes recoil still pending when the next button is pressed. On each active tick, [the collision test](../src/engine/geometry.js) checks for positive overlap with the standing target. It records at most one contact per strike window. Rendering uses the same joint targets and clock. A later cancel can remove a planned hit.

For an uppercut trace, run `node scripts/trace.js 5 2026-12-17 --boxes`. Each line contains the session frame, the unfrozen move tick and, during a move, the fighter's height above ground and attack rectangles. Rectangle coordinates use the floor as zero with negative values above it. The height field includes uppercut lift, while the separate movement coordinate `y` tracks ordinary jumps.

The dummy keeps a stable head, torso and leg profile through standing hitstun and blockstun. Reactions are illustrative. The player's moving hurtboxes follow the limbs. The dummy cannot attack, so incoming strikes and late uppercut hits on high targets have only synthetic tests. Projectiles use estimated travel time. The forced Whiff setting overrides overlap.

### Light attacks

The [published close routes](https://dood.gg/en/street-fighter-6/ryu/Standing%20Light%20Punch/) include two crouching jabs and a standing jab canceled into light Tatsumaki (1,290 damage) or heavy Shoryuken (1,590). We found no evidence for a universal three-hit cap. [An older spacing test](https://note.com/rustyneon/n/nd3cb1181e6a5) also illustrates how standing and crouching punches can differ after a jump.

The estimates below describe the trainer. Starting distance is measured between the fighters' roots, in world units. Each test repeats the same button, immediately buffering the next light with no walk.

| Starting distance | 5LP hits | 2LP hits | 2LK hits |
| --- | ---: | ---: | ---: |
| 148, closest | 3 | 3 | 3 |
| 164, reset | 3 | 3 | 3 |
| 186 | 2 | 2 | 2 |
| 217 | 1 | 1 | 1 |

[Shoryu](https://shoryu.site/character/ryu) records a change from 0.378 to 0.333 for a blocked 5LP. On hit, 5LP, 2LP and 2LK currently push by 0.24, 0.22 and 0.27 source units respectively over six unfrozen ticks. These are fitted values. The corner returns excess displacement to the attacker. Walking back into range permits another hit.

### Jump clearance and walls

Both fighters use the [selected movement snapshot](../data/README.md) for the free jump. A forward jump travels 1.90 distance units, or 212.8 trainer units. A backward jump travels 1.52. If up arrives first, the trainer accepts a diagonal through the four preparation ticks. After lift-off a horizontal input cannot steer the jump. The input tolerance is a trainer choice.

A standing pair of stick figures takes 148 trainer units of space. Using that visual width for crossover also counted the extra space between the figures as distance to jump. We now estimate the close pushbox spacing at 0.66 distance units, using [a point-blank Ryu example](https://github.com/colefoster/sf6-remake) as a proxy for both fighters. The jump accounts for the drawing padding as it passes the standing body. From a gap of 280 the attacker can clear the dummy. From 300 the attacker lands in front. We reserve half the estimated contact width behind the dummy for a side switch. A stationary dummy against the wall stays in the corner, consistent with [this player discussion](https://www.reddit.com/r/StreetFighter/comments/1j86i95/). These are test cases for the model. Ingrid’s exact thresholds still need measurements.

[An independent carry comparison](https://note.com/finalmmin/n/n6b59f774c747) divides the training floor into eight large squares. The [medium Sun Rise image](https://sf6-ingrid-laboratory.tech/image/special/sunrise-M-hit.webp) shows 20 small intervals per large division. At our estimated ten intervals per source unit, four large squares from center to either wall give 896 trainer units. The thin floor marks track world position when the camera pans. The camera keeps a fixed scale through the jump. Exact wall offsets and maximum on-screen separation are unverified.

### Cross-ups

[The move guide](https://dood.gg/en/street-fighter-6/ryu/how-to-use/) describes narrow rear coverage for jumping light kick and wider coverage for jumping medium kick. The trainer gives both kicks a rear heel box. The attacker's side at contact controls guard and recoil. Facing changes on landing. Very early swings can miss overhead.

At reset, set the dummy to **Hold right**, tap forward jump and press medium kick about half a second after takeoff input. A rear hit scores 500. Repeat with **Hold left** to block the same attack. **Block** guards both sides. The exact crossover distances and the guard switch tick are estimates.

### Shoryuken

These values use [FAT's timing notes](../data/README.md#conditional-contacts). All ranges are inclusive. The late threshold counts active frames only. The last twelve recovery ticks are grounded and already included in the total.

| Strength | Active | Airborne | Protected against air strikes | Early damage / freeze | Late from | Total before freeze |
| --- | --- | --- | --- | --- | --- | ---: |
| Light | 5–14 | 7–35 | 1–14 | 1,100 / 15 | 4th active | 47 |
| Medium | 6–15 | 8–45 | 1–9 | 1,200 / 15 | 4th active | 57 |
| Heavy | 7–16 | 9–50 | 1–8 | 1,400 / 20 | 3rd active | 62 |

Late contact uses 800 damage and 13 ticks of freeze. Strength changes the height and forward travel of the original arc. Both are estimates. [dood](https://dood.gg/en/street-fighter-6/ryu/Shoryuken/) and [Genten](https://sf6-genten.com/character/ryu) support −36 on block for heavy, while FAT and Shoryu report −39. See [the reviewed correction](sources.md#what-changed). The end of airborne status and the late-hit thresholds also warrant frame-by-frame checks.

## Next comparisons

Record ordinary 60 fps training footage with the patch, opponent, side, starting grid position, held direction, input history and both frame meters visible. Use the first startup tick as the origin. Keep a success and an adjacent failure for each boundary.

1. Repeat jabs at point blank and after fixed backward walks. Compare the first miss, on hit and on block, at midscreen and in the corner.
2. Vary jump distance and kick timing one tick at a time. Compare hit side, guard, first actionable landing frame and follow-up reach. Use a jumping heavy kick as a negative control.
3. Compare all three uppercuts on hit, whiff and block. Record first contact, freeze, lift, first grounded frame, recovery and damage against a jumping target.

Footage can establish outcomes and bound the usable range. Several different rectangles could produce the same visible result. Keep those uncertainties separate from [the automated checks](../tests/geometry.test.js).
