# Contact, recovery and damage

These checks concern Classic controls at point-blank range against a grounded target. The first active frame connects. The trainer selects an outcome for the opening move. Later strikes in an uninterrupted combo hit normally. The examples below are predictions from [the data snapshots](sources.md) and the [timing conventions](timing.md). In-game input recordings would be needed to validate exact button boundaries.

## The first frame each fighter can act

Count from tick zero and keep the attacker's recovery separate from the defender's reaction. A character is free **on** their end tick. A follow-up must land **before** the defender's end tick to keep a combo going.

| Outcome | Attacker | Defender | Damage |
| --- | --- | --- | --- |
| Hit | First active tick + active duration + hitstop + recovery | Attacker end + on-hit advantage | Base, then combo scaling |
| Counter hit | Same as hit | Add 2 ticks to the usual on-hit advantage | 120% on the opening strike |
| Punish counter | Same as hit for ordinary reactions | Add 4 ticks to the usual on-hit advantage | 120% on the opening strike |
| Block | Use block recovery where specified | Attacker end + on-block advantage | Zero in ordinary guard |
| Whiff | No hitstop, use whiff recovery where specified | Free throughout | Zero |

[Counter rules](https://hiyoko-lab.com/streetfighter6_hiyoko/explanation_counter/) describe striking an opponent during startup or recovery. [Ryu's punish values](https://www.gamemall.org/en/games/feature/street-fighter-6/characters/ryu/data?tab=frames) corroborate +11 for 5MP, +9 for 2MP and +8 for 5HP. The simple bonus excludes [5HK's punish crumple](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Kick/), [2HK's knockdown](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Heavy%20Kick/) and special-move starters. Blockstun can sustain a gapless blockstring without adding hits. Burnout chip, Drive changes, airborne reactions and wake-up timing require separate rules. [The system guide](https://steamcommunity.com/sharedfiles/filedetails/?id=2989488745) describes the additional effects.

**Hitstop pauses the animation. Hitstun determines when the target can act.** [Measurements of normal hits and guard](https://teram-sf6.hateblo.jp/entry/2025/02/02/214736) support 9, 11 and 13 ticks of freeze for most lights, mediums and heavies. Use per-move values, including 9 for 2MK. [Mayuge's measurements, section 1-16](https://www.mayuge-purys.com/entry/2024/04/04/【スト6】バトルシステム全般の細かい仕様につい) report unchanged hitstop on ordinary counter reactions. A [separate Ryu test](https://teram-sf6.hateblo.jp/entry/2023/06/17/233823) found 13 ticks under all four contact conditions for 6HK. Neither study validates every move on the December patch. Continue sampling inputs during the freeze. A published special-confirm duration [already includes hitstop](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/).

A [Hadoken](https://dood.gg/en/street-fighter-6/ryu/frames/) occupies the thrower for 47 ticks. Keep the projectile's impact freeze on the target. Adding it to the thrower's recovery would inflate that 47-tick duration. The projectile hits on release at close range. Beyond 235 training units the model adds travel at an estimated 25, 30 or 36 units per tick for light, medium or heavy. That delay affects the defender and can break a combo.

## Boundary examples

- **5HP into 2MP.** Contact occurs at tick 9. Five active ticks, 13 frozen ticks and 18 recovery ticks make the attacker free at 45. Defender end is 49 on hit, 51 on counter and 53 on punish. A six-frame 2MP starting at 45 lands at 50. It fails on hit, connects only at start 45 on counter, and connects at starts 45–47 on punish. An eight-frame 2MK fits only at start 45 on punish. [The 5HP move guide](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/) describes both counter routes.
- **5HP on block.** October gives attacker end 45 and defender end 43. The [December patch](https://dood.gg/en/street-fighter-6/patch-notes/) adds one recovery frame on block and changes advantage to −3. The new ends are 46 and 43. Adding another tick to the defender would count the change twice.
- **5HK on block.** [Shoryu](https://shoryu.site/character/ryu) lists 22 recovery on block and +1 for the earlier version. [December's move list](https://dood.gg/en/street-fighter-6/ryu/frames/) lists 20 recovery and +3. Using those figures gives attacker ends 50 and 48 respectively, with defender end 51 both times. Verify the December recovery split in training mode since the notes specify only the advantage change.
- **5MP on whiff.** The [two extra frames](https://dood.gg/en/street-fighter-6/ryu/frames/) give 13 recovery, so the attacker is free at 22. On hit the same move ends at 31 due to 11 ticks of hitstop and 11 recovery.

## Light chains

[The Ryu table](https://shoryu.site/character/ryu) marks 5LP, 2LP and 2LK as chainable. Exclude 5LK. On normal hit 2LK (+3) needs a chain into 2LP (4 startup). Both punches are +4, so a player can also [link a four-frame jab after recovery](https://note.com/inn_the_haze/n/n9e4a34ea368c). A missed rapid cancel may still produce a valid link. An immediate special cancel and a rapid cancel have different timing. [Pushback and distance](collision.md#light-attacks) determine whether another light can reach.

A useful calibration is to try the next light four ticks before the outgoing move would end. [Mayuge's Drive Impact test](https://www.mayuge-purys.com/entry/2024/04/04/【スト6】バトルシステム全般の細かい仕様につい) places the third hit of 2LK → 2LP → 2LP on frame 26 against a simultaneous Drive Impact. Subtracting four from each of the first two totals gives `(16 − 4) + (14 − 4) + 4 = 26` frames excluding shared pauses. This also predicts a one-frame gap when a blocked jab chains into another jab, consistent with [a light-chain frame trap](https://www.gamemall.org/en/games/feature/street-fighter-6/characters/ryu/data). The aggregate test cannot determine the two cancel points individually. Exact early and late button limits remain unverified.

## Damage checks

[The scaling table](https://tatsujin.blog/sf6/beginner/damage-scaling/) starts ordinary routes at 100%, 100%, 80%, 70%, then falls by ten percentage points per move to a 10% floor. A light or cancelable 2MK starter uses 100%, 80%, 70%, 60% and so on. Apply the starter penalty only when the move opens the combo. Count damage on contact. These checks use one-hit moves and no resources.

| Route | Expected damage | Evidence |
| --- | ---: | --- |
| 5MP → 2MP xx 214LK | 600 + 600 + 720 = 1,920 | [Published combo](https://dood.gg/en/street-fighter-6/ryu/Standing%20Medium%20Punch/) |
| 2LP → 2LP → 5LP xx 214LK | 300 + 240 + 210 + 540 = 1,290 | [Published combo](https://dood.gg/en/street-fighter-6/ryu/Standing%20Light%20Punch/) |
| 2LP → 2LP → 5LP xx 623HP | 300 + 240 + 210 + 840 = 1,590 | [Published combo](https://dood.gg/en/street-fighter-6/ryu/Standing%20Light%20Punch/) |
| 5MP → 2MP xx 236HP | 600 + 600 + 560 = 1,760 | Derived |
| 2MK xx 236HP | 500 + 560 = 1,060 | Derived |
| 5HP xx 623HP | 800 + 1,400 = 2,200 | Derived |
| Counter or punish 5HP xx 623HP | 960 + 1,400 = 2,360 | Derived |

## Drive timing presets

Free practice isolates two conditions. **Drive Rush hit** starts on the first frame of a normal after a raw rush. Its opening normal has [four extra frames of advantage](https://dood.gg/en/street-fighter-6/ryu/how-to-use/). This makes 5MP +11 and permits a 10-frame 5HP. Subsequent attacks use ordinary advantage. **Burnout block** adds [four frames of blockstun](https://www.fightinggameguide.com/sf6.html) on every guarded strike. A −1 jab becomes +3. The damage readout counts only successful hits and omits burnout chip.

These presets skip the approach itself. The separate [Drive Rush cancel](routes.md#cancel-drive-rush) spends bars, applies nine ticks of shared freeze and scales subsequent damage. Passive regeneration, armor and parry interactions remain unmodeled. Blocking an uppercut currently shares its first-contact freeze with normal hit in the trainer. The trainer uses [separate late uppercut damage and freeze](collision.md#shoryuken). Guard-specific freeze and the precise transition to a late hit remain unverified.
