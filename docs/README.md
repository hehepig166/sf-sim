# Engine scope and validation

| Read in order | What it establishes | Confidence |
| --- | --- | --- |
| [1. Data sources](sources.md) | Source revision, conflicting values, patch differences and update process | Reproducible imports with reviewed overrides |
| [2. Inputs](inputs.md) | Direction history, command overlap, button edges and Classic controls | Mix of documented and observed timings |
| [3. Timing](timing.md) | Startup, freeze, first actionable tick, links and cancels | Calculated boundaries |
| [4. Contact](contact.md) | Both action clocks, counter bonuses, block recovery, chains and damage | Checked against example totals and public observations |

## One drill, from button to damage

At full speed a tick lasts 16⅔ ms. Animation, wall time and display refresh never supply move data. The browser samples a fixed clock on input and paint. It continues to read directions and button edges during hitstop. The input reader resolves a command. The session checks execution timing, and the defender's first actionable tick determines whether the next strike links. A move with startup `s` beginning on tick `t` makes first contact at `t + s − 1`.

For an example run `node scripts/trace.js 1 2026-12-17`. The script feeds the demo's button decisions through the same session as a drill and prints one JSON object per tick. The first strike starts at 0. Ready counts describe the remaining time to ordinary recovery, excluding any future cancellation.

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

## What still needs measurement

The tests check the consistency of this model. They cannot establish parity with an unrecorded game session.

| Priority | Open question | Evidence needed |
| --- | --- | --- |
| 1 | Which command, button and freeze boundaries match at 60 Hz? | Record input history, cancel indicators and both frame meters at the same game version. Compare the center, both edges and adjacent failures for each drill. Keep successful and failed traces. |
| 2 | Does a legal cancel actually reach? | Compare the same sequence at several starting ranges and on later active frames. Measure pushback and projectile arrival using visible training markers. |
| 3 | Which branches need new state? | Test rapid chains, launch and landing, then OD, Denjin, supers and Drive cancels one route at a time. Keep resource costs, freeze, movement and scaling as separate observations. |
| 4 | Which rules transfer to Ingrid? | Start phase two with a zero-stock grounded control. Vary stock and release timing only after reproducing that control. See [Ingrid notes](timing.md#phase-2--ingrid). |

No reference game recordings were available during this pass. Where counts disagree, keep the original source and a dated correction. [The training-mode measurement procedure](https://note.com/gigi5308/n/n89289d847ba6?hl=en) gives an independent way to establish the final accepted input. Counting the contact tick or starting immediately after it can shift an edge by one. The current assumption uses `contact + confirm − 1` inclusive with four ticks of pre-contact allowance. A matched trace should decide this before widening any window.
