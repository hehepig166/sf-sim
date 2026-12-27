# Ingrid combo checks

Select **Combo drills** and click the drill title. Each number below matches the menu. All routes start close with six Drive bars and normal hit. The last two drills supply two crests. The other checks start with none. Directions are relative to facing. PP uses light + medium punch and KK uses light + medium kick for the check. Any two kicks work for OD Sun Rise. The tests tap the super buttons.

## Sources and checks

- The [beginner discussion on r/StreetFighter](https://www.reddit.com/r/StreetFighter/comments/1xo3myz/beginner_with_ingrid/) suggested checking the back medium kick target, crouching medium punch into Sun Rise, and the two single-normal routes into Sun Flare. These are drills 7 and 9–11.
- [SF6 Genten](https://sf6-genten.com/character/ingrid) gives comparison totals for drills 13, 15 and 16. All three match at 1,370, 2,140 and 2,480. The target kick counts as two steps for subsequent damage scaling.
- [Goziline](https://goziline.com/archives/65776) covers the crouching jab chain, heavy kick link and beam into SA3 in drills 12, 14 and 21. Drill 22 isolates the ground portion of a jumping heavy kick route. Drills 19 and 23 isolate the OD Sun Rise path.
- [Ingrid Laboratory](https://sf6-ingrid-laboratory.tech/special.html) distinguishes the OD Sun Shot button pairs. [Dengeki](https://dengekionline.com/article/202605/74483) describes the second uppercut cancel in drill 18. [Earlier checks](ingrid.md#grounded-checks) cover the light and low-kick starters. The other drills isolate individual transitions for practice.

Run `node scripts/check-ingrid-routes.js` to replay the menu on both patches. The checker takes the demo's press times and feeds direction and button changes into free practice in each facing direction. It fails if any move is missing, blocked or misses, or if the two directions give different results. `node --test` also checks the expected hit counts and damage. The following totals are simulator results. Only the comparisons linked above have independent numerical targets.

| Drill | Classic input | Hits | Damage |
| ---: | --- | ---: | ---: |
| 01 | 2MK → 236MK | 3 | 1460 |
| 02 | 2MP → 5LK → 236LK | 3 | 1700 |
| 03 | 5LP → 5LP → 5LP → 236MK | 5 | 1470 |
| 04 | 5LP → 5LP → 5LK → 236MK | 5 | 1470 |
| 05 | 2MP → 214MP | 2 | 1500 |
| 06 | 5MP → 5MK | 2 | 1300 |
| 07 | 4MK → 5HP | 2 | 1500 |
| 08 | 4HP → 5HP | 2 | 1600 |
| 09 | 2MP → 236MK | 3 | 1800 |
| 10 | 5MK → 214MP | 2 | 1600 |
| 11 | 2HP → 214MP | 2 | 1700 |
| 12 | 2LP → 2LP → 2LP → 236MK | 5 | 1470 |
| 13 | 2LK → 5LP → 5LK → 236MK | 5 | 1370 |
| 14 | 5HK → 5LP → 5LK → 236MK | 6 | 2180 |
| 15 | 5MP → 5MK → 236MK | 4 | 2140 |
| 16 | 2MP → 5MP → 5MK → 236MK | 5 | 2480 |
| 17 | 5MP → 5MK → 214MP | 3 | 1930 |
| 18 | 4HP → 5HP → 236MK | 4 | 2560 |
| 19 | 5MK → 236KK | 5 | 2300 |
| 20 | 5MP → 5MK → 236PP | 4 | 2000 |
| 21 | 5MP → 5MK → 214MP → 236236P | 4 | 3930 |
| 22 | 2HP → 236PP → 236236P | 4 | 4600 |
| 23 | 5MK → 236KK → 236236P | 4 | 3900 |
| 24 | 5MP → 5MK → 236236K | 5 | 2630 |
| 25 | 2MK → 214MP | 2 | 1220 |

Drill 25 is December-only. The October dummy can block after 2MK. A negative test checks that gap. The higher risk heavy launcher also leaves a gap after an ordinary 2HP.

## Movement cues

[Compare the kick poses frame by frame](ingrid-poses.png). Each image uses the trainer's move inspector at a fixed scale and centers the fighter horizontally. The heel of the MP target follow-up peaks before F12 and descends during contact. Medium Sun Rise retracts its leg and turns between F17 and F35. Heavy leaves the ground at F50, while OD retains a support foot during the last kick. These are original poses with estimated joint positions.

## Free practice

Select **Free practice** and **Normal hit**. Set the distance and starting crests in **Training settings**. The arrows below separate actions. For 66, tap forward twice. For an air beam, finish the quarter circle with the punch while Ingrid is still in the air.

| Reset | Crests | Inputs | Trainer hits |
| --- | ---: | --- | ---: |
| Close | 0 | 2MP → Drive Rush cancel → 2HP → 236HK → air 214MP | 7 |
| Corner | 0 | 214PP → 236MK | 4 |
| Close | 1 | 214PP → 66 → 236MK | 5 |
| Close | 2 | 214PP → 66 → 236HK → air 214MP | 9 |
| Corner | 1 | 236HK → air 214HP → 236MK | 8 |

**Drive Rush cancel.** After crouching medium punch connects, release down and press both mediums or Shift at neutral or forward. Double-forward also works during the cancel window. The next normal can be entered while the screen freezes. Press down + heavy punch and look for **Drive Rush · queued**. Finish 236HK on the heavy punch contact. Heavy Sun Rise counts as two scaling steps for the next attack. [The seven-hit result](ingrid-air-beam.png) matches [Takukaku’s 2,623 damage route](https://takukakugamer.com/sf6-ingrid-combo/). Crouching medium kick also starts this route on the December snapshot.

**Heavy Sun Rise.** The first air action is on unfrozen frame 77 on hit. Start the motion during recovery and finish it at **Air beam now**. The last four recovery ticks accept an early button. The zero-crest medium beam works here. Light punch is a crest charge. A blocked or missed launcher gives no air action. [Shoryu](https://shoryu.site/character/ingrid) and [FAT](../data/ingrid/README.md) supply the timing used here. See [the one-frame source disagreement](ingrid-system.md#practice-model-and-limits).

**Beam into Sun Rise.** [The corner and one-crest examples](https://pachi-mea.com/sf6-wiki/11275/) and [Newkyu’s two-crest example](https://newkyu.blog.jp/archives/1086380776.html) use different distances. The wall limits horizontal carry. In open space the zero-crest OD beam pushes the target out of the close follow-up. Buffer 66 in the last four recovery ticks for the dash routes, then finish the kick command as the dash ends. At long range, use the teleport routes below.

Run `node --test tests/ingrid-links.test.js` for both snapshots and facings. The tests check each contact against the recorded positions and include early, late, blocked and out-of-range attempts. Flight paths, carry, the fourth kick contact and exact buffer boundaries are estimates. These checks cover selected launchers and follow-ups. Wall splats and full juggle behavior across the roster remain open.

Shining Sun uses three windows at F11–15, F30–36 and F48–50. Its 400, 500 and 1,000 damage split is estimated. Holding a kick through F30 and F60 with enough crests adds 400 each time on a confirmed hit. Cosmic Ray uses an estimated horizontal beam. Super meter is unlimited. These moves use original stick poses, with no cinematic playback. The [move table](https://sf6-genten.com/character/ingrid) lists aggregate damage, hold levels and active frames. The [versioned reference](../data/ingrid/README.md) documents the input data.

## Two-crest follow-ups

Select **Heavy beam into forward teleport** or **OD beam into hip drop** at the end of the drill menu. These are drills 26 and 27 in December, or 25 and 26 in October. Each starts with two crests. In free practice, select two starting crests and reset. [Newkyu’s guide](https://newkyu.blog.jp/archives/1086321959.html) describes these follow-ups. The route checker also runs them at opposite corners on both patches in both directions. The totals below are from the trainer.

| Opening | Classic input | Hits | Damage |
| --- | --- | ---: | ---: |
| Heavy Sun Flare | 214HP → 6KKK | 4 | 2,050 |
| OD Sun Flare | 214PP → 2KKK → 236MK | 7 | 3,410 |

After the beam hits, wait for **Link now** and press the direction with all three kicks. The trainer accepts forward teleport at F58–70 after heavy and down teleport at F62–78 after OD, measured from the beam input at F0. These windows include the four-tick input buffer and use [estimated landing times](ingrid-system.md#practice-model-and-limits). On a grounded starter, [Shoryu](https://shoryu.site/character/ingrid) also lists one-crest OD as a three-hit beam with a forward teleport follow-up.

Pressing early leaves the beam in recovery. If the player has recovered and the dummy has already landed by the first active frame, the teleport still comes out and misses. In the second route the airborne hip strike bounces the opponent, allowing medium Sun Rise after landing. The trainer checks contact against an estimated arc and rejects follow-ups that arrive after the juggle ends. The corner checks above cover beam follow-ups. Longer extensions still need measurements.
