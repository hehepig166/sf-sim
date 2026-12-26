// Original stick-figure poses. A narrow base and an open lead hand distinguish
// this stance. Heights and travel through the world belong to the engine.
import { sequence, target } from './rig.js'

export function guard(low, time) {
  const breath = 2 * Math.sin(time * 4)
  return low
    ? target([-7,-70+breath], 16, [76,-116+breath], [-21,-97+breath], [45,-9], [-72,-17,.55])
    : target([-4,-118+breath], 6, [87,-167+breath], [-9,-137-breath], [46,-9], [-59,-9])
}

export const planted = target([0,-108], 9, [77,-146], [7,-125], [46,-9], [-59,-9])
export const cushion = target([-6,-80], 18, [85,-137], [4,-113], [46,-9], [-59,-9])
const lift = target([1,-126], 4, [81,-194], [-42,-158], [34,-22,.62], [-42,-24,.84])
const chamber = target([5,-127], -4, [70,-167], [-32,-122], [74,-65,.76], [-29,-9])
const draw = target([-21,-101], 2, [48,-156], [-62,-121], [48,-9], [-60,-9])
const sweep = target([-14,-63], 13, [69,-93], [-33,-88], [45,-9], [-79,-20,.71])
const turn = target([14,-122], 8, [72,-177], [-43,-139], [38,-72,.83], [-46,-39,.94])
const jump = direction => target([0,-120], direction*11, [89,-155], [-54,-155],
  [54+direction*9,-60,.85], [-59,-84+direction*10,1.1])

// Entries hold the contact pose, an optional windup, and a follow-through.
// One planted foot anchors both the windup and the return to guard.
const strikes = {
  '5LP':[target([10,-116], 20, [149,-163], [19,-154], [46,-9], [-59,-9])],
  '5MP':[target([21,-112], 22, [160,-186], [32,-133], [61,-9], [-59,-9])],
  '5HP':[target([59,-93], 44, [71,-106], [218,-148], [98,-9], [-47,-20,.72], -15), draw],
  '5LK':[target([25,-123], -5, [57,-194], [-55,-114], [143,-81,.24], [-22,-9]), chamber],
  '5MK':[target([44,-129], -31, [62,-211], [-76,-131], [174,-119,.09], [2,-9]), chamber],
  '2LP':[target([11,-67], 27, [153,-114], [12,-104], [45,-9], [-72,-17,.55])],
  '2MP':[target([20,-71], 33, [172,-139], [1,-115], [64,-9], [-72,-17,.55]), sweep],
  '2HP':[target([44,-67], 49, [102,-97], [211,-116], [80,-9], [-70,-23,.87], -15), sweep],
  '2LK':[target([17,-63], 8, [80,-104], [-39,-83], [140,-39,.40], [-72,-9]), sweep],
  '2MK':[target([49,-67], -23, [85,-149], [-66,-106], [170,-25,.35], [-49,-9]), sweep],
  '2HK':[target([65,-54], -47, [35,-132], [-74,-61], [186,-18,.27], [-42,-9]), sweep],
  '8LP':[target([9,-115], 18, [129,-160], [-24,-124], [65,-44,.95], [-67,-74,1.42])],
  '8MP':[target([17,-118], 32, [158,-134], [-21,-120], [57,-83,.75], [-65,-51,1.01])],
  '8HP':[target([21,-112], 41, [68,-97], [123,-68], [65,-57,.81], [-75,-82,1.15], -15), turn],
  '8LK':[target([14,-108], -17, [68,-175], [-63,-104], [116,-47,.56], [-34,-64,2.44])],
  '8MK':[target([32,-117], -19, [49,-197], [-81,-130], [150,-89,.18], [-65,-68,2.46])],
  '8HK':[target([42,-118], -34, [68,-198], [-72,-117], [173,-102,.26], [-53,-36,.93]), turn],
  '6MP':[target([24,-117], 31, [173,-184], [13,-162], [76,-9], [-49,-15,.4]),
    target([-6,-122], 2, [68,-263], [-52,-173], [46,-9], [-59,-9]),
    target([29,-101], 39, [172,-102], [-1,-153], [76,-9], [-49,-15,.4])],
  '6HP':[target([65,-108], 45, [41,-104], [224,-157], [129,-80,.75], [-16,-9], -14), draw],
  '4MK':[target([31,-129], -29, [64,-206], [-82,-132], [150,-176,-.38], [17,-9]), chamber],
  '4HP':[target([6,-120], 18, [42,-116], [119,-208], [38,-9], [-64,-21,.69], -14), draw,
    target([9,-128], 8, [50,-135], [89,-262], [38,-9], [-45,-21,.69], -14)]
}

const followUps = {
  '4MK~HP':[target([47,-100], 38, [110,-136], [203,-120], [105,-9], [-47,-22,.72], -16), draw],
  '4HP~HP':[target([36,-107], 33, [103,-106], [175,-179], [93,-9], [-50,-22,.69], -17), cushion,
    target([42,-110], 24, [96,-129], [159,-222], [93,-9], [-45,-21,.65], -18)]
}

const high = target([17,-129], -18, [54,-207], [-89,-132], [112,-201,-.75], [-18,-9])
const heel = target([48,-132], -38, [46,-208], [-65,-119], [168,-174,-.14], [26,-9])

function strike(t, ready, [hit, windup, follow = hit]) {
  const load = windup ? [[.14,windup]] : []
  const retract = windup === chamber ? [[.75,chamber]] : []
  return sequence(t, [[0,ready], ...load, [.4,hit], [.6,follow], ...retract, [1,ready]])
}

const gather = target([-11,-108], 6, [35,-145], [-47,-159], [46,-9], [-59,-9])
const open = target([0,-117], -3, [95,-178], [-99,-169], [46,-9], [-59,-9])
const charge = target([-3,-128], -5, [69,-268], [-80,-267], [46,-9], [-45,-14,.39])

function cast(pose, t, ready, inAir) {
  // Lift the hands for a stock, cast one-handed for a shot, or extend both
  // arms for a blast. Air casts retain the jump tuck throughout.
  const air = p => inAir ? {...p, frontAnkle:ready.frontAnkle, rearAnkle:ready.rearAnkle} : p
  if (pose === '214LP') return sequence(t, [[0,ready], [.19,air(gather)],
    [.46,air(charge)], [.75,air(charge)], [.88,air(open)], [1,ready]])
  const blast = pose.startsWith('214')
  const heavy = pose.endsWith('HP')
  const hand = blast ? [177,-132] : heavy ? [130,-239] : [151,-136]
  const other = blast ? [151,-110] : pose === '236MP' ? [-51,-137] : [-8,-168]
  const hip = blast ? [33,-93] : [21,-111]
  const release = target(hip, blast ? 32 : 21, hand, other, [77,-9], [-60,-13,.35], 10)
  return strike(t, ready, [air(release),air(gather)])
}

// Sun Rise leads with the foot. The medium and heavy versions open with
// forward kicks, then launch on their own airborne windows. The whole rig
// follows the engine's arc, so no world displacement is added here.
const drive = target([45,-112], -17, [61,-190], [-61,-128], [173,-87,.35], [3,-9])
const riseStart = target([31,-128], -23, [41,-188], [-85,-129], [145,-179,-.5], [-15,-9])
const rising = {...riseStart, rearAnkle:[-18,-19,.55]}
const vertical = target([24,-113], -35, [30,-155], [-98,-123], [77,-228,-.95], [-41,-68,1])
const tuck = target([6,-112], -8, [76,-171], [-38,-128], [77,-73,.7], [-42,-58,1])
function rise(pose, t, ready, move, tick) {
  const first = pose === '236LK' ? riseStart : drive
  if (!move?.riseFrames || tick == null) {
    return sequence(t, [[0,ready], [.16,chamber], [.4,first], [.56,rising], [.65,vertical],
      [.72,tuck], [.8,planted], [.86,cushion], [1,ready]])
  }
  const [up,last] = move.riseFrames
  const start = move.startup
  const flight = (tick-up)/(last+1-up)
  if (tick < start) return sequence(tick/start, [[0,ready], [.51,chamber], [1,first]])
  if (tick < up) {
    const second = move.hits?.[1]?.startup
    const extra = second && second < up ? [[second,heel]] : []
    return sequence(tick, [[start,first], ...extra, [up-4,chamber], [up,riseStart]])
  }
  if (tick <= last) return sequence(flight, [[0,rising], [.26,vertical], [.62,tuck], [1,lift]])
  const landing = (tick-last-1)/move.landingRecovery
  return sequence(landing, [[0,planted], [.28,cushion], [1,ready]])
}

export function sample(pose, t, guard, direction, {move,moveTick,inAir,followUp}) {
  const ready = inAir ? jump(direction) : guard
  if (pose === 'takeoff') return sequence(t, [[0,ready], [.45,cushion], [1,lift]])
  if (pose === 'jump') return sequence(t, [[0,lift], [.48,jump(direction)], [1,lift]])
  if (pose === 'land') return sequence(t, [[0,lift], [.33,cushion], [1,ready]])
  if (pose === 'dash') {
    const lunge = direction < 0
      ? target([-22,-120], -14, [44,-151], [-86,-196], [65,-19,.47], [-72,-33,.81])
      : target([20,-100], 38, [116,-136], [-37,-144], [69,-28,.56], [-87,-28,.77])
    return sequence(t, [[0,ready], [.13,cushion], [.47,lunge], [.82,planted], [1,ready]])
  }
  if (pose === '5HK') return sequence(t, [[0,ready], [.18,chamber], [.4,high],
    [.55,heel], [.6,heel], [.8,chamber], [1,ready]])
  if (Object.hasOwn(followUps,move?.target)) return strike(t,ready,followUps[move.target])
  if (pose === '5MK' && followUp) return strike(t,ready,[heel,chamber])
  if (pose.startsWith('236') && pose.endsWith('K')) return rise(pose,t,ready,move,moveTick)
  if (pose.startsWith('214') || pose.startsWith('236')) return cast(pose,t,ready,inAir)
  return Object.hasOwn(strikes,pose) ? strike(t,ready,strikes[pose]) : ready
}
