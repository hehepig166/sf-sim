# Frame data

| File or folder | Purpose | Status |
| --- | --- | --- |
| [index.json](index.json) | Published versions and default selection | Active |
| [ingrid](ingrid/README.md) | 73 reference entries, motion parameters and patch notes | October and December |
| [ryu/2026-12-17.json](ryu/2026-12-17.json) | December adjustments for 30 inputs and movement data | Default |
| [ryu/2026-10-22.json](ryu/2026-10-22.json) | October baseline with 30 inputs and movement data | Available |
| [ryu/patches.json](ryu/patches.json) | Jump height, target follow-ups, source corrections and balance changes | Applied by the updater |

See [sources, discrepancies and update instructions](../docs/sources.md) before adding a version.

## Conditional contacts

The [pinned FAT measurements](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json) use two clocks for 623P. Both start at one and include the last frame.

- `airborneFrames` and `antiAirFrames` count from move startup. The latter covers protection against aerial strikes only. The last 12 frames of `recovery` are already included as `landingRecovery`.
- `lateActiveFrom` counts from the first active frame. Contact from that point uses `lateDamage` and `lateHitstop` in place of the early values. The [dood table](https://dood.gg/en/street-fighter-6/ryu/frames/) lists different boundaries. Both snapshots use FAT's conventions until a frame-by-frame check resolves this.
- Only 8LK and 8MK have the `crossUp` flag. It indicates a possible rear hit. Actual contact still depends on positioning.

The updater rejects missing or ambiguous uppercut timing notes and unexpected changes in the cross-up flags.
