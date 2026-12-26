# SF Sim

A browser practice tool for Ryu's grounded Classic inputs. It uses two original stick figures and a plain grid. Timing runs at 60 ticks per second, independently of rendering. No installation, account or runtime network requests to external services are required.

## Run locally

Use Node.js 24 or newer. From this directory run the server and open [the trainer](http://127.0.0.1:4173/).

```sh
node scripts/serve.js
```

Run the tests or print a frame-by-frame trace in a second terminal.

```sh
node --test
node scripts/trace.js 1 2026-12-17
```

## Try a drill

1. Choose **Fireball finish** and press **Watch demo**. Drag across the meter to inspect a frame, or pause with Space and advance with period. Reset with R.
2. At normal speed, tap **I**. About half a second later, hold **S** and tap **I**. Keep holding **S**, add **D**, release **S** and tap **O**. At half speed, double the time between presses.
3. Check the button timestamps in the input history. The upper meter row shows your move. The lower row shows the dummy. The first frame is F0. The displayed link and cancel windows refer to the final button, including buffered presses. Their positions update when your first link starts a frame later.
4. In **Free practice**, change the initial contact to compare regular hits, counters, guard or whiffs. The Drive Rush and burnout settings isolate their timing bonuses. This mode also accepts light chains. The dummy guards gaps within the current exchange.

Blue, yellow and red mean light, medium and heavy. Follow arrows in sequence and attack with the final direction at the plus sign. The fist and foot are original drawings using [the Classic strength convention](https://www.reddit.com/r/StreetFighter/comments/1h7elyu/). The keyboard and pad mappings are in **Controls**. A standard gamepad uses the D-pad or left stick, X/Y/RB for punches and A/B/RT for kicks, using Xbox labels.

## Scope and evidence

Phase one has 19 input variants, five drills and two selectable snapshots. The [December 17 version](data/ryu/2026-12-17.json) combines a pinned [FAT](https://github.com/D4RKONION/FAT) baseline with reviewed [patch changes](https://dood.gg/en/street-fighter-6/patch-notes/). The [October version](data/ryu/2026-10-22.json) remains available in Settings. See the [update and rollback instructions](docs/sources.md#update-or-roll-back).

The model assumes first active contact against a standing target at close range. A pose never determines a hit. Exact cancel and rapid-chain boundaries, motion leniency and device-to-screen latency still need matching in-game traces. Distance, collision, travel, air states, OD, supers, full Drive mechanics and many moves are outside this version. [Engine scope and validation](docs/README.md) explains how to test each assumption and what comes before Ingrid.

## Repository

| Path | Responsibility | Status |
| --- | --- | --- |
| [src/engine](src/engine/) | Clock, command recognition, action and stun timing, contact, scaling and drill grading | Headless tests |
| [src/drills.js](src/drills.js) | Routes and editable input allowances | Five drills |
| [src/motion](src/motion/) | Procedural poses and limb interpolation | Covers the 19 inputs |
| [src/ui](src/ui/) and [src/main.js](src/main.js) | Canvas, controls, command symbols and live frame meter | Browser client |
| [data](data/) | Version index, normalized snapshots and reviewed corrections | Two versions |
| [scripts](scripts/) | Local server, source verification, candidate generation and traces | Node standard library |
| [tests](tests/) | Timing, contact, input, data, pose and notation checks | Offline |
| [docs](docs/README.md) | Sources, research, remaining uncertainties and plan | Updated with the data |

[Footsies](https://github.com/hifight/Footsies#mechanics) inspired the small training scope and frame stepping. No game code, character artwork, animations or icons were imported.
