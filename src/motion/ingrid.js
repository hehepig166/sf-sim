// Original stick-figure poses. A narrow base and an open lead hand distinguish
// this stance. Heights and travel through the world belong to the engine.
import { flarePose } from './flare.js'
import { ease, interpolate, sequence, target } from './rig.js'

export function guard(low, time) {
  const breath = 2 * Math.sin(time * 4)
  return low
    ? target([-7,-70+breath], 16, [76,-116+breath], [-21,-97+breath], [45,-9], [-72,-17,.55])
    : target([-4,-118+breath], 6, [87,-167+breath], [-9,-137-breath], [46,-9], [-59,-9])
}

export const planted = target([0,-108], 9, [77,-146], [7,-125], [46,-9], [-59,-9])
export const cushion = target([-6,-80], 18, [85,-137], [4,-113], [46,-9], [-59,-9])
const lift = target([1,-126], 4, [81,-194], [-42,-158], [34,-22,.62], [-42,-24,.84])
const spring = target([-2,-109], 13, [78,-161], [-8,-132], [49,-19,.49], [-57,-17,.51])
const chamber = target([5,-127], -4, [70,-167], [-32,-122], [74,-65,.76], [-29,-9])
const wind = target([-7,-111], 11, [66,-137], [-26,-131], [45,-9], [-59,-9])
const draw = target([-21,-101], 2, [48,-156], [-62,-121], [48,-9], [-60,-9])
const sweep = target([-14,-63], 13, [69,-93], [-33,-88], [45,-9], [-79,-20,.71])
const coil = target([-8,-60], -14, [44,-128], [-54,-88], [58,-28,.4], [-79,-9])
const turn = target([14,-122], 8, [72,-177], [-43,-139], [38,-72,.83], [-46,-39,.94])
const reachUp = target([-1,-117], 5, [108,-179], [-29,-114], [55,-57,.87], [-46,-88,1])
const jump = direction => target([0,-120], direction*11, [89,-155], [-54,-155],
  [54+direction*9,-60,.85], [-59,-84+direction*10,1.1])

// Entries hold the contact pose, an optional windup, and a follow-through.
// The shoulder can follow a planted fist without moving its contact point.
const strikes = {
  '5LP':[target([10,-116], 20, [149,-163], [19,-154], [46,-9], [-59,-9])],
  '5MP':[target([21,-112], 22, [160,-186], [32,-133], [61,-9], [-59,-9]), wind,
    target([24,-106], 29, [160,-186], [53,-124], [61,-9], [-56,-14,.36])],
  '5HP':[target([59,-93], 44, [71,-106], [218,-148], [98,-9], [-47,-20,.72], -15), draw,
    target([67,-85], 47, [52,-108], [218,-148], [98,-9], [-36,-27,.82], -16)],
  '5LK':[target([25,-123], -5, [57,-194], [-55,-114], [143,-81,.24], [-22,-9]), chamber],
  '5MK':[target([44,-129], -31, [62,-211], [-76,-131], [174,-119,.09], [2,-9]), chamber,
    target([50,-127], -38, [53,-196], [-89,-143], [174,-119,.09], [2,-9])],
  '2LP':[target([11,-67], 27, [153,-114], [12,-104], [45,-9], [-72,-17,.55])],
  '2MP':[target([20,-71], 33, [172,-139], [1,-115], [64,-9], [-72,-17,.55]), sweep],
  '2LK':[target([17,-63], 8, [80,-104], [-39,-83], [140,-39,.40], [-72,-9]), sweep],
  '2MK':[target([49,-67], -23, [85,-149], [-66,-106], [170,-25,.35], [-49,-9]), coil],
  '2HK':[target([65,-54], -47, [35,-132], [-74,-61], [186,-18,.27], [-42,-9]), coil,
    target([71,-49], -53, [40,-105], [-65,-52], [186,-18,.27], [-42,-9])],
  '8LP':[target([9,-115], 18, [129,-160], [-24,-124], [65,-44,.95], [-67,-74,1.42])],
  '8MP':[target([17,-118], 32, [158,-134], [-21,-120], [57,-83,.75], [-65,-51,1.01]), reachUp],
  '8HP':[target([21,-112], 41, [68,-97], [123,-68], [65,-57,.81], [-75,-82,1.15], -15), turn],
  '8LK':[target([14,-108], -17, [68,-175], [-63,-104], [116,-47,.56], [-34,-64,2.44])],
  '8MK':[target([32,-117], -19, [49,-197], [-81,-130], [150,-89,.18], [-65,-68,2.46]), turn],
  '8HK':[target([42,-118], -34, [68,-198], [-72,-117], [173,-102,.26], [-53,-36,.93]), turn],
  '6MP':[target([24,-117], 31, [173,-184], [13,-162], [76,-9], [-49,-15,.4]),
    target([-6,-122], 2, [68,-263], [-52,-173], [46,-9], [-59,-9]),
    target([29,-101], 39, [172,-102], [-1,-153], [76,-9], [-49,-15,.4])],
  '6HP':[target([65,-108], 45, [41,-104], [224,-157], [129,-80,.75], [-16,-9], -14), draw,
    target([72,-103], 49, [65,-85], [224,-157], [145,-61,.57], [-16,-9], -15)],
  '4MK':[target([31,-129], -29, [64,-206], [-82,-132], [150,-176,-.38], [17,-9]), chamber],
  '4HP':[target([6,-120], 18, [42,-116], [119,-208], [38,-9], [-64,-21,.69], -14), draw,
    target([9,-128], 8, [50,-135], [89,-262], [38,-9], [-45,-21,.69], -14)]
}

const followUps = {
  '4MK~HP':[target([51,-100], 38, [110,-136], [203,-120], [105,-9], [-47,-22,.72], -16), draw],
  '4HP~HP':[target([36,-107], 33, [103,-106], [175,-179], [93,-9], [-50,-22,.69], -17), cushion,
    target([42,-110], 24, [96,-129], [159,-222], [93,-9], [-45,-21,.65], -18)]
}

const high = target([17,-129], -18, [54,-207], [-89,-132], [112,-201,-.75], [-18,-9])
const heel = target([48,-132], -38, [46,-208], [-65,-119], [168,-174,-.14], [26,-9])

// After MP the weight is already forward. Carry it onto the support foot,
// raise the heel before contact and finish below the initial strike.
const heelLoad = target([21,-111],6,[101,-165],[-37,-135],[68,-47,.84],[-42,-9])
const heelPeak = target([41,-130],-33,[64,-212],[-81,-159],[132,-218,-.78],[5,-9])
const heelEnd = target([54,-117],-31,[67,-205],[-54,-122],[177,-124,.12],[26,-9])

// Weight transfers to the trailing foot as the lead heel steps out. Lift
// that heel only while its partner can carry the stance. Leave kicks alone.
function step(a, b, t) {
  const u = ease(t)
  const p = interpolate(a,b,u)
  const stride = b.frontAnkle[0]-a.frontAnkle[0]
  if (a.frontAnkle[1] === -9 && b.frontAnkle[1] === -9 && Math.abs(stride)>10) {
    const v = stride>0 ? u : 1-u
    const arc = Math.max(0, 1-(3*v-1)**2)
    p.frontAnkle[1] -= Math.min(17,Math.abs(stride)/2) * arc
    p.rearAnkle[1] += (-9-p.rearAnkle[1]) * arc
    if (p.rearAnkle[2]) p.rearAnkle[2] *= 1-arc
  }
  return p
}

function strike(t, ready, [hit, windup, follow = hit]) {
  if (t < .4) {
    const end = windup ? .14 : 0
    if (t < end) return interpolate(ready,windup,ease(t/end))
    return step(windup ?? ready,hit,(t-end)/(.4-end))
  }
  if (t < .6) return interpolate(hit,follow,ease((t-.4)/.2))
  // The knee folds before a kick lowers back into guard. Punches retract
  // quickly, with most of the remaining recovery spent regaining balance.
  if (windup === chamber || windup === coil) {
    return sequence(t, [[.6,follow], [.76,windup], [1,ready]])
  }
  const u = (t-.6)/.4
  if (ready.frontAnkle[1]<-9) return interpolate(follow,ready,ease(u))
  return step(follow,ready,1-(1-u)**2)
}

const gather = target([-11,-108], 6, [35,-145], [-47,-159], [46,-9], [-59,-9])
const open = target([0,-117], -3, [95,-178], [-99,-169], [46,-9], [-59,-9])
const charge = target([-3,-128], -5, [69,-268], [-80,-267], [46,-9], [-45,-14,.39])

function cast(pose, t, ready, inAir, move) {
  const air = p => inAir ? {...p, frontAnkle:ready.frontAnkle, rearAnkle:ready.rearAnkle} : p
  if (pose === '214LP') return sequence(t, [[0,ready], [.19,air(gather)],
    [.46,air(charge)], [.75,air(charge)], [.88,air(open)], [1,ready]])
  if (pose.startsWith('214')) return flarePose(t,ready,inAir,move?.beam?.tier ?? (pose==='214PP' ? 2 : 1))
  if (move?.super) {
    const focus = target([4,-94],13,[100,-186],[81,-132],[70,-9],[-59,-9])
    return sequence(t,[[0,ready],[.17,charge],[.29,open],[.4,focus],[.6,focus],[.76,cushion],[1,ready]])
  }
  if (move?.shotId) {
    const high = move.shotId==='236HP'
    const press = target([26,-105],26,high ? [129,-231] : [151,-139],
      high ? [111,-204] : [135,-117],[77,-9],[-57,-15,.38],8)
    return strike(t,ready,[press,draw])
  }
  const hand = pose.endsWith('HP') ? [130,-239] : [151,-136]
  const other = pose === '236MP' ? [-51,-137] : [-8,-168]
  const release = target([21,-111], 21, hand, other, [77,-9], [-60,-13,.35], 10)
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
const pivot = target([5,-105],-9,[41,-172],[-69,-169],[21,-53,.88],[-31,-9],-12)
const odFirst = target([33,-101],-15,[85,-161],[-40,-100],[161,-104,.12],[-23,-9])
const odSecond = target([48,-114],-14,[80,-208],[-57,-169],[173,-142,-.3],[3,-9])
const odHigh = target([14,-133],-29,[29,-159],[-117,-162],[83,-239,-.7],[-15,-9])
function rise(pose, t, ready, move, tick) {
  if (move?.super===1) {
    return sequence(tick,[[1,ready],[6,coil],[11,drive],[15,drive],[22,turn],[27,chamber],
      [30,heel],[36,heel],[41,cushion],[45,chamber],[48,rising],[50,rising],
      [62,vertical],[77,tuck],[95,spring],[103,cushion],[move.total,ready]])
  }
  if (move?.groundRush) {
    // The advancing kicks fold between windows. Plant the support foot
    // through the high finish and lower the knee before returning to guard.
    return sequence(tick,[[1,ready],[7,coil],[14,odFirst],[18,odFirst],[21,chamber],
      [23,odSecond],[26,odSecond],[31,cushion],[34,riseStart],[35,riseStart],
      [40,odHigh],[46,chamber],[50,planted],[move.total,ready]])
  }
  if (pose==='236HK' && move?.riseFrames) {
    if (move.launched && tick>=60) return sequence(tick,[[60,vertical],[69,tuck],[76,jump(1)]])
    return sequence(tick,[[1,ready],[11,draw],[20,chamber],[27,drive],[29,drive],
      [32,chamber],[34,heel],[35,heel],[41,coil],[46,chamber],[50,rising],
      [53,rising],[60,vertical],[69,tuck],[78,spring],[82,cushion],[move.total,ready]])
  }
  const first = pose === '236LK' ? riseStart : drive
  if (!move?.riseFrames || tick == null) {
    return sequence(t, [[0,ready], [.16,chamber], [.4,first], [.56,rising], [.65,vertical],
      [.72,tuck], [.8,planted], [.86,cushion], [1,ready]])
  }
  const [up,last] = move.riseFrames
  const start = move.startup
  const flight = (tick-up)/(last+1-up)
  if (tick < start) return sequence(tick/start, [[0,ready], [.51,chamber], [1,first]])
  if (tick < up && pose==='236MK') {
    // Separate the first kick, pivot and second lift using the move clock.
    // A held leg through this entire gap looks like the foot is sliding.
    return sequence(tick,[[start,drive],[17,drive],[21,chamber],[25,pivot],[29,wind],
      [32,chamber],[up-1,riseStart]])
  }
  if (tick <= last) return sequence(flight, [[0,rising], [.26,vertical], [.62,tuck], [1,spring]])
  const landing = (tick-last-1)/move.landingRecovery
  return sequence(landing, [[0,planted], [.28,cushion], [1,ready]])
}

// Step through on the rear foot before extending. From the first active tick
// the heel stays long as the hips rotate through the kick.
const impact = [
  [.10,target([-26,-92], 18, [57,-141], [-58,-118], [46,-9], [-59,-9])],
  [.18,target([16,-83], 37, [103,-123], [-37,-108], [85,-39,.41], [-59,-9])],
  [.23,target([54,-105], 11, [122,-182], [-20,-123], [109,-9], [14,-34,.71])],
  [.30,target([89,-124], -14, [133,-194], [-15,-152], [138,-78,.81], [99,-9])],
  [.40,target([122,-124], -47, [118,-204], [-34,-142], [245,-143,-.08], [99,-9])],
  [.60,target([118,-114], -39, [127,-189], [-17,-122], [248,-113,.12], [99,-9])],
  [.70,target([90,-120], -13, [135,-196], [-12,-115], [147,-80,.82], [99,-9])],
  [.77,target([51,-91], 21, [139,-128], [17,-96], [101,-9], [7,-33,.77])],
  [.86,target([3,-98], 29, [114,-137], [9,-112], [71,-31,.4], [-59,-9])],
  [.94,planted]
]

const grip = target([30,-95], 29, [141,-165], [126,-126], [66,-9], [-59,-9], 10)
const pull = target([19,-73], 26, [102,-156], [86,-122], [66,-9], [-59,-9], 12)
const frontThrow = [
  [.38,target([31,-114], 19, [140,-209], [123,-172], [66,-9], [-36,-19,.47], 10)],
  [.54,target([51,-93], 38, [182,-165], [166,-138], [77,-9], [-39,-22,.63], 10)],
  [.66,target([45,-73], 41, [154,-89], [121,-70], [77,-9], [-42,-25,.78], 10)],
  [.82,target([8,-93], 22, [88,-119], [24,-107], [64,-22,.56], [-59,-9])]
]
const backThrow = [
  [.36,target([13,-105], 12, [66,-224], [43,-192], [66,-9], [-59,-9], 9)],
  [.46,target([-9,-128], -11, [21,-273], [-34,-256], [38,-26,.7], [-59,-9], 4)],
  [.61,target([-49,-100], -31, [-144,-194], [-123,-158], [50,-24,.79], [-66,-9], -14)],
  [.70,target([-38,-75], -34, [-152,-104], [-100,-95], [32,-31,.76], [-66,-9], -14)],
  [.86,target([-16,-93], -11, [-57,-110], [-95,-153], [46,-9], [-66,-9], -4)]
]

// The lock starts at first contact and runs on unfrozen engine ticks.
// Unsuccessful grabs keep the original facing and return empty-handed.
function grab(back, t, ready, move, tick) {
  const start = move?.startup ?? 5
  if (move?.throwConnected && tick >= start && move.throwDuration > 0) {
    const q = (tick-start)/move.throwDuration
    return sequence(q, [[0,grip], [.2,pull], ...(back ? backThrow : frontThrow), [1,ready]])
  }
  return sequence(t, [[0,ready], [.15,planted], [.4,grip],
    [.6,target([33,-89], 38, [165,-134], [132,-97], [66,-9], [-59,-9], 12)],
    [.77,cushion], [1,ready]])
}

const brace = target([-11,-97], 7, [46,-217], [66,-145], [46,-9], [-59,-9], 10)

// Turn through a low advancing sweep. The shoulders change sides as the
// arms open, and the outside of the arc carries the attack past the body.
export const ring = {x:36,y:-106,radius:156,depth:57}
function stellarRing(t, ready) {
  return sequence(t, [
    [0,ready],
    [.15,target([-16,-74], 4, [12,-238], [27,-119], [35,-9], [-69,-17,.55])],
    [.29,target([-6,-60], 23, [111,-154], [-69,-88], [26,-9], [-64,-17,.55], 7)],
    [.4,target([14,-60], 38, [116,-75], [-56,-101], [35,-9], [-65,-17,.55], 10)],
    [.5,target([18,-56], 35, [74,-183], [-46,-113], [35,-9], [-65,-17,.55], 1)],
    [.6,target([14,-51], 33, [-39,-177], [-38,-82], [35,-9], [-65,-17,.55], -13)],
    [.74,target([5,-64], 15, [-57,-118], [86,-87], [32,-9], [-65,-17,.55], -16)],
    [.9,target([-8,-70], 6, [20,-166], [44,-105], [37,-9], [-70,-17,.55], 0)],
    [1,ready]
  ])
}

const sink = target([-11,-83], -7, [29,-191], [18,-128], [46,-9], [-59,-9])
const fold = target([-6,-92], 12, [58,-172], [35,-136], [70,-92,.7], [11,-46,1])
const dropKick = target([28,-109], -55, [10,-222], [-110,-130], [157,-121,.12], [152,-84,.22])
const kickEnd = target([36,-98], -59, [16,-200], [-114,-112], [163,-109,.13], [160,-71,.26])
const hover = target([60,-115], -15, [132,-201], [-53,-143], [146,-130,.1], [103,-78,.3])
const hipDrop = target([93,-77], -39, [119,-197], [-52,-112], [183,-151,-.15], [165,-102,.1])
const hipEnd = target([99,-60], -49, [114,-184], [-61,-94], [191,-112,.04], [176,-75,.19])
const catchDrop = target([63,-69], -24, [120,-130], [-32,-111], [115,-28,.33], [36,-18,.35])
const sit = target([41,-53], -5, [104,-88], [-40,-94], [94,-9], [-22,-9])

function vanish(pose, t, ready, move, tick) {
  if (pose === '4KKK') return sequence(t, [
    [0,ready], [.23,sink],
    [.38,target([-21,-109], -24, [41,-191], [-47,-120], [63,-52,.61], [-66,-9])],
    [.56,target([-25,-108], -11, [77,-175], [-76,-155], [51,-46,.8], [-66,-9])],
    [.71,target([-12,-80], 24, [127,-134], [-8,-96], [58,-9], [-66,-9])],
    [.88,planted], [1,ready]
  ])
  const down = pose === '2KKK'
  const extend = down ? hipDrop : dropKick
  const finish = down ? hipEnd : kickEnd
  if (move?.flight && tick != null) {
    const [up,last] = move.flight
    const contact = move.startup
    const appear = move.invulnerable[1]+1
    return sequence(tick, [[0,ready], [11,sink], [up-1,planted], [up,spring],
      [appear,fold], ...(down ? [[contact-6,hover]] : []), [contact,extend], [contact+move.active-1,finish],
      [last,down ? catchDrop : spring], [last+1,down ? sit : planted],
      [last+4,cushion], [move.total+1,ready]])
  }
  return sequence(t, [[0,ready], [.13,sink], [.3,down ? hover : fold], [.4,extend], [.6,finish],
    [.72,down ? catchDrop : spring], [.82,down ? sit : planted], [.89,cushion], [1,ready]])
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
  if (pose === '2HP') return stellarRing(t,ready)
  if (pose === 'HPHK') return sequence(t, [[0,ready], ...impact, [1,ready]])
  if (pose === 'LPLK' || pose === '4LPLK') return grab(pose === '4LPLK',t,ready,move,moveTick)
  if (pose.endsWith('KKK')) return vanish(pose,t,ready,move,moveTick)
  if (pose === '22K' || pose === '22KK') {
    const openPalm = target([5,-108],-7,[65,-215],[69,-132],[52,-9],[-67,-9])
    const counter = target([46,-104],36,[190,-152],[143,-121],[97,-9],[-48,-19,.46],7)
    if (move?.trigger) {
      const first = move.trigger
      if (moveTick<=first) return sequence(moveTick, [[0,ready],[move.veil[0],openPalm],[first,openPalm]])
      return sequence(moveTick,[[first,openPalm],[move.startup-5,draw],[move.startup,counter],
        [move.startup+move.active,counter],[move.total,ready]])
    }
    return sequence(t, [[0,ready],[.4,openPalm],[.6,openPalm],[.71,brace],[1,ready]])
  }
  if (pose === 'MPMK') return sequence(t, [[0,ready], [.4,brace], [.6,brace], [.76,planted], [1,ready]])
  if (move?.airTarget) {
    const snap = target([18,-113],-26,[61,-187],[-70,-131],[142,-98,.3],[-59,-68,.95])
    const drop = target([28,-96],-17,[78,-149],[-41,-104],[137,-44,.54],[-66,-93,.84])
    return sequence(moveTick,[[1,turn],[5,tuck],[8,snap],[10,snap],[11,turn],[13,drop],[16,drop],[22,ready]])
  }
  if (pose === '5HK') return sequence(t, [[0,ready], [.18,chamber], [.4,high],
    [.55,heel], [.6,heel], [.8,chamber], [1,ready]])
  if (Object.hasOwn(followUps,move?.target)) return strike(t,ready,followUps[move.target])
  if (pose === '5MK' && followUp) return sequence(t,[[0,ready],[.16,heelLoad],[.33,heelPeak],
    [.4,heel],[.6,heelEnd],[.74,chamber],[.86,planted],[1,ready]])
  if (pose.startsWith('236') && pose.endsWith('K')) return rise(pose,t,ready,move,moveTick)
  if (pose.startsWith('214') || pose.startsWith('236')) return cast(pose,t,ready,inAir,move)
  return Object.hasOwn(strikes,pose) ? strike(t,ready,strikes[pose]) : ready
}
