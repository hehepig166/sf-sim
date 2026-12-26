// Local coordinates face right. The ground is y = 0. Timing belongs to the
// trainer, so sampling a paused frame needs no renderer state or wall clock.
const mix = (a, b, t) => a + (b - a) * t
const ease = t => t * t * (3 - 2 * t)

// The targets are hip, horizontal lean, fists, ankles and shoulder rotation.
// An optional final ankle coordinate tilts the foot in radians.
function target(hip, lean, frontFist, rearFist, frontAnkle, rearAnkle, turn = 16) {
  return { hip, lean, frontFist, rearFist, frontAnkle, rearAnkle, turn }
}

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

function keyframes(pose, ready) {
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
  if (pose.startsWith('623')) {
    const drop = pose.endsWith('LP') ? 22 : pose.endsWith('MP') ? 11 : 0
    return [
      load,
      target([43,-111], 25, [113,-150], [178,-211], [105,-9], [-40,-25,.9], -14),
      target([49,-144+drop], 3, [80,-171+drop], [97,-284+drop], [96,-79+drop,.81], [0,-31+drop*.4,.83], -16),
      target([28,-93], 14, [87,-141], [98,-187], [89,-12,.18], [-43,-12,.19], -8)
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
  if (pose === 'hit') {
    const y = ready.hip[1] - 57
    return [ready, target([8,y+64], -16, [45,y-29], [-32,y+46], ready.frontAnkle, ready.rearAnkle)]
  }
  if (pose === 'block') {
    const y = ready.hip[1] - 55
    return [ready, target([-19,y+60], 16, [46,y-42], [27,y-37], ready.frontAnkle, ready.rearAnkle)]
  }
  return [ready, ready]
}

function interpolate(a, b, t) {
  const state = {}
  for (const key in a) {
    if (Array.isArray(a[key])) {
      state[key] = [mix(a[key][0], b[key][0], t), mix(a[key][1], b[key][1], t)]
      if (a[key].length > 2 || b[key].length > 2) {
        state[key].push(mix(a[key][2] ?? 0, b[key][2] ?? 0, t))
      }
    } else {
      state[key] = mix(a[key], b[key], t)
    }
  }
  return state
}

function motion(pose, t, ready) {
  if (t <= 0 || t >= 1 || pose === 'idle') return ready
  const [load, start, end = start, retract = ready] = keyframes(pose, ready)
  if (t < .4) {
    if (load === ready) return interpolate(ready, start, ease(t / .4))
    if (t < .15) return interpolate(ready, load, ease(t / .15))
    return interpolate(load, start, ease((t - .15) / .25))
  }
  if (t < .6) return interpolate(start, end, ease((t - .4) / .2))
  if (retract === ready) return interpolate(end, ready, ease((t - .6) / .4))
  if (t < .8) return interpolate(end, retract, ease((t - .6) / .2))
  return interpolate(retract, ready, ease((t - .8) / .2))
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

export function samplePose({ pose = 'idle', time = 0, progress = 0, crouch = false } = {}) {
  const low = /^2[LMH][PK]$/.test(pose) || (crouch && ['idle','block','hit'].includes(pose))
  const bob = Math.sin(time * 5)
  const sway = 2 * Math.cos(time * 5)
  const ready = low
    ? target([-12+sway,-66+bob], 29, [77,-133+2*bob], [28,-110+bob], [56,-9], [-96,-22,.84])
    : target([-6+sway,-111+3*bob], 13, [82,-187+4*bob], [23,-156+2*bob], [60,-9], [-87,-9])
  const p = motion(pose, progress, ready)
  const [x,y] = p.hip
  const cx = x + p.lean, cy = y - Math.sqrt(66 ** 2 - p.lean ** 2)
  const tilt = 11 + p.lean * .37 + (pose === 'hit' ? Math.min(0, p.lean * .7) : 0)
  const head = [cx + tilt, cy - Math.sqrt(43 ** 2 - tilt ** 2)]
  const frontShoulder = [cx + p.turn, cy + 3], rearShoulder = [cx - p.turn, cy + 1]
  const frontToe = toe(p.frontAnkle), rearToe = toe(p.rearAnkle)
  const rearPunch = pose.startsWith('623') || /^[25]HP$/.test(pose)
  const contact = pose.endsWith('K') ? frontToe : rearPunch ? p.rearFist : p.frontFist
  return {
    ...p, head, collar: [cx,cy], frontShoulder, rearShoulder, frontToe, rearToe, contact,
    frontElbow: hinge(frontShoulder, p.frontFist, 53, 1),
    rearElbow: hinge(rearShoulder, p.rearFist, 53, 1),
    frontKnee: hinge(p.hip, p.frontAnkle, 66, -1),
    rearKnee: hinge(p.hip, p.rearAnkle, 66, -1)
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
  const p = samplePose(options)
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
