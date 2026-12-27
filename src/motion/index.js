import { ease, interpolate, sequence, target } from './rig.js'
import * as ingrid from './ingrid.js'

// Local coordinates face right. The ground is y = 0. Timing belongs to the
// trainer, so sampling a paused frame needs no renderer state or wall clock.
const snapBack = t => 1 - (1 - t) ** 2

const punches = {
  '5LP': target([4,-111], 25, [156,-179], [32,-153], [68,-9], [-81,-13,.32]),
  '5MP': target([22,-104], 35, [180,-172], [51,-138], [84,-9], [-70,-16,.46]),
  '5HP': target([32,-103], 37, [102,-142], [190,-191], [94,-9], [-60,-20,.65], -17),
  '2LP': target([-1,-67], 37, [151,-102], [33,-99], [58,-9], [-95,-22,.84]),
  '2MP': target([15,-64], 40, [176,-126], [51,-97], [72,-9], [-88,-22,.84]),
  '2HP': target([19,-94], 21, [88,-141], [149,-202], [73,-9], [-70,-21,.76], -16)
}

const kicks = {
  '5LK': target([15,-128], -12, [80,-208], [8,-173], [136,-86,.23], [-35,-9]),
  '5MK': target([27,-133], -29, [78,-208], [8,-163], [158,-138,-.16], [-12,-9]),
  '5HK': target([37,-134], -42, [70,-198], [3,-153], [153,-200,-.48], [1,-9]),
  '2LK': target([3,-64], 17, [78,-133], [18,-114], [128,-25,.18], [-96,-22,.84]),
  '2MK': target([25,-60], -12, [78,-138], [24,-106], [152,-19,.39], [-80,-22,.84]),
  '2HK': target([41,-51], -42, [62,-130], [-47,-35], [170,-15,.19], [-75,-22,.84])
}

const load = target([-20,-77], 29, [65,-138], [8,-112], [54,-9], [-88,-9])
const chamber = target([7,-123], -7, [65,-184], [16,-171], [70,-67,.64], [-44,-9])
const thrust = target([25,-96], 42, [177,-140], [163,-121], [100,-9], [-73,-15,.43], 7)

// Each attacking pose has a wind-up, first contact and optional follow-through
// and retraction. The stage owns translation, gravity and actual reach checks.
const commands = {
  '6MP': [
    target([-10,-116], 9, [32,-283], [16,-171], [58,-28,.4], [-79,-9]),
    target([35,-101], 40, [173,-161], [65,-142], [103,-9], [-59,-19,.65]),
    target([36,-97], 46, [201,-116], [69,-131], [103,-9], [-59,-19,.65])
  ],
  '6HP': [
    target([-14,-95], 13, [73,-176], [-39,-104], [65,-9], [-82,-9]),
    target([36,-97], 41, [100,-146], [194,-124], [103,-9], [-60,-20,.71], -15),
    target([43,-99], 39, [200,-153], [83,-136], [110,-9], [-55,-19,.64])
  ],
  '6HK': [
    target([6,-126], -8, [52,-167], [-64,-125], [-15,-67,.9], [-35,-9], -8),
    target([50,-130], -37, [72,-196], [-66,-154], [178,-158,-.29], [7,-10,.1]),
    target([47,-126], -32, [76,-180], [-71,-143], [175,-115,.31], [7,-10,.1]),
    chamber
  ],
  '4HP': [
    load,
    target([13,-113], 20, [77,-144], [145,-210], [62,-9], [-70,-17,.54], -17),
    target([15,-124], 2, [78,-148], [96,-270], [62,-9], [-62,-22,.82], -14)
  ],
  '4HK': [
    chamber,
    target([25,-132], -25, [58,-195], [11,-162], [138,-193,-.41], [-12,-9]),
    target([25,-128], -25, [58,-195], [11,-162], [149,-104,.42], [-12,-9]),
    chamber
  ]
}

const aerial = {
  '8LP': target([2,-110], 26, [123,-112], [30,-159], [57,-61,.85], [-63,-45,1]),
  '8MP': target([6,-114], 22, [143,-168], [24,-146], [68,-51,.76], [-60,-43,.91]),
  '8HP': target([9,-111], 32, [81,-144], [145,-103], [63,-54,.94], [-61,-69,1], -14),
  '8LK': target([17,-116], -7, [74,-186], [23,-153], [129,-54,.43], [-31,-62,2.55]),
  '8MK': target([29,-120], -31, [62,-194], [9,-160], [157,-93,.26], [-58,-64,2.55]),
  '8HK': target([43,-113], -36, [78,-173], [-43,-130], [164,-57,.45], [-42,-61,1])
}

const raised = target([9,-129], -19, [56,-196], [11,-166], [63,-236,-1], [-18,-9])
const airCross = target([21,-116], 27, [72,-152], [163,-129], [64,-62,.8], [-59,-60,1], -15)
const twoHits = ['6MP','6HP','4HK','8MP']

function reaction(ready) {
  const y = ready.hip[1] < -90 ? -168 : -123
  return target([8,y+64], -16, [45,y-29], [-32,y+46], ready.frontAnkle, ready.rearAnkle)
}

function keyframes(pose, ready) {
  if (Object.hasOwn(commands, pose)) return commands[pose]
  if (pose === '8MP') return [ready, aerial[pose], airCross]
  if (Object.hasOwn(aerial, pose)) return [ready, aerial[pose]]
  if (Object.hasOwn(punches, pose)) {
    const windup = pose.endsWith('HP') ? load : ready
    return [windup, punches[pose]]
  }
  if (Object.hasOwn(kicks, pose)) {
    const windup = pose.startsWith('2') ? load : chamber
    return [windup, kicks[pose], kicks[pose], windup]
  }
  if (pose.startsWith('236')) {
    return [
      target([-28,-86], 4, [-3,-108], [-54,-111], [63,-9], [-95,-9]),
      thrust
    ]
  }
  if (pose.startsWith('214')) {
    return [
      target([0,-117], -11, [53,-182], [-68,-126], [-53,-59,1], [-27,-11,.17], -12),
      target([30,-147], -31, [77,-199], [-103,-179], [160,-168,-.2], [-10,-46,.9], 5),
      target([29,-149], -28, [62,-204], [-106,-188], [158,-138,.2], [-19,-52,.99], 13),
      target([4,-119], 14, [67,-192], [-43,-132], [-58,-68,.74], [-22,-12,.25], -10)
    ]
  }
  if (pose === 'hit') return [ready, reaction(ready)]
  if (pose === 'block') {
    const y = ready.hip[1] < -90 ? -166 : -121
    return [ready, target([-19,y+60], 16, [46,y-42], [27,y-37], ready.frontAnkle, ready.rearAnkle)]
  }
  return [ready, ready]
}

// Advance 64 local units per cycle. While one foot swings, the other travels
// at exactly the opposite velocity to the body and stays planted in the world.
function walk(t, direction, narrow = false) {
  // Start at the wide stance, so the first step picks up directly from guard.
  const phase = (t + .5) % 1
  const u = (phase * 2) % 1
  const swing = phase < .5
  const lead = swing === (direction >= 0)
  const lift = Math.sin(Math.PI * u)
  const sign = direction < 0 ? -1 : 1
  const advance = sign * 32 * (ease(u) - .5)
  const support = sign * 32 * (.5 - u)
  const y = 4 * lift - 2
  if (narrow) return target(
    [-4 + 2 * sign, -116 + y], 4 + 5 * sign,
    [87 + 6 * (lead ? lift : -lift), -167 + y], [-9, -137 - y],
    [30 + (lead ? advance : support), -9 - (lead ? 12 * lift : 0)],
    [-43 + (lead ? support : advance), -9 - (lead ? 0 : 13 * lift)]
  )
  return target(
    [-5 + 3 * sign, -109 + y], 12 + 5 * sign,
    [61 + 5 * (lead ? lift : -lift), -181 + y], [24, -158 - y],
    [34 + (lead ? advance : support), -9 - (lead ? 18 * lift : 0)],
    [-66 + (lead ? support : advance), -9 - (lead ? 0 : 16 * lift), lead ? 0 : .44 * lift]
  )
}

const compressed = target([-10,-77], 29, [74,-139], [23,-120], [60,-9], [-87,-17,.5])
const lifted = target([3,-121], 13, [82,-203], [29,-168], [45,-24,.8], [-58,-21,.79])
const flat = target([0,-18], -66, [23,-16], [-13,-14], [130,-10,-1.1], [74,-10,-.8], 0)

function airborne(direction) {
  return target([0,-111], 11 + direction * 13, [72,-195], [17,-153],
    [48 + direction * 8,-76,1], [-49,-51 + direction * 12,1.1])
}

// Local joint targets only. The stage lifts and moves the whole skeleton.
// Plant, drive the elbow up close to the body, then raise the leading knee.
const planted = target([2,-107], 21, [80,-167], [48,-153], [45,-9], [-82,-9])
const cushion = target([0,-78], 27, [82,-138], [26,-118], [45,-9], [-82,-9])

function uppercut(pose, t, ready) {
  const power = pose === '623HP' ? 2 : pose === '623MP' ? 1 : 0
  const x = 145 + 9 * power
  const shift = 5 * power
  return sequence(t, [
    [0,ready],
    [.16,target([-7,-80], 27, [79,-147], [14,-107], [60,-9], [-82,-15,.4])],
    [.31,target([17,-78], 35, [86,-145], [97,-106], [72,-9], [-69,-16,.45], -6)],
    [.4,target([29+shift,-92], 29, [58,-115], [x,-170-4*power], [84,-9], [-57,-17,.52], -16)],
    [.45,target([36+shift,-107], 24, [53,-132], [x,-205-4*power], [84,-9], [-44,-19,.64], -16)],
    [.5,target([41+shift,-120], 20, [48,-145], [x-5,-241], [87,-37,.69], [-24,-25,.91], -17)],
    [.6,target([41,-117], 14, [44,-142], [122+shift,-267], [93,-74-6*power,.93], [-19,-33,1], -16)],
    [.68,target([22,-111], 12, [67,-148], [95,-239], [83,-58,.87], [-34,-29,.9], -14)],
    [.75,target([9,-114], 17, [83,-171], [68,-201], [66,-22,.62], [-63,-20,.66], 6)],
    [.8,planted],
    [.86,cushion],
    [1,ready]
  ])
}

// Ryu pulls from a wide stance, then turns a shoulder or drops under the
// target and extends one foot. Misses share the reach and retract empty.
const grasp = target([28,-107],32,[148,-168],[122,-134],[72,-9],[-72,-9],12)
const shoulder = [
  [.36,target([12,-86],-14,[54,-181],[15,-156],[52,-9],[-65,-9],-11)],
  [.52,target([45,-97],46,[140,-182],[153,-139],[75,-9],[-56,-16,.45],-15)],
  [.68,target([51,-78],47,[171,-91],[142,-69],[78,-9],[-35,-29,.74],-8)]
]
const roll = [
  [.34,target([2,-53],-43,[59,-130],[26,-111],[89,-36,.4],[-63,-9])],
  [.46,target([-21,-40],-59,[1,-129],[-46,-139],[8,-162,-.8],[41,-16,.42])],
  [.61,target([-55,-58],-43,[-129,-145],[-147,-110],[-119,-158,-.7],[18,-9],-10)],
  [.81,target([-29,-72],-23,[-111,-156],[-87,-115],[41,-9],[-82,-9],-15)]
]

function ryuThrow(ready,t,move,tick) {
  if (!move?.throwConnected || tick<move.startup) {
    return sequence(t,[[0,ready],[.4,grasp],[.6,grasp],[.8,cushion],[1,ready]])
  }
  const elapsed = (tick-move.startup)/move.throwDuration
  return sequence(elapsed,[[0,grasp],[.2,cushion],...(move.backThrow ? roll : shoulder),[1,ready]])
}

function motion(pose, t, ready, direction) {
  if (pose === 'walk') return walk(t, direction)
  if (pose === 'takeoff') return sequence(t, [[0,ready], [.48,compressed], [1,lifted]])
  if (pose === 'jump') return sequence(t, [[0,lifted], [.41,airborne(direction)], [1,lifted]])
  if (pose === 'land') return sequence(t, [[0,lifted], [.25,compressed], [1,ready]])
  if (pose === 'dash') {
    const surge = direction < 0
      ? target([-21,-118], -14, [46,-198], [-14,-165], [66,-29,.37], [-81,-25,.26])
      : target([10,-90], 47, [122,-147], [54,-121], [78,-19,.21], [-96,-17,.51])
    const brake = direction < 0
      ? target([-29,-93], -3, [41,-177], [-12,-135], [60,-25,.76], [-101,-9])
      : target([23,-86], 31, [117,-153], [67,-119], [94,-9], [-68,-32,.91])
    return sequence(t, [[0,ready], [.12,compressed], [.4,surge], [.73,brake], [1,ready]])
  }
  if (pose === 'captured') {
    const curl = target([1,-112], 22, [73,-178], [68,-145], [34,-48,.6], [-54,-58,.98])
    const fall = target([0,-114], -4, [81,-138], [-84,-136], [51,-16,.5], [-27,-13,.32])
    return sequence(t, [[0,reaction(ready)], [.25,curl], [.52,curl], [.82,fall], [1,fall]])
  }
  if (pose === 'knockdown') {
    const fall = target([4,-93], -53, [44,-132], [-44,-85], [95,-57,.32], [9,-36,.8])
    const rise = target([-20,-51], -19, [57,-101], [-98,-19], [51,-9], [-74,-18,.53])
    return sequence(t, [[0,reaction(ready)], [.14,fall], [.34,flat], [.72,flat],
      [.82,rise], [.91,compressed], [1,ready]])
  }
  if (t <= 0 || t >= 1 || pose === 'idle') return ready
  if (pose.startsWith('623')) return uppercut(pose, t, ready)
  const [load, start, end = start, retract = ready] = keyframes(pose, ready)
  // Accelerate into impact. The timing layer alone controls the frozen ticks.
  if (t < .4) {
    const windup = load === ready ? 0 : .125
    if (t < windup) return interpolate(ready, load, snapBack(t / windup))
    return interpolate(load, start, ((t - windup) / (.4 - windup)) ** 1.3)
  }
  if (t < .6) {
    if (pose === '4HK') return sequence(t, [[.4,start], [.48,raised], [.55,end]])
    const span = twoHits.includes(pose) ? .15 : .2
    return interpolate(start, end, ease(Math.min(1, (t - .4) / span)))
  }
  if (retract === ready) return interpolate(end, ready, snapBack((t - .6) / .4))
  if (t < .76) return interpolate(end, retract, snapBack((t - .6) / .16))
  return interpolate(retract, ready, snapBack((t - .76) / .24))
}

// Two equal bones meet at the intersection of two circles. Keep elbows
// pointing down and knees pointing forward as targets accelerate and retract.
function hinge([x,y], [u,v], length, bend) {
  const dx = u - x, dy = v - y
  const d = Math.max(Math.hypot(dx, dy), 1)
  const k = bend * Math.sqrt(Math.max(0, length ** 2 - d ** 2 / 4)) / d
  // At full crouch a shin foreshortens when its knee meets the floor.
  return [x + dx / 2 - k * dy, Math.min(-9, y + dy / 2 + k * dx)]
}

function toe([x,y,angle=0]) {
  return [x + 22 * Math.cos(angle), y + 22 * Math.sin(angle)]
}

export function samplePose({ pose = 'idle', time = 0, progress = 0, crouch = false,
  direction = 0, landingProgress, previous, blend = 1,
  character, move, moveTick, airborne: airMove, target: followUp } = {}) {
  const isIngrid = character === 'ingrid'
  const low = /^2[LMH][PK]$/.test(pose) || (crouch && ['idle','block','hit'].includes(pose))
  const bob = Math.sin(time * 5)
  const sway = 2 * Math.cos(time * 5)
  const guard = isIngrid ? ingrid.guard(low, pose === 'idle' ? time : 0) : low
    ? target([-12+sway,-66+bob], 29, [62,-133+2*bob], [28,-110+bob], [46,-9], [-90,-22,.84])
    : target([-6+sway,-111+3*bob], 13, [61,-187+4*bob], [23,-156+2*bob], [45,-9], [-82,-9])
  const inAir = Object.hasOwn(aerial, pose) || (isIngrid && airMove)
  const heading = Math.sign(direction)
  let p
  if (isIngrid && pose === 'walk') p = walk(progress, heading, true)
  else if (isIngrid && !['hit','block','knockdown'].includes(pose)) {
    p = ingrid.sample(pose, progress, guard, heading, {move,moveTick,inAir,followUp})
  } else if (pose.endsWith('LPLK')) p = ryuThrow(guard,progress,move,moveTick)
  else p = motion(pose, progress, inAir ? airborne(heading) : guard, heading)
  // Only present during landing recovery. Catch the trailing leg first,
  // keeping some of the attack silhouette until the hips absorb the impact.
  if (inAir && landingProgress != null) {
    const landing = isIngrid ? ingrid.planted : planted
    const catchStep = interpolate(p, landing, .4)
    catchStep.hip = [9,-96]
    catchStep.rearAnkle = landing.rearAnkle
    p = sequence(landingProgress, [[0,catchStep], [.37,isIngrid ? ingrid.cushion : cushion], [1,guard]])
  }
  // A cancel can begin in a low or fully extended stance. Blend only the
  // startup, before the first active tick fixes the strike position.
  if (previous && blend < 1) p = interpolate(p,previous,1-blend)
  const [x,y] = p.hip
  const cx = x + p.lean, cy = y - Math.sqrt(66 ** 2 - p.lean ** 2)
  const knockedBack = pose === 'hit' || pose === 'knockdown'
  const tilt = Math.max(-42, 11 + p.lean * .37 + (knockedBack ? Math.min(0, p.lean * .7) : 0))
  const head = [cx + tilt, cy - Math.sqrt(43 ** 2 - tilt ** 2)]
  const frontShoulder = [cx + p.turn, cy + 3], rearShoulder = [cx - p.turn, cy + 1]
  const frontToe = toe(p.frontAnkle), rearToe = toe(p.rearAnkle)
  const rearPunch = pose === '6HP' || pose === '8MP' ? p.rearFist[0] > p.frontFist[0]
    : pose.startsWith('623') || (pose.length === 3 && pose.endsWith('HP'))
  // The overhead rotates its elbow over the shoulder at full extension.
  const overhand = !isIngrid && pose === '6MP' && progress >= .125 && progress < .6
  // The detached edge of Stellar Ring can strike beyond the exposed arm.
  const sweep = isIngrid && pose==='2HP'
  const ring = sweep && progress>=.4 && progress<.6 ? ingrid.ring : null
  const contact = sweep ? [ingrid.ring.x+ingrid.ring.radius,ingrid.ring.y]
    : isIngrid && pose==='2KKK' ? p.hip
    : pose.endsWith('LPLK') || move?.veil ? p.frontFist
    : pose.endsWith('K') ? frontToe : rearPunch ? p.rearFist : p.frontFist
  return {
    ...p, head, collar: [cx,cy], frontShoulder, rearShoulder, frontToe, rearToe, contact, ring,
    frontElbow: hinge(frontShoulder, p.frontFist, 53, overhand ? -1 : 1),
    rearElbow: hinge(rearShoulder, p.rearFist, 53, 1),
    frontKnee: hinge(p.hip, p.frontAnkle, 66, -1),
    rearKnee: hinge(p.hip, p.rearAnkle, 66, -1)
  }
}

// Pivot the articulated dummy around the hips. Ease the last few frames onto
// the same prone pose that starts the wake-up animation.
function carryPose(p,carry,facing) {
  const {rotation,q,lift} = carry
  const c = Math.cos(rotation), s = Math.sin(rotation)*facing
  const mix = ease(Math.max(0,Math.min(1,(q-.72)/.16)))
  const rest = mix ? samplePose({pose:'knockdown',progress:.55}) : null
  const [x,y] = p.hip
  const drop = 86 * ease(Math.max(0,Math.min(1,(q-.66)/.18)))
  for (const key of Object.keys(p)) {
    if (!Array.isArray(p[key])) continue
    const dx = p[key][0]-x, dy = p[key][1]-y
    const u = x+c*dx-s*dy, v = y+drop-lift+s*dx+c*dy
    // The back throw leaves the target lying with the opposite facing.
    const sign = rotation*facing>0 ? -1 : 1
    p[key] = [u*(1-mix)+(rest ? sign*rest[key][0]*mix : 0),
      Math.min(-4,v*(1-mix)+(rest ? rest[key][1]*mix : 0))]
  }
}

// Join the tapered strokes into one silhouette before filling it.
function ink(ctx, ...strokes) {
  ctx.beginPath()
  for (const [[x,y], [u,v], a, b = a] of strokes) {
    const angle = Math.atan2(v-y, u-x) + Math.PI/2
    ctx.moveTo(x + a * Math.cos(angle), y + a * Math.sin(angle))
    ctx.arc(x, y, a, angle, angle + Math.PI)
    ctx.arc(u, v, b, angle - Math.PI, angle)
    ctx.closePath()
  }
  ctx.fill()
}

export function drawFighter(ctx, {
  x = 0, y = 0, scale = 1, facing = 1, color = '#262622', paper = '#f7f5ed', ...options
} = {}) {
  if (options.hidden) return
  const p = samplePose(options)
  if (options.carry) carryPose(p,options.carry,facing)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale * facing, scale)
  ctx.fillStyle = color
  const leg = (knee, ankle, toe) => ink(ctx,
    [p.hip, knee, 12, 9], [knee, ankle, 9, 7], [ankle, toe, 9, 5])
  const arm = (shoulder, elbow, fist) => ink(ctx,
    [shoulder, elbow, 10, 7], [elbow, fist, 7, 8], [fist, fist, 12])
  // Lay down paper first so scenery never shows through the paler limbs.
  function far(draw, ...points) {
    ctx.save()
    ctx.fillStyle = paper
    draw(...points)
    ctx.strokeStyle = paper
    ctx.lineWidth = 3.5
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.fillStyle = color
    ctx.globalAlpha *= .75
    ctx.fill()
    ctx.restore()
  }
  if (p.ring) {
    ctx.beginPath()
    const {x,y,radius,depth} = p.ring
    const turn = (options.progress-.4)*5
    ctx.ellipse(x,y,radius,depth,0,-2.65+turn*1.6,.7+turn*1.8)
    ctx.strokeStyle = '#b87212'
    ctx.lineWidth = 6
    ctx.lineCap = 'round'
    ctx.stroke()
  }
  far(leg, p.frontKnee, p.frontAnkle, p.frontToe)
  far(arm, p.frontShoulder, p.frontElbow, p.frontFist)
  leg(p.rearKnee, p.rearAnkle, p.rearToe)
  ink(ctx, [p.hip, p.collar, 13, 18], [p.collar, p.head, 10, 7], [p.head, p.head, 24])
  ctx.fillStyle = paper
  ink(ctx, [p.rearElbow, p.rearFist, 10, 11], [p.rearFist, p.rearFist, 15])
  ctx.fillStyle = color
  arm(p.rearShoulder, p.rearElbow, p.rearFist)
  ctx.restore()
  return p
}
