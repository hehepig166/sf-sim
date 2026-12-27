# Classic input recognition

This is a reference for Classic drills. The [command reader](../src/engine/input.js) resolves a button press to a move. The [timing model](timing.md) then checks whether that move could start and connect. A correct motion can finish too late for a cancel. Conversely, a missed diagonal can produce an ordinary punch at the right time.

## Which clock matters?

Use ticks at 60 Hz, including hitstop. Facing right, `2` is down, `3` down-forward, `6` forward, `4` back, `1` down-back and `5` neutral. Record direction changes and the time each direction was held. Neutral consumes time even when it contributes no command step.

| Input | Evidence | How to use it |
|---|---|---|
| Grounded `236` and `214` | [May 2024 patch notes](https://www.shacknews.com/article/139959/street-fighter-6-version-202405-patch-notes) reduced the final direction-to-button allowance from 11 to **9 frames**. Air commands retained 11. | Test a button on the final direction, then 9 and 10 ticks later. Keep the time to roll through the directions separate. |
| `623` uppercut | [Player measurements](https://kasayasak.hatenablog.com/entry/2026/12/19/162409) report **7 frames per transition**, including the last direction to punch. Count the first direction from its last held tick. | A long walk followed by a quick `23P` can work. A long neutral pause after releasing forward can expire it. This account concerns Ken before the December update. Test the same boundaries with Ryu. |
| `236236` or `214214` | [September 2023 patch notes](https://mp1st.com/news/sf6-update-1-000-005-for-sept-26-strikes-out-to-add-aki) give **9 frames** for the first down to down-forward in the forward example. Ten expires that step. | The example covers one transition. Extrapolating to every step or the final button needs verification. |
| Normal link | [Training-mode explanation](https://note.com/inn_the_haze/n/n9e4a34ea368c) describes **4 early ticks** plus the first actionable tick. | Queue a valid input through recovery. Link slack can extend the window further. |

These numbers describe different intervals. The [trainer settings](../src/drills.js) also include a limit on the entire quarter-circle motion and early cancel allowances. Those are tunable estimates. The table gives test targets, including commands outside the playable subset.

## Ambiguous inputs

- **Overlapping directions.** A crouching kick can supply the first `2` in `2MK,36HP`. A fast `6236P` normally gives the uppercut even though the last three directions form a quarter circle. Rolling through back first, as in `641236P`, helps avoid that overlap. See [ACQUA’s demonstration](https://www.youtube.com/watch?v=sX05SypqgHQ&t=47s) and [Mayuge’s input notes, §1-15](https://www.mayuge-purys.com/entry/2024/04/04/【スト6】バトルシステム全般の細かい仕様につい).
- **Shortcuts.** [Leverless examples](https://note.com/mak_cats_pow/n/nf7caaf38328e) report `323`, `636` and `626` for uppercuts. A double quarter circle can omit either diagonal (`23626` or `26236`). Keep both down and forward inputs and at least one diagonal. A button between motions can preserve part of the sequence for a different command. For example, `6236P,236K` shares a quarter circle with a level-three super where meter and the cancel route allow it.
- **Priority.** [Buffered input tests, §2-4](https://www.mayuge-purys.com/entry/2024/05/17/【スト6】ラッシュ暗転時の入力の仕様＜ラッシュ) report super, impact, throw, parry, special, normal or command normal, then dash, in descending order. Only compare eligible actions. [Patch history](https://dood.gg/en/street-fighter-6/patch-notes/) records context-specific exceptions.
- **Button pairs and releases.** [Mayuge’s tests, §1-14](https://www.mayuge-purys.com/entry/2024/04/04/【スト6】バトルシステム全般の細かい仕様につい) report a one-frame stagger for parry and Overdrive pairs. For competing single buttons, the stronger button wins and kick breaks a tie. [Button Release Input](https://www.gameskinny.com/tips/street-fighter-6-how-to-enable-negative-edge-inputs-in-sf6/) can enable motion attacks on release. For press-only drills, releasing a button or receiving keyboard autorepeat should never create another attack.

The current reader is press-only and supports the grounded quarter circles and uppercuts used in the drills. It distinguishes [Ryu's directional normals](https://shoryu.site/character/ryu) on forward medium punch, forward heavy punch or kick and back heavy punch or kick. A missed motion ending on forward heavy punch produces a directional heavy punch. Supers, general chord priority, directional charge and negative edge remain research topics.

For both fighters, hold away from the opponent and press light punch and light kick together for a back throw. The G shortcut and paired touch button send the same two light buttons. The two-tick tolerance is a trainer setting. Back or down-back on either button edge selects a back throw. A back direction that arrives within two ticks of the first button can still change a forward throw into a back throw without restarting its startup. After that the choice is locked. A miss leaves both sides unchanged.

The movement controller accepts all eight directions. A direction tap between simulation ticks can still move the player or start a jump. A second horizontal tap after neutral within ten ticks initiates a dash. During a cancelable normal, double forward requests a Drive Rush cancel. Both medium buttons together or Shift request the same cancel at neutral or forward. Exact dash and chord tolerances need measurement. The input column shows physical directions. After a side switch the reader clears motion history, mirrors commands and leaves physical history intact.

## Light attacks and charge

[Ryu’s frame table](https://shoryu.site/character/ryu) groups `5LP`, `2LP` and `2LK` as chainable. `5LK` is excluded. A crouching light kick can chain to a light punch, which can cancel into a special. A late jab after a jab can also link naturally. The [chain and damage checks](contact.md#light-chains) give two useful routes. Exact chain limits still need measurement.

Keep three distinct timing concepts separate in future drills.

1. **A stored resource.** Ryu's `22P` grants one Denjin stock. [Dood](https://dood.gg/en/street-fighter-6/ryu/frames/) reports frame 51 of 52. [Shoryu](https://shoryu.site/character/ryu) says frame 50. Confirm the counting convention and patch before choosing a tick.
2. **A held attack button.** The same tables distinguish levels of Ryu's second super by hold time. Compare holds with a common origin relative to super freeze before setting thresholds.
3. **A held direction.** [Guile’s data](https://shoryu.site/character/guile) illustrates why directional charge needs separate hold and release timers. Regular and Overdrive booms both charge in 45 frames but retain that charge for 10 and 13 frames respectively. This is a comparison for future design only.
