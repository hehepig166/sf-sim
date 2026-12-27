# SF Sim

A browser practice tool for Ryu and Ingrid using Classic inputs. It uses two original stick figures and a plain grid. At normal speed the simulation runs at 60 ticks per second. The stage renders at most 60 frames per second and skips intermediate drawings on slower displays. No installation, account or runtime network requests to external services are required.

## Run locally

Use Node.js 24 or newer. From this directory run the server and open [the trainer](http://127.0.0.1:4173/).

```sh
node scripts/serve.js
```

Run the tests or print a frame-by-frame trace in a second terminal.

```sh
node --test
node scripts/trace.js 1 2026-12-17
node scripts/trace.js 3 2026-12-17 --character=ingrid --boxes
```

## Practice

Open **Training settings** (⚙) and select **Language / 语言 → 简体中文** to switch to Simplified Chinese. English is the default. Changing the language keeps your current practice session and saves your preference in this browser.

Choose a character from the **P1** name or open [Ingrid practice](http://127.0.0.1:4173/?character=ingrid) directly. Ryu has eight combo drills. Ingrid has [27 checked drills](docs/ingrid-routes.md) on the December snapshot and 26 on October. Select the drill title to jump directly to a route. Changing character, starting crests or data version resets the current attempt.

Ingrid’s [heavy beam into forward teleport](http://127.0.0.1:4173/?character=ingrid&drill=beam-forward) and [OD beam into hip drop](http://127.0.0.1:4173/?character=ingrid&drill=beam-down) drills supply two crests on reset. Press the direction and three kicks together when **Link now** appears. **Y** is the shortcut for all three kicks. Returning to Free practice restores your chosen starting crest count.

Free practice opens on the stage. Use **WASD** or the arrows to walk, crouch and jump. Double-tap left or right to dash. **U I O** are the three punches and **J K L** are the kicks, light to heavy. **R** resets position and Drive. Press **H** for input history, **F** for the frame meter and **P** for the touch pad. The app remembers those three display choices locally.

At close range, **G** or **U + J** throws with either fighter. For a back throw, tap **A + G** facing right or **D + G** facing left. You can also press back with **U + J**. The two light buttons can arrive in either order, up to two ticks apart, even if you release the first before pressing the second. On the touch pad, hold the direction away from the dummy and tap the paired light icons. On a standard gamepad, use back and **X + A** together. Holding back too long before the throw can walk you out of range.

For the first Ryu combo, select **Combo drills → Low kick cancel**. At the starting distance, hold **S** and tap **K**. As the kick connects, add **D**, release **S** and tap **O**. A successful early cancel skips 21 ticks of the original attack and scores 1,060 damage in the model. Press **Demo** to see the timing. Pause with **Space**, step with **.**, or drag the frame meter.

- **Inputs** shows the newest changes first. The number is the hold duration in simulation ticks. The circle means neutral.
- **Frames** shows two fixed rows of 80 cells. Each cell is one tick. F0 is the first attack. After 80 ticks the cursor wraps left, and the previous pass stays dimmed until overwritten. Drag either row to inspect the visible frames. With the slider focused, use the arrow keys to step or Home and End to jump through the recording. Walking, dashes and jumps also run while the attack counter is idle.
- **Training settings → Drive recovery** defaults to refilling all six bars after both sides recover. Choose **Gradual recovery** for one bar per 100 neutral ticks, **Always full** for unlimited practice, or **Reset only** to manage a fixed budget. The preference persists locally across both characters.
- **Free practice** and drills run the same moves. A legal move outside a drill still executes. The dummy guards gaps in a string. Both modes allow special cancels, light chains, target combos and Drive Rush cancels. For the latter, double-tap forward or press **Shift** or both medium buttons at neutral or forward. Each costs three bars.
- **B** toggles [practice boxes](docs/collision.md). Red shows melee attacks, orange marks contact, blue shows vulnerable areas and gray shows body width. Choose **Hold left** or **Hold right** in free practice to test jumping light and medium kick cross-ups.
- **Controls** lists gamepad and touch controls. On a standard gamepad, use the D-pad or left stick, X/Y/RB for punches, A/B/RT for kicks and LB for a Drive cancel.

Blue, yellow and red mean light, medium and heavy. Follow arrows in sequence and attack with the last direction at the plus sign. The original fist and foot drawings follow [the Classic strength convention](https://www.reddit.com/r/StreetFighter/comments/1h7elyu/). Drill arrows reverse after you cross sides.

## Practicing with Ingrid

- Open **Move list → In practice** to browse 59 modeled entries. Select a move to see its first active frame, then play, step or scrub its timeline. Blue marks hurtboxes, red marks attacks and gray marks the body. **All moves** also includes 14 data-only entries. Search by input, English name or the displayed Chinese name.
- **O + L** or **T** uses Drive Impact. **I + K** holds Drive Parry outside a Drive Rush cancel. **Y** with forward, down or back is a shortcut for all three kicks.
- Turn on **Training settings → Dummy jabs during defense** in free practice. Try **↓ ↓ + kick** for Sun Veil, two kicks for OD, or hold **I + K** for parry. The dummy aims at frame 10, with a second jab at frame 22 against Drive Impact.
- **Move list → Throws** shows both fighters. Use **Show whiff** to inspect the missed grab. Reference links open the corresponding gallery entries. See [system timings and uncertainties](docs/ingrid-system.md).
- To try a charge facing right, roll **↓ ↙ ← + light punch** (214LP). Tap for one crest or hold for up to four. Heavy Sun Flare (214HP) spends up to two. Use two punches for OD Sun Flare or OD Solar Burst in the air. Set **Training settings → Starting crests** to compare repeated attempts.
- For **Sun Shot**, choose **Training settings → Free practice distance → Mid-range** or **Far**. Roll **↓ ↘ → + punch**. Hold light or medium through frame 17 for faster travel after the pause. Tap heavy to make the shot fall or hold it through frame 15 to keep it high. Close range can cause immediate contact.
- For OD Sun Shot, light + medium pauses closer, light + heavy pauses farther out and medium + heavy travels high. Hold both for the same startup time. A regular and an OD shot can be on screen together. Compare [the trajectories](docs/ingrid.md#checking-sun-shot) in **Move list → 236PP**. Two kicks give OD Sun Rise.
- **236236K** performs Shining Sun. Hold the kick for 30 or 60 frames with crests for extra damage. **236236P** performs Cosmic Ray. Super meter is unlimited for these training routes.
- In Free practice try **2MP → Drive Rush cancel → 2HP → 236HK → air 214MP**. Release down for the cancel, then press down + heavy punch during the freeze. Finish **↓ ↙ ← + medium punch** at **Air beam now** after the launcher hits. For **OD Sun Flare → medium Sun Rise** with zero crests, choose **Training settings → Free practice distance → Corner**. See [tested follow-ups and timing](docs/ingrid-routes.md#free-practice).
- For a first drill choose **Low kick into Sun Rise**. Cancel crouching medium kick into **↓ ↘ → + medium kick**. Press **B** to inspect contact in practice. See [the reference comparison and model limits](docs/ingrid.md).

## Scope and evidence

Ryu has 32 input variants. Both characters have two selectable snapshots. The [December 17 version](data/ryu/2026-12-17.json) combines a pinned [FAT](https://github.com/D4RKONION/FAT) baseline with reviewed [patch changes](https://dood.gg/en/street-fighter-6/patch-notes/). The [October version](data/ryu/2026-10-22.json) remains available in Settings. See [Ryu updates](docs/sources.md#update-or-roll-back) and [Ingrid updates](data/ingrid/README.md#verify-or-update).

[Route notes](docs/routes.md) distinguish public examples from inferred combinations. Walking speeds and movement durations come from the snapshots. [Collision notes](docs/collision.md) explain the original per-tick boxes, jab spacing and uppercut timing. Reach, jump contact, pushback, projectile travel, cancel edges and some Drive timings are estimates. Exact controller latency and in-game parity require matching recordings. Some OD attacks, supers, Denjin, full Drive and juggle rules and several specials remain outside playable practice. See [validation and remaining work](docs/README.md).

## Repository

| Path | Responsibility | Status |
| --- | --- | --- |
| [src/engine](src/engine/) | Clock, movement, command recognition, action and stun timing, contact, scaling and drill grading | Headless tests |
| [src/characters.js](src/characters.js) and [src/drills.js](src/drills.js) | Character configuration, routes and input allowances | 35 drills on the December snapshot |
| [src/motion](src/motion/) | Procedural poses and limb interpolation | Two original move sets and shared locomotion |
| [src/ui](src/ui/) and [src/main.js](src/main.js) | Canvas, controls, command symbols and live frame meter | Browser client |
| [data](data/) | Version index, normalized snapshots and reviewed corrections | Two versions |
| [scripts](scripts/) | Local server, source verification, candidate generation and traces | Node standard library |
| [tests](tests/) | Timing, contact, input, data, pose and notation checks | Offline |
| [docs](docs/README.md) | Sources, research, remaining uncertainties and plan | Updated with the data |

[Footsies](https://github.com/hifight/Footsies#mechanics) inspired the small training scope and frame stepping. No game code, character artwork, animations or icons were imported.
