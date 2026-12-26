# Where the numbers come from

This trainer covers 19 Classic inputs for Ryu. It assumes a standing target hit at point-blank range on the first active frame. A version records the measurements available for that model. Neither version certifies full game parity.

## Which sources to use

| Source | Use | Limitation |
| --- | --- | --- |
| [Capcom frame table](https://www.streetfighter.com/6/character/ryu/frame) and [December balance adjustment](https://www.streetfighter.com/6/buckler/en/battle_change/20261217) | First place to verify future changes against the in-game training meter | The official pages were inaccessible during this review. We used the following community references. |
| [FAT by D4RKONION and contributors](https://github.com/D4RKONION/FAT), [pinned JSON](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) | Machine-readable timing, advantages, hitstop, cancel flags, confirm windows and damage | Its October 22 commit date identifies the dataset. File updates can lag game patches. The browser loads only local normalized measurements. |
| [December 17 patch archive](https://dood.gg/en/street-fighter-6/patch-notes/) and [current move list](https://dood.gg/en/street-fighter-6/ryu/frames/) | Compare the 19 rows and review patch deltas, including recovery changes that apply only on block | The pages can change. The reviewed numeric changes are checked into [patches.json](../data/ryu/patches.json). |
| [Shoryu frame table](https://shoryu.site/character/ryu) | Investigate first-active-frame exceptions, hitstop, and knockdowns | Some community sources may share research. An in-game recording would provide independent evidence. |

No upstream code, artwork, prose or animations are bundled. FAT's [repository notes](https://github.com/D4RKONION/FAT#frame-data--general-data-corrections) describe the correction process and the distinction between spreadsheet edits and JSON releases.

## What changed

The October 22 snapshot and December 17 snapshot share a FAT commit. The December [Ryu notes](https://dood.gg/en/street-fighter-6/patch-notes/) account for four field differences in this model.

| Input | October | December | Interpretation |
| --- | --- | --- | --- |
| [5HP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/) | −2 on block, 18 recovery | −3 on block, 19 recovery when blocked | Hit recovery remains 18. Pushback and block-specific input buffering are outside the drills. |
| [5HK](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Kick/) | +1 on block, 22 recovery on block | +3 on block, 20 recovery assumed | [Shoryu](https://shoryu.site/character/ryu) supports the October exception. See [the December caveat](contact.md#boundary-examples). |

Both versions therefore give identical timing for the included on-hit routes. Two other discrepancies surfaced when comparing the [move list](https://dood.gg/en/street-fighter-6/ryu/frames/) with FAT.

- **2HP recovery.** FAT reports 21. [Shoryu](https://shoryu.site/character/ryu) distinguishes 22 when active frame one connects, consistent with the move list. Both snapshots use 22 on first contact and 21 on whiff. The resulting 36-frame first-contact total excludes hitstop. Only that first active frame allows a cancel.
- **623HP on block.** FAT and [Shoryu](https://shoryu.site/character/ryu) report −39. The [move list](https://dood.gg/en/street-fighter-6/ryu/frames/) reports −36. We retain −39 pending a training-mode check. This value does not grade any drill.

## Field conventions

- The first active frame counts toward startup. For strikes, `total = startup - 1 + active + recovery`. For a projectile, `active` is null and `total = startup + recovery` for the thrower. The trainer does not estimate projectile lifetime or travel distance.
- Recovery includes landing when applicable. `whiffRecovery` and `blockRecovery` give conditional alternatives. For example, [2HK](https://dood.gg/en/street-fighter-6/ryu/Crouching%20Heavy%20Kick/) has 29 recovery on block.
- `hit` and `block` are signed frame advantages. A knockdown stores `hit = null` and separate `knockdown` advantage, which cannot be used for a standing link. `confirm` is the special-cancel confirm window including hitstop where applicable, as illustrated by [5HP](https://dood.gg/en/street-fighter-6/ryu/Standing%20Heavy%20Punch/). `chain` marks rapid-cancel potential only.
- `damage` is first-contact base damage and `starterPenalty` is a percentage. Full scaling, late hits, OD, Denjin, air states and juggles need separate checks. Medium and heavy 214K have multiple active windows with distinct outcomes and are excluded. The importer rejects unknown formats.

## Update or roll back

Node 24 is sufficient. Runtime and tests work offline. The update script needs network access to GitHub.

1. Recheck a published snapshot. This downloads the pinned file, verifies its SHA-256 and compares all normalized values including local corrections. Patch notes are reviewed manually.

   ```sh
   node scripts/update-data.js
   node scripts/update-data.js 2026-10-22
   ```

2. Find a revision in the [FAT file history](https://github.com/D4RKONION/FAT/commits/main/src/js/constants/framedata/SF6FrameData.json). Check game notes and new values. In [patches.json](../data/ryu/patches.json), entries keyed by commit correct that source. Entries keyed by date apply additional changes to that exact base. A new date starts with the base values, so include every still-applicable change since the base and remove any already incorporated upstream.

3. Generate a candidate with a **new** date and full 40-character commit ID. For example, the following command reproduced the December snapshot in a disposable copy with only October listed. Existing snapshots are protected from overwrites.

   ```sh
   node scripts/update-data.js 2026-12-17 a8101eb02d079971ef7e194ac299b6b1bfcfe7c2
   ```

4. Review the field diff and sources. Check changed contact frames, last successful inputs and first failed inputs against an in-game recording where available. Extend the importer and tests first if the notation changes. Add the date to `versions` in [data/index.json](../data/index.json), run `node --test`, then select it with `current`. Keep previous files for replays and rollbacks. Set `current` back to the older date to revert.

## Phase two

The same [FAT revision](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) contains Ingrid. Begin with her grounded normals, verify them against the [Capcom table](https://www.streetfighter.com/6/character/ingrid/frame) and review [subsequent adjustments](https://dood.gg/en/street-fighter-6/patch-notes/). Her 214HP rows vary by stock count and air state. Select a move by character, command and relevant state before comparing timing. Keep phase one free of that extra state until a drill needs it.
