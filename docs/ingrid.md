# Ingrid reference notes

## Three dates, three kinds of evidence

- **June 1, 2026** is the generation date printed on [LoweKeyFlexin’s Ingrid gallery](https://lowekeyflexin.github.io/sf6-moves/ingrid/). The page groups 66 clips by input and situation. It gives no game build number or machine-readable rectangle coordinates. The [gallery notes](https://github.com/LoweKeyFlexin/sf6-moves#notes) distinguish the site code from Capcom’s footage. Use the overlays for visual comparison.
- **October 22, 2026** identifies the [pinned FAT revision](https://github.com/D4RKONION/FAT/blob/a8101eb02d079971ef7e194ac299b6b1bfcfe7c2/src/js/constants/framedata/SF6FrameData.json). The 73 rows under Ingrid’s Classic inputs include alternate characters and different ways to group a move.
- **December 17, 2026** is the [balance update](https://dood.gg/en/street-fighter-6/patch-notes/). Compare its changes with the [Ingrid frame table](https://dood.gg/en/street-fighter-6/ingrid/frames/). A June clip alone cannot establish the December contact boundaries.

## Matching the gallery to FAT

| Gallery category | Clips | FAT rows | How to match |
| --- | ---: | ---: | --- |
| Standing and crouching | 12 | 12 | Match the direction and attack button. |
| Jumping | 6 | 6 | The gallery shows forward jumps (9). FAT groups jumping normals under 8. Preserve actual jump direction. |
| Command normals and target combos | 6 | 8 | 6MP and 6HP match directly. The four chains start with 5MP, 4MK, 4HP and jumping HK. FAT gives 4MK and 4HP separate opener rows. |
| Throws and Drive | 4 | 7 | Two throws, Impact and Parry match. FAT also lists Drive Reversal, Drive Rush and Taunt. |
| Specials | 29 | 27 | Sun Shot 4, Sun Rise 4, Sun Veil 2 and Vanishing Sun 3 match. Grounded Sun Flare and aerial Solar Burst each have eight clips and seven rows. In each family, zero-crest HP shares MP’s behavior. |
| Supers and Critical Art | 9 | 4 | Three crest states each for SA1 and SA2 map to one row per super. SA3 hit and block share a row. Critical Art has its own row. |
| Other forms | 0 | 9 | Three Dark Ingrid rows and six Monoid rows fall outside the gallery. |
| **Total** | **66** | **73** | Counts describe the references, independent of playable coverage. |

The [link index](../data/ingrid/gallery.json) maps all 66 gallery labels onto 61 distinct rows. Each link opens at its source when selected. The trainer fetches no gallery media. Unqualified heavy and OD cast labels are treated as zero crests. 4MK and 4HP share a link with their respective follow-ups.

## Grounded checks

Start close, facing right, with no crests or Drive spent. An arrow separates buttons and **xx** marks a special cancel. The values below are published comparison targets. Knockdown advantage is measured in frames.

| Route | Damage | Knockdown | Detail |
| --- | ---: | ---: | --- |
| [5LP → 5LP → 5LP xx 236MK](https://dood.gg/en/street-fighter-6/ingrid/Standing%20Light%20Punch/) | 1,470 | +38 | The punches can chain. Replacing the third punch with 5LK requires a link and gives the same total. |
| [2MP → 5LK xx 236LK](https://dood.gg/en/street-fighter-6/ingrid/Crouching%20Medium%20Punch/) | 1,700 | +36 | 2MP gives +6 on hit. 5LK starts in five frames. |
| [2MK xx 236MK](https://dood.gg/en/street-fighter-6/ingrid/Crouching%20Medium%20Kick/) | 1,460 | +38 | The special waits through all three active frames of 2MK. |

[5MP → 5MK](https://dood.gg/en/street-fighter-6/ingrid/Standing%20Medium%20Punch/) uses a 17-frame confirmation window. The follow-up is [Pretty Heel Kick](https://dood.gg/en/street-fighter-6/ingrid/Pretty%20Heel%20Kick/), with 12-frame startup and −11 on block. An ordinary standing MK starts in eight frames.

## Version and crest exceptions

The [December changes](https://dood.gg/en/street-fighter-6/patch-notes/) raised 2MK from +1 to +2 on hit, enabling 2MK xx 214MP. Level-one Sun Flare’s active duration rose from six to eight frames. Recovery fell from 21 to 19, keeping the total at 47. The same update extended the jumping HK follow-up window by four frames and changed collision regions for Glowing Touch, Luminous Uppercut and Sun Shot.

[Shoryu](https://shoryu.site/character/ingrid) and the [frame table](https://dood.gg/en/street-fighter-6/ingrid/frames/) distinguish a short 214LP charge from an attack. It grants a crest on frame 47 of 48, or 3,000 Drive units if already at four crests. Holding changes the timing. Grounded 214MP preserves stock. For 214HP, zero, one and two or more crests give 900, 1,100 and 1,350 base damage respectively. The first crest is spent on frame two and the second at first activity. Aerial 214P requires separate timing and a neutral or forward jump.

## What the trainer implements

The **In practice** filter selects 59 of 73 reference entries. Both snapshots use the same original stick-figure poses. December updates 2MK, grounded 214MP and the jump HK follow-up. The exact acceptance edges for the latter and the patch's collision changes still need measurements.

| Modeled entries | Count | What to test |
| --- | ---: | --- |
| Standing, crouching and jumping normals | 18 | Check distance and height, then chain lights until pushback causes a miss. |
| Command normals | 4 | Use 6MP, 6HP, 4MK and 4HP relative to facing. |
| Target follow-ups | 4 | Test airborne HK → HK after a launch. Compare 5MP → 5MK, 4MK → 5HP and 4HP → 5HP with ordinary button presses. |
| Sun Shot | 4 | Compare the three ordinary trajectories and the three OD button pairs. |
| Sun Rise | 4 | Try light and medium, the heavy launcher after a Drive Rush 2HP, and two kicks for OD. |
| Super Arts | 2 | Compare Shining Sun at three hold lengths and cancel a beam into Cosmic Ray. |
| Sun Flare and Solar Burst | 14 | Ground and air charge, medium, one- and two-crest heavy, and all three OD levels. Heavy at zero uses medium's values. |
| Throws | 2 | Compare a normal hit, guard, a punish and a miss. Watch the facing direction after a back throw. |
| Drive Impact and Parry | 2 | Turn on dummy jabs and inspect the defensive frames on both tracks. |
| Vanishing Sun | 3 | Forward and upward strike after repositioning. Retreat has no strike. |
| Sun Veil | 2 | Both the regular and OD versions require an incoming strike. |

[The drill list](ingrid-routes.md) documents the route sources, results and limitations. The four grounded routes above have published damage comparisons. Run `node scripts/trace.js 3 2026-12-17 --character=ingrid --boxes` for a per-tick trace of the three-jab route. Frames in the isolated move preview start at 1 and exclude hitstop. The live session starts at 0 and includes hitstop.

The pose sampler places joints each tick. The engine uses those positions and a reach limit to estimate attack shapes. The preview and practice stage share the geometry functions. The gallery provides visual references. No gallery animations or game collision assets are embedded. The game build, pushback, contact height, launch arcs, exact multi-hit intervals for bursts, and projectile release and pause positions still need independent verification.

## Corner carry

[Compare a medium kick and a side switch](ingrid-spacing.png) at reset spacing. The images count the first input as F1 and include hitstop. With 164 units between the fighters, medium Sun Rise carries the dummy about 202 trainer units by the second hit and 494 by wake-up. The final gap is 408. Previously every strength moved the dummy by 58 on hit and 22 on block.

The [Ingrid Laboratory comparison](https://sf6-ingrid-laboratory.tech/special.html) shows how far apart the fighters stand after each hit and block. Compare [medium on hit](https://sf6-ingrid-laboratory.tech/image/special/sunrise-M-hit.webp) with [medium on guard](https://sf6-ingrid-laboratory.tech/image/special/sunrise-M-guard.webp). I used the rear feet in the idle poses, the [close guard example](https://sf6-ingrid-laboratory.tech/image/special/sunvanish-front-guard.webp) and the floor ticks to estimate the extra gap. The [move guide](https://dood.gg/en/street-fighter-6/ingrid/how-to-use/) also describes medium Sun Rise as an advancing ender.

These values are **trainer outputs** at minimum starting distance (148), rounded to whole trainer units. Carry measures how far the defender moved toward the wall. Gap measures the final distance between the two fighters. The reference stills constrain the gap. They cannot establish the starting positions, the exact carry or the path between hits.

| Move | Carry on hit | Carry on block | Gap on hit | Gap on block |
| --- | ---: | ---: | ---: | ---: |
| Light Sun Rise | 267 | 39 | 383 | 155 |
| Medium Sun Rise | 510 | 261 | 408 | 159 |
| Heavy Sun Rise without a follow-up | 413 | 266 | 312 | 164 |
| OD Sun Rise | 432 | 229 | 388 | 185 |
| Forward + three kicks | 295 | 0 | 443 | 148 |
| Down + three kicks | 314 | 37 | 462 | 185 |

[Spacing estimates](../src/engine/ingrid-specials.js) are shared by both patches and kept outside the imported timing data. The [spatial simulation](../src/engine/spatial.js) lets a connected advancing strike move both fighters. Recoil waits through hitstop. A block spreads recoil over six ticks and transfers excess motion back to the attacker at a wall. A grounded knockdown uses 24 ticks and stops at the wall. Heavy Sun Rise uses a slower 54-tick drift that ends early on a follow-up hit. An airborne hip drop after OD Sun Flare keeps its separate bounce so the medium kick can catch it.

Run `node --test tests/spacing.test.js` to check both facings and both snapshots. For a direct comparison, capture the same starting floor marks, first impact, final impact and wake-up in training mode. Record the patch and the defender’s recovery choice.

## Checking Sun Shot

In **Free practice**, set **Training settings → Free practice distance** to **Far**. Roll **↓ ↘ →** and press one or two punches. Hold the same button or pair through startup. Orange marks a held shot. A second rim marks OD. At **Mid-range**, tapping heavy hits a standing dummy on the descent while holding it sends the shot overhead. Drills keep their close start.

[Compare the tap and hold at the same frame](ingrid-sun-shot.png). In **Move list**, search for `236PP`, select the pair, then toggle **Held**. The timeline includes travel after the caster recovers.

| Punch | OD pair | Hold | Initial speed | Tap | Hold speed | OD tap | OD held |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Light | Light + medium | 17f | 0.043 | 0.11 | 0.17 | 0.13 | 0.18 |
| Medium | Light + heavy | 17f | 0.065 | 0.11 | 0.17 | 0.13 | 0.18 |
| Heavy | Medium + heavy | 15f | 0.038 | 0.125 | 0.17 | 0.125 | 0.18 |

Speeds are in [FAT](../data/ingrid/README.md) distance units per frame. The notes specify 0.13 only for the two horizontal OD pairs, so the high OD tap uses the regular high value. [Ingrid Laboratory](https://sf6-ingrid-laboratory.tech/special.html) lists the button pairs and hold timings. The [frame table](https://dood.gg/en/street-fighter-6/ingrid/frames/) gives two extra recovery frames for an unheld high shot that has yet to connect at frame 39, or 34 for OD. The tap descends after 39 active frames and lasts at most 20 more. [Shoryu](https://shoryu.site/character/ingrid) describes the high hold and simultaneous regular and OD projectiles.

The [trajectory](../src/engine/sun-shot.js) uses estimated launch offsets, a ten-tick initial movement, a horizontal pause and an approximate descent angle. The dummy cannot jump into a high shot, interrupt the cast or send a projectile back. The tests check both facings, overlapping shots and corner-to-corner travel on both snapshots. Run `node --test tests/sun-shot.test.js`.

## Checking Sun Flare and Solar Burst

The [Sun Flare comparison](https://note.com/takukakugamer/n/n948d77e482b2?hl=en) groups the attacks by reach and hit count. Medium preserves crests. Heavy spends up to two. OD starts one level higher and costs two Drive bars. These are the four resulting grounded attacks.

| Input and available crests | Hits | Reported reach | Trainer check |
|---|---:|---|---|
| MP with any count or HP with zero | 1 | Just short of round start | Misses at 450 units |
| HP with one or OD with zero | 2 | Slightly past round start | Hits at 450, misses at 600 |
| HP with at least two or OD with one | 3 | Full screen | Hits at 1,792, corner to corner |
| OD with at least two | 4 | Full screen | Hits at 1,792, corner to corner |

[Inspect a full beam through the defender in hitstop](beam-contact.png) or [compare the earlier reach and pose revisions](beam-check.png). The images show the same inputs, spacing and camera scale. To check the poses in the trainer, open **Move list**, search for `214HP` or `214PP`, select a crest count and use the frame arrows. The air preview uses a neutral jump with the input on jump frame 17.

The [air move guide](https://note.com/maytan0412/n/ne756d622e2f0) describes a downward angle of roughly 30°. The practice stage, move inspector and collision test use the same strip from the casting hand or the midpoint of both hands. A short air beam can expire before the floor. The longer ones end at the floor. Overlap with the strip’s enclosing rectangle alone does not cause a hit.

The pinned tables have no numerical laser reach. The [beam settings](../src/engine/beams.js) use estimates for the two shorter ranges (2.75 and 3.35 distance units), the round opening (3.0), beam thickness and angle. The trainer still resets to close spacing for drills. Both snapshots use these estimates and [original joint targets](../src/motion/flare.js). The December change to the first active frame’s width remains unmeasured.

## Charge and air timing

Holding grounded light punch through charge frames 23, 85 and 131 extends the charge. The full sequence awards crests on 42, 88, 134 and 182. A short charge instead awards one on 47. Heavy casts spend the first crest on frame 2 and a second at first activity. Replays derive the balance from those events. At four crests the trainer caps the count and omits the extra Drive gain.

For a neutral or forward jump, the trainer accepts the air charge on frames 17–33 and attacking Solar Burst on frames 13–29. The air stall is an estimate. The 14 reference-only entries cover Drive Reversal, Drive Rush as a standalone preview, taunt, SA2, Critical Art and nine alternate-form moves. The Drive Rush cancel works in practice but has no isolated preview. The [data notes](../data/ingrid/README.md) explain why the fourth heavy Sun Rise contact remains open.
