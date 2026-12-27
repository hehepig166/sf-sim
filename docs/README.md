# Engine scope and validation

| Read in order | What it establishes | Confidence |
| --- | --- | --- |
| [1. Data sources](sources.md) | Source revision, conflicting values, patch differences and update process | Reproducible imports with reviewed overrides |
| [2. Inputs](inputs.md) | Direction history, command overlap, button edges and Classic controls | Mix of documented and observed timings |
| [3. Timing](timing.md) | Startup, freeze, first actionable tick, links and cancels | Calculated boundaries |
| [4. Contact](contact.md) | Both action clocks, counter bonuses, block recovery, chains and damage | Checked against example totals and public observations |
| [5. Route audit](routes.md) | Combo evidence, recovery skipped, target branches and Drive cancels | Published examples and explicit estimates |
| [6. Spacing and collision](collision.md) | Hitbox references, jab pushback, cross-ups, Shoryuken and a comparison plan | Original geometry checked against selected examples |
| [7. Ingrid](ingrid.md) | Clip groups, measured variants, Sun Crests and comparison routes | 59 modeled entries and 14 reference-only entries |
| [8. Ingrid system moves](ingrid-system.md) | Throws, Drive Impact, counter windows and conditional attacks | Timing comparisons and missing observations |

## One drill, from button to damage

At full speed a tick lasts 16⅔ ms. The engine and pose sampler use the same simulation tick, independent of display refresh. The browser samples a fixed clock on input and paint. It continues to read directions and button edges during hitstop. The input reader resolves a command. The session checks execution timing, and the defender's first actionable tick determines whether the next strike links. At point-blank range a grounded move with startup `s` beginning on tick `t` makes first contact at `t + s − 1`.

For an example run `node scripts/trace.js 3 2026-12-17`. The script feeds the demo's button decisions through the same session as a drill and prints one JSON object per tick. The first strike starts at 0. Ready counts describe the remaining time to ordinary recovery, excluding any future cancellation.

| Tick | Event | Why it matters |
| ---: | --- | --- |
| 0 | Standing medium punch starts | The first active frame is the sixth frame |
| 5 | First contact, 600 damage | Hitstop occupies 6 through 16 |
| 29 | Crouching medium punch is pressed | The input falls in 27–32 and queues until 31 |
| 31 | The crouching punch starts | An input on 32 would instead start on 32 |
| 36 | Second contact, 1,200 damage so far | The dummy would have recovered at 38 |
| 41 | Heavy fireball is pressed | The command is accepted during hitstop |
| 48 | Fireball startup replaces punch recovery | Cancellation and combo validity are separate checks |
| 59 | Fireball connects for 560 | Total damage reaches 1,760 |
| 93, 95 | Dummy, then attacker, can act | The final move is −2 at this distance |

The CPU meter distinguishes hitstop, hitstun, blockstun and knockdown. A gap in a string lets the dummy guard. A missed input during a drill reports the attempted button timing. A whiff uses whiff recovery and disables contact cancels. The pose rig interpolates local joint targets and reads action phase from the engine. It contains no frame counts or collision decisions.

## Movement and spacing

[Movement](../src/engine/movement.js) uses one world clock per session. Idle movement continues between attempts. The attack counter starts at the first button and the demo records the resulting positions for frame stepping. The camera can pan horizontally. Its scale and floor depend only on viewport size. Contact is calculated in world coordinates before drawing.

- The current training scale is 112 world units per source unit. Roots start 164 units apart. The collision minimum is 148 units and the stage edges are ±896. The reach limit uses `148 + 112 × (range − 0.32)`. The offset, widths and boundaries are estimates.
- Walking uses the distance per tick from the selected snapshot. A dash uses its listed duration and distance with a decelerating curve. A jump has four preparation ticks, 38 ticks in a parabolic arc and three landing ticks. During descent overlapping fighters separate over eight ticks. Facing changes on landing. An ordinary jump allows one normal. Satellite Leap is a target follow-up to an airborne heavy kick.
- [Melee contact](collision.md) checks each projected active tick for an overlap between a strike and the standing target. Pushback depends on the move and outcome. Ordinary recoil takes six unfrozen ticks and transfers to the attacker at the corner. [Ingrid’s advancing kicks](ingrid.md#corner-carry) carry the dummy between strikes. Knockback on the final hit stops at a wall. Projectile arrival still uses a distance estimate.
- The simulator has six Drive bars. A cancel spends three and adds a shared freeze and a moving phase. Reset restores the bars. See the [Drive assumptions](routes.md#cancel-drive-rush).

## Frame meter and display timing

The [80-cell meter](https://zenn.dev/shiryutech/articles/sf6-frame-meter-shimmy) wraps at the right edge. The trainer writes the attacker and defender into matching columns. At F80 the first column shows F80 while columns 1–79 still show F1–F79 at lower brightness. The ruler stays fixed, and the playback counter shows the absolute frame. Pointer input remembers the displayed frames at the start of a drag.

At 1×, [the simulation clock](../src/engine/clock.js) advances 60 ticks per second. The stage presents a changed tick once, with additional redraws for resizing or inspecting a paused frame. Gamepad polling and timestamped inputs still run between paints. In Chrome with simulated refresh rates of 60, 75, 90, 120, 144, 165 and 240 Hz, the fight canvas drew 60 times in a second. At 30 Hz it drew 30 times while the simulation still advanced 60 ticks. These are controlled timing checks. Real throughput depends on display refresh and browser scheduling.

## Browser timing check

In a local headless Chrome run at 1440 × 900, the first drill played with a median animation callback interval of 16.7 ms and a 95th percentile of 16.8 ms over 150 intervals. No interval exceeded 25 ms. A separate batch of 4,000 attempts across the eight routes processed 475,000 simulation ticks including state inspection in about 184 ms after warmup. The batch excludes input devices, drawing, network time and presentation. These figures describe this run only. To compare machines, run the same eight routes cyclically in a foreground page, measure the simulation batch with `performance.now()`, then measure successive `requestAnimationFrame` timestamps during a demo. A high-speed camera or device timestamps are still needed for physical input latency.

## What still needs measurement

The tests check the consistency of this model. They cannot establish parity with an unrecorded game session.

| Priority | Open question | Evidence needed |
| --- | --- | --- |
| 1 | Which command, button and freeze boundaries match at 60 Hz? | Record input history, cancel indicators and both frame meters at the same game version. Compare the center, both edges and adjacent failures for each drill. Keep successful and failed traces. |
| 2 | Does a legal cancel actually reach? | Compare the same sequence at several starting ranges and on later active frames. Measure pushback and projectile arrival using visible training markers. |
| 3 | Which branches need new state? | Measure chains, landing and Drive cancels, then add launch, OD, Denjin and supers one route at a time. Keep resource costs, freeze, movement and scaling as separate observations. |
| 4 | Which Ingrid timings change in the air or with crests? | Compare zero-stock and two-stock casts, then vary the button release tick and jump direction. See [Ingrid notes](ingrid.md). |

No reference game recordings were available during this pass. Where counts disagree, keep the original source and a dated correction. [The training-mode measurement procedure](https://note.com/gigi5308/n/n89289d847ba6?hl=en) gives an independent way to establish the final accepted input. Counting the contact tick or starting immediately after it can shift an edge by one. The current assumption uses `contact + confirm − 1` inclusive with four ticks of pre-contact allowance. A matched trace should decide this before widening any window.
