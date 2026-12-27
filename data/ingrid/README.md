# Ingrid frame measurements

Both snapshots use the [October FAT revision](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) and [Shoryu’s jump height](https://shoryu.site/character/ingrid). The SHA-256 in each file covers the entire upstream JSON. The gallery and these measurements have different dates and groupings. See [the comparison](../../docs/ingrid.md).

- `reference` contains 73 named inputs and variants. Conditional text such as `5(17)10` keeps the original frame notation. A missing value remains null or absent. A target row describes the follow-up and can also have a combined damage field. A reference row alone does not enable an action.
- `moves` schedules 18 normals, four command normals, three Sun Shots, light and medium Sun Rise, and three nested target follow-ups. The trainer separately builds [crest-dependent attacks](../../src/engine/crests.js), [throws and system actions](../../src/engine/ingrid-actions.js) from the reference rows.
- `shotSpeeds` on each regular projectile records launch, travel, held, OD and held OD speeds from the pinned notes. The importer checks hold duration against startup and stops for review if the notes change format. See [flight assumptions](../../docs/ingrid.md#checking-sun-shot).
- `movement` holds world distances in the source units. Jump preparation, airtime, landing and dash durations count simulation ticks.

## Assumptions

The [December patch](https://dood.gg/en/street-fighter-6/patch-notes/) and [move table](https://dood.gg/en/street-fighter-6/ingrid/frames/) establish two reviewed changes. Crouching medium kick now gives +2 on hit, which implies 24 ticks of hitstun. Level-one grounded Sun Flare has eight active ticks and 19 recovery ticks. These two rows alone were updated. Other fields, including punish and Drive-specific measurements, retain their October values pending verification.

The importer uses the lower bound of variable reach as a first-contact estimate. For 5HK and medium Sun Rise it assigns the two endpoints to the two active windows. These choices need comparison at several distances. Standing heavy punch has one extra recovery tick on block and whiff. Forward heavy punch has a restricted Solar Burst cancel, so it cannot enter ordinary special cancels. The 59 active frames in the heavy Sun Shot reference apply to the unheld projectile. The caster recovers independently.

The target field `confirm` is the opener's window. `specialConfirm` measures a separate cancel opportunity on the follow-up. For Pretty Heel Kick the source reports 43–44 frames across both hits. Subtracting the modeled interval from the first contact to the second gives 16–17 frames. The model uses 16. For Luminous Uppercut it uses the listed 22-frame second-hit window. The primary knockdown value assumes a grounded target.

[Shoryu](https://shoryu.site/character/ingrid) gives heavy Sun Rise three active windows on block and an additional conditional hit. The fourth hit's exact contact timing is unresolved, so the reference preserves the complete 1,300 damage breakdown without assigning it to three hits.

## Gallery links

[gallery.json](gallery.json) contains the reference date, original links and associated input IDs. Run `node scripts/ingrid-gallery.js` to check all mappings offline. Use `node scripts/ingrid-gallery.js --refresh` to compare labels with the public HTML page and regenerate the links. Review the mapping when labels or variants change. Neither command requests any clips.

## Verify or update

Run these commands from the repository root with Node.js 24. The tests run offline. The importer fetches FAT when checking or generating a snapshot.

```sh
node --test tests/ingrid-data.test.js
node scripts/ingrid-data.js 2026-10-22
node scripts/ingrid-data.js 2026-12-17
```

For a new revision, run `node scripts/ingrid-data.js YYYY-MM-DD FULL_FAT_COMMIT_SHA`. This stages a new file and refuses to overwrite an existing snapshot. Check the previous patch changes against the new revision, compare conditional fields and timings, then update tests and the version selector. The December changes apply only to the reviewed base commit and date.
