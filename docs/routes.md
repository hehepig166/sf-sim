# Ryu route audit

These checks use Classic controls, no Denjin stock, normal hits on a standing dummy, first active frame and point-blank spacing. They compare the original five drills against public examples and the [timing model](timing.md). No in-game capture was available for this audit. The checks cover timing and route selection. They cannot establish the maximum valid range of an attack.

## The five starting routes

Read `>` as a link after recovery, `xx` as a special cancel and `~` as a target-combo follow-up. The damage column is calculated from the [scaling rules](contact.md#damage-checks).

| Route | Damage | Evidence and recommendation |
|---|---:|---|
| `5MP > 2MP xx 236HP` | 1,760 | The [medium link](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) and [heavy projectile cancel from 2MP](https://dood.gg/en/street-fighter-6/ryu/how-to-use/) are supported separately. The complete sequence is inferred. Use it to practice switching from link timing to cancel timing. |
| `5MP > 2MP` | 1,200 | [Published link](https://sf6-lab.net/fighters/ryu/combo). Wait through the first punch's recovery. Pressing the second punch at impact is too early. |
| `2MK xx 236HP` | 1,060 | [Published low kick cancel](https://www.gamemall.org/en/games/feature/street-fighter-6/characters/ryu/combos). This is a good first drill. Hold down for the kick, roll through down-forward to forward and press heavy punch. |
| `5MP > 2MP xx 214LK` | 1,920 | [Published three-hit route and damage](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/). The first step is a link. During the second punch, roll back and finish with light kick. |
| `5HP xx 623HP` | 2,200 | [Recorded as part of a longer route](https://www.youtube.com/watch?v=bdYgtr4wxjc). Start with neutral HP. Holding forward before the first button changes the normal. |

For a documented alternative to the three-hit projectile route, [the beginner list](https://www.gamemall.org/en/games/feature/street-fighter-6/characters/ryu/combos) includes `5MP > 2MP xx 623HP` (2,320 calculated). For a chain, [the light routes](https://dood.gg/en/street-fighter-6/ryu/Standing%20Light%20Punch/) include `2LP → 2LP → 5LP xx 214LK` (1,290). The first two transitions there are rapid cancels.

## How to see a cancel

Count from zero. Tick 0 is the start of the move on the left. A command buffered during contact waits for the freeze to end. Compare the **actual follow-up start** against the first tick on which the opener could normally act again.

| Transition | First impact | Contact through last confirm tick | Earliest special start | Normal recovery ends | Recovery and active ticks skipped at earliest start |
|---|---:|---:|---:|---:|---:|
| `2MK xx 236HP` | 7 | 7–19 | 17 | 38 | 21 |
| `2MP xx 236HP` or `214LK` | 5 | 5–20 | 17 | 33 | 16 |
| `5HP xx 623HP` | 9 | 9–27 | 23 | 45 | 22 |

[Goziline’s Ryu measurements](https://goziline.com/archives/54663) report elapsed times of 12, 15 and 18 frames for these starters. Counting the impact tick as well gives the 13, 16 and 19 ticks in [the frame tables](https://shoryu.site/character/ryu). The trainer's pre-contact queue is an additional assumption.

For example, start `5MP` on tick 0 and press `2MP` on tick 29. It starts at 31, hits at 36 and would finish at 64. A valid special pressed on tick 41 can start at 48. A 12-frame finisher contacts at 59. If a recording shows the special starting at 64, it missed the cancel. An input at 52 has missed the 2MP confirm interval by one tick. A legal off-route special should still be distinguishable from a failed motion and from a failed exercise.

## Target combos

Each follow-up has its own move data. Pressing HK as a target-combo continuation selects a different attack from standing HK.

| Follow-up | Startup / active / recovery | Hitstop | Hit / block | Base damage |
|---|---|---:|---|---:|
| `5HP ~ HK` | 9 / 4 / 20 | 13 | KD +39 / +3 standing | 1,000 |
| `5MP ~ LK` | 5 / 3 / 16 | 10 | +1 / −4 | 300 |
| `5MP ~ LK ~ HK` | 17 / 4 / 20 | 13 | KD +36 / −8 | 900 |

The [earlier table](https://shoryu.site/character/ryu) supplies hitstop and knockdown values. [December 17 adjustments](https://dood.gg/en/street-fighter-6/patch-notes/) changed High Double Strike on standing block from −8 to +3 and adjusted pushback and the second hitbox. [Crouching guard](https://dood.gg/en/street-fighter-6/ryu/High%20Double%20Strike/) can still make the second strike miss. Expected full-route damage is 1,800 for the double and 1,620 for the triple.

- [Standing HP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/) has **22 ticks** to confirm the target continuation versus 19 for a special. Contact at 9 gives a last confirm tick of 30.
- [Standing MP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) has **18 ticks** to confirm LK versus 16 for a special. Contact at 5 gives a last confirm tick of 22.
- **Estimated execution timings.** Starting the follow-ups on ticks 30 and 22 respectively is a model choice. For the triple, LK then hits at 26. Its 23-frame total, 10-frame freeze and +1 advantage put the defender's first free tick at 56. A 17-frame HK must start by tick 39 to connect. This upper bound does not establish the exact input window for the third button.

## Cancel Drive Rush

[The input changes](https://dood.gg/en/street-fighter-6/patch-notes/) allow forward twice or neutral/forward plus parry. [The Ryu tables](https://dood.gg/en/street-fighter-6/ryu/frames/) list nine frames of shared screen freeze and an attack from rush frame 10. A cancel costs three bars. [Crouching MK](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Medium%20Kick/) waits through the remaining active ticks before the rush, giving +11 on hit and +4 on block. An immediate special cancel can start earlier. For 5HP, [Dood](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/) and [Shoryu](https://shoryu.site/character/ryu) differ by a tick on rush advantage. Check that boundary in the intended game version.

An [in-combo rush](https://tomugg.com/sf6damage/) applies a single 85% multiplier to subsequent scaling percentages, rounded down. An ordinary route with rush after the opener progresses through 100%, 85%, 68%, 59% and 51%. [Repeated rushes](https://tatsujin.blog/sf6/beginner/damage-scaling/) do not stack that penalty. Opening with a raw rush is a separate condition.
