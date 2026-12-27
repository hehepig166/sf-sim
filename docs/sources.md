# Where the numbers come from

Each snapshot covers 32 Classic inputs for Ryu. These include twelve standing and crouching normals, five command normals, six jumping attacks, seven specials and two throws. Grounded advantage assumes a standing target and the first active frame of each strike. Aerial advantage varies by height. The measurements establish a reference for practice, with known gaps listed below.

## Which sources to use

| Source | Use | Limitation |
| --- | --- | --- |
| [Capcom frame table](https://www.streetfighter.com/6/character/ryu/frame) and [December balance adjustment](https://www.streetfighter.com/6/buckler/en/battle_change/20261217) | First place to verify future changes against the in-game training meter | The official pages were inaccessible during this review. We used the following community references. |
| [FAT by D4RKONION and contributors](https://github.com/D4RKONION/FAT), [pinned JSON](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) | Machine-readable timing, advantages, hitstop, cancel flags, confirm windows and damage | Its October 22 commit date identifies the dataset. File updates can lag game patches. The browser loads only local normalized measurements. |
| [December 17 patch archive](https://dood.gg/en/street-fighter-6/patch-notes/) and [current move list](https://dood.gg/en/street-fighter-6/ryu/frames/) | Compare the 32 rows and review patch deltas, including recovery changes that apply only on block | The pages can change. The reviewed numeric changes are checked into [patches.json](../data/ryu/patches.json). |
| [Shoryu frame table](https://shoryu.site/character/ryu) | Investigate first-active-frame exceptions, hitstop, and knockdowns | Some community sources may share research. An in-game recording would provide independent evidence. |

No upstream code, artwork, prose or animations are bundled. FAT's [repository notes](https://github.com/D4RKONION/FAT#frame-data--general-data-corrections) describe the correction process and the distinction between spreadsheet edits and JSON releases.

## What changed

The October 22 snapshot and December 17 snapshot share a FAT commit. The December [Ryu notes](https://dood.gg/en/street-fighter-6/patch-notes/) account for four field differences in this model.

| Input | October | December | Interpretation |
| --- | --- | --- | --- |
| [5HP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/) | −2 on block, 18 recovery | −3 on block, 19 recovery when blocked | Hit recovery remains 18. The model uses estimated pushback. Block-specific input buffering remains unverified. |
| [5HK](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Kick/) | +1 on block, 22 recovery on block | +3 on block, 20 recovery assumed | [Shoryu](https://shoryu.site/character/ryu) supports the October exception. See [the December caveat](contact.md#boundary-examples). |

Both versions therefore give identical timing for the included on-hit routes. The [move list](https://dood.gg/en/street-fighter-6/ryu/frames/) and FAT disagree about a few cases.

- **2HP recovery.** FAT reports 21. [Shoryu](https://shoryu.site/character/ryu) distinguishes 22 when active frame one connects, consistent with the move list. Both snapshots use 22 on first contact and 21 on whiff. The resulting 36-frame first-contact total excludes hitstop. Only that first active frame allows a cancel.
- **4HP recovery.** The same first-contact exception applies to the short uppercut. [Shoryu](https://shoryu.site/character/ryu) and the move list give 26 frames when the first active frame connects. We use 25 on whiff. Only the first active frame can cancel.
- **623HP on block.** FAT and [Shoryu](https://shoryu.site/character/ryu) report −39. The [move guide](https://dood.gg/en/street-fighter-6/ryu/Shoryuken/) and the [October 18 table summary](https://sf6-genten.com/character/ryu) both report −36. Both snapshots now use −36 as a reviewed correction. A matched recording would settle this dispute. This value does not grade any drill.

## Movement and spacing

The [FAT movement table](https://fat.fullmeter.com/framedata/SF6/Ryu) supplies the timings and distances below. [Shoryu](https://shoryu.site/character/ryu) supplies the 2.12 jump height stored in [patches.json](../data/ryu/patches.json). Recheck that height before adopting a new revision. Coordinates use the sources' stage units. Both directions store positive magnitudes.

| Movement | Forward | Back |
| --- | ---: | ---: |
| Walk distance per frame | 0.047 | 0.032 |
| Dash duration in frames | 19 | 23 |
| Dash distance | 1.252 | 0.923 |
| Jump distance | 1.90 | 1.52 |

Neutral, forward and back jumps all list four frames of preparation, 38 airborne frames and three frames of landing. These numbers constrain the duration and displacement. They cannot establish an exact position on every tick, the shape of the arc or when a jump attack will intersect the target.

[Shoulder Throw and Somersault Throw](https://dood.gg/en/street-fighter-6/ryu/frames/) have 5-frame startup, three active frames, 23 recovery frames on a miss, 1,200 base damage and 2,040 punish damage. The pinned FAT rows supply 0.8 range and +17 and +11 knockdown advantage respectively. The [shared throw model](../src/engine/throws.js) uses estimated capture times and no separate hitstop. Throw escapes and wake-up rolls remain outside this model.

`range` is an estimate for a simple spacing model. The importer takes the single published reach, the explicitly marked first-frame value for 623P, or the smaller endpoint of a reach interval, such as 1.728 for 6HP. The smaller endpoint is a conservative first-contact proxy. It may differ from actual first-frame reach. Use the same stage units as movement, with uncertainty about origin, target hurtbox, direction of travel and contact height. A projectile has `range = null`. All three 236P rows specify the thrower's duration. They do not model projectile lifetime.

## Multiple hits and airborne attacks

For 6MP, 6HP, 4HK and 8MP, use `hits` to determine when each strike can connect. The move-level `active` spans the first through last active frame and can include an inactive gap. The move-level `hitstop` belongs to the first strike. Each hit's `startup` counts from the start of the move before any freeze. Apply the preceding hitstop only when that strike connects. Each hit lists its own damage, hitstop, hitstun and blockstun.

| Input | Active frames before freeze | Hitstop | Damage |
| --- | --- | --- | --- |
| 6MP | 20 then 21–23 | 8 + 10 | 300 + 300 |
| 6HP | 20–21 then 22–24 | 10 + 12 | 400 + 400 |
| 4HK | 10–14 then 20–22 | 10 + 12 | 400 + 400 |
| 8MP | 8–9 then 10–12 | 8 + 10 | 350 + 350 |

The [FAT table](https://fat.fullmeter.com/framedata/SF6/Ryu) and [Shoryu](https://shoryu.site/character/ryu) identify a five-frame inactive gap in 4HK. The [move list](https://dood.gg/en/street-fighter-6/ryu/frames/) instead shows one span through frame 23. We retain the split windows and the consistent 43-frame total before freeze. Both strikes can cancel. Its 37-frame confirm covers the move as a whole, leaving the exact boundaries for each strike unverified. Its grounded hit advantage is zero. The airborne knockdown alternative is outside the grounded result.

Jump attacks use `airborne = true`. The duration and advantage fields `total`, `recovery`, `hit` and `block` are null. Keep `landingRecovery` separate from the airborne time remaining at contact. `hitRange` and `blockRange` preserve FAT's advantage intervals. `hitstun` and `blockstun` on the move describe the final strike. For 8MP FAT gives +11 to +12 on hit and +7 to +9 on block, while [Shoryu](https://shoryu.site/character/ryu) gives +10 to +13 and +6 to +9. Treat those ranges as reference values. Exact jump-in advantage requires a landing tick and the correct target state.

6HK and 8MP have a restricted cancel into aerial Tatsumaki. `airTatsuConfirm` preserves FAT's 19 and 32 frame intervals respectively. Both have `specialCancel = false` to prevent grounded special cancels. The [move list](https://dood.gg/en/street-fighter-6/ryu/frames/) supports the 6HK aerial cancel, but FAT's confirm note specifies OD only. A timing check is still needed for each strength.

## Field conventions

- The first active frame counts toward startup. For grounded strikes, `total = startup - 1 + active + recovery`. For a projectile, `active` is null and `total = startup + recovery` for the thrower.
- Recovery includes landing when applicable. `whiffRecovery` and `blockRecovery` give conditional alternatives. For example, [2HK](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Heavy%20Kick/) has 29 recovery on block.
- `hit` and `block` are signed frame advantages. A knockdown stores `hit = null` and separate `knockdown` advantage, which cannot be used for a standing link. `confirm` is the special-cancel confirm window including hitstop where applicable, as illustrated by [5HP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/). `chain` marks rapid-cancel potential only.
- `damage` is base damage when all listed strikes connect and `starterPenalty` is a percentage. Full scaling, late hits, OD, Denjin and juggles need separate checks. Medium and heavy 214K have multiple active windows with distinct outcomes and are excluded. The importer rejects unknown timing formats.

## Target follow-ups

The target entries in [patches.json](../data/ryu/patches.json) are manually reviewed from the [route sources](routes.md). Each snapshot stores them under the opening normal. Date-specific entries override the base target, including the December guard change to High Double Strike. The importer checks the shape and timing fields. Its source checksum covers the upstream JSON only. The estimated target ranges and execution ticks require a separate game recording.

## Update or roll back

Node 24 is sufficient. Runtime and tests work offline. The update script needs network access to GitHub.

1. Recheck a published snapshot. This downloads the pinned file, verifies its SHA-256 and compares all normalized values including local corrections. Patch notes are reviewed manually.

   ```sh
   node scripts/update-data.js
   node scripts/update-data.js 2026-10-22
   ```

2. Find a revision in the [FAT file history](https://github.com/D4RKONION/FAT/commits/main/src/js/constants/framedata/SF6FrameData.json). Check game notes and new values. In [patches.json](../data/ryu/patches.json), entries keyed by commit correct that source. Entries keyed by date apply additional changes to that exact base, including October's 5HK block recovery. A new date starts with the base values, so include every still-applicable change since the base and remove any already incorporated upstream.

3. Generate a candidate with a **new** date and full 40-character commit ID. For example, the following command reproduced the December snapshot in a disposable copy with only October listed. Existing snapshots are protected from overwrites.

   ```sh
   node scripts/update-data.js 2026-12-17 a8101eb02d079971ef7e194ac299b6b1bfcfe7c2
   ```

4. Review the field diff and sources. Check changed contact frames, last successful inputs and first failed inputs against an in-game recording where available. Extend the importer and tests first if the notation changes. Add the date to `versions` in [data/index.json](../data/index.json), run `node --test`, then select it with `current`. Keep previous files for replays and rollbacks. Set `current` back to the older date to revert.

## Ingrid snapshots

The same [FAT revision](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) contains Ingrid. See [the comparison with the clip gallery](ingrid.md). Cross-check the data against the [Capcom table](https://www.streetfighter.com/6/character/ingrid/frame) and review [subsequent adjustments](https://dood.gg/en/street-fighter-6/patch-notes/). Her 214HP rows vary by stock count and air state. Select a move by character, command and relevant state before comparing timing. For each new date, [generate and verify the Ingrid snapshot](../data/ingrid/README.md#verify-or-update) alongside Ryu before publishing the shared date.
