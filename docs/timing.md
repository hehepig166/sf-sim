# How to read a drill

The exercises assume a close, standing target, a regular hit on the first active frame and Classic inputs. Read directions as a number pad facing right. In `5MP > 2MP xx 236HP`, press medium punch standing, **link** a crouching medium punch after recovery, then **cancel** that punch by rolling down, down-forward, forward and pressing heavy punch.

## Count from the start of the move

Each tick is [1/60 of a second](https://w.atwiki.jp/sf6begin/pages/128.html). The offsets below start at zero. Both ends of each button window count. A buffered press can be earlier than the resulting move.

| Transition | Press at offset | Earliest follow-up start | Skill |
|---|---:|---:|---|
| `5MP > 2MP` | 27–32 | 31 | Wait for recovery |
| `2MK xx 236HP` | 3–19 | 17 | Finish the motion through contact |
| `2MP xx 236HP` or `214LK` | 1–20 | 17 | Reuse the crouch direction |
| `5HP xx 623HP` | 5–27 | 23 | Return to down-forward for the punch |

These are predictions from the [timing model](../src/engine/timing.js) with the [drill policy](../src/drills.js). They apply to the **final button** after a valid motion, relative to the start of the move on the left. A route can require more time to enter all its directions.

### Why the link has six possible presses

1. [Standing medium punch](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) first hits on frame 6, at offset 5. Its four active frames already include that first hit. The total is `5 + 4 + 11 = 20` frames. Adding 11 frames of hitstop puts the first free tick at 31.
2. [Crouching medium punch](https://shoryu.site/character/ryu) starts in 6 frames. With +7 advantage there are two valid starts, 31 and 32. Starting at 33 gives the target time to block. Reversing the order fails because the crouching punch is only +5.
3. The [four-frame input buffer](https://note.com/inn_the_haze/n/n9e4a34ea368c) lets a press at 27–30 start the punch at 31. A press at 26 is one tick early. This buffer applies to these links. Other situations such as wake-up have different rules.

### Why a cancel is earlier

Keep reading inputs during hitstop. A special can replace the remaining recovery. The [confirm interval](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) already includes hitstop. Adding that freeze again would train a late press. [Crouching medium kick](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Medium%20Kick/) has a 13-frame confirm, shorter than either medium punch. It hits at tick 7, so the last tick in its interval is `7 + 13 − 1 = 19`.

The trainer allows four ticks of pre-contact input and queues the special until the freeze ends. The drill window ends early enough for the next move to connect. Free practice and drills both execute a legal cancel even if it leaves a gap the dummy can block. That early allowance and the exact boundary convention are **training assumptions**. Direction recognition is a separate approximation. The [patch archive](https://dood.gg/en/street-fighter-6/patch-notes/) records a change from 11 to 9 frames between the final direction of a grounded quarter circle and its button. That figure says nothing about the total motion duration or an uppercut shortcut.

## Fidelity checks for the next patch

- Start with [the versioned data](../data/ryu/). The [December 17 adjustment list](https://dood.gg/en/street-fighter-6/patch-notes/) reports changes to standing heavy punch and kick **on block**. Their block values should change between snapshots while the normal-hit medium link stays fixed.
- In the matching game version, set block after first hit, turn on action timing, cancel timing, the frame meter and input history. Test the middle of each window, both edges and one tick outside each edge. Record the actual tick of the button, whether the follow-up starts and whether it combos. A successful cancel can still miss at distance.
- The [basic spinning finish](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) and [low kick into projectile](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Medium%20Kick/) have published examples. Other combinations here are timing exercises inferred from the data. The offline tests establish the arithmetic, and the browser checks cover keyboard and touch input, simulated gamepad events, stepping, snapshot changes and demo playback. Matching hardware input delay, real projectile travel, pushback, collision ranges and every in-game input shortcut would require separate measurements.

## Phase 2 · Ingrid

Start with one grounded link at zero stock. Then compare the same input with different stock counts or button holds. [Capcom’s character guide](https://www.youtube.com/watch?v=Rdlx9Ick920) and [the Sun Crest breakdown](https://esports.gg/news/street-fighter-6/ingrid-guide-combos/) motivate tracking **0–4 crests**, held-button duration and a separate projectile release tick. Add each rule with its first drill. [Ingrid’s December changes](https://update-tracker.org/en/topics/sf6/ingrid/) include a change from +1 to +2 on crouching medium kick and four extra frames for a specific aerial follow-up. Keep those values tied to their patch and move.
