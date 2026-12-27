// Original practice geometry, in world units. y is negative above the floor.
// A contact is an overlap of a live strike and a vulnerable region. Pushboxes
// constrain position independently. No coordinates depend on canvas dimensions.
import { beamShape, beamOverlaps } from './beams.js'
import { vanishHeight } from './ingrid-actions.js'
import { shotBox } from './sun-shot.js'
import { samplePose } from '../motion/index.js'
import { reach, stage } from './movement.js'
import { activeIndex, progressAt, riseOffset } from './track.js'

const box = (left,top,right,bottom) => ({left,top,right,bottom})
export const overlaps = (a,b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
  && (!a.beam || beamOverlaps(a,b)) && (!b.beam || beamOverlaps(b,a))
const worldBox = (x,y,dir,left,top,right,bottom) => dir===1
  ? box(x+left,y+top,x+right,y+bottom) : box(x-right,y+top,x-left,y+bottom)
const guard = 64

// The dummy has a stable standing profile through ordinary hit and block stun.
// Its exposed side changes when the attacker passes its center.
export function hurtboxes(x,y,dir,low=false) {
  const at = (...coords) => worldBox(x,y,dir,...coords)
  return low
    ? [at(4,-182,60,-126),at(-32,-129,guard,-52),at(-72,-55,guard,0)]
    : [at(-36,-240,49,-192),at(-31,-194,guard,-88),at(-61,-91,guard,0)]
}

export function pushbox(x,y) {
  return box(x-stage.body/2,y-154,x+stage.body/2,y)
}

function approach(pose,progress) {
  const {move} = pose
  if (move.impact) {
    const u = Math.max(0,Math.min(1,(progress-.15)/.17,(.86-progress)/.23))
    return (move.step ?? 54)*u*u*(3-2*u)
  }
  if (move.grab || move.passive || move.vanish || move.veil || move.airborne || move.projectile || move.charge || move.beam) return 0
  const [tip] = samplePose({...pose,progress:.4,moveTick:move.startup}).contact
  // Keep the tip near the measured front edge without moving the stance
  // toward an opponent. This offset is identical on contact and whiff.
  const stride = Math.max(-20,Math.min(72,reach(move)-guard-tip-7))
  const end = move.airborneFrames || move.riseFrames || move.groundRush ? .8 : 1
  const u = Math.max(0,Math.min(1,progress/.4,(end-progress)/(end-.6)))
  return stride*u*u*(3-2*u)
}

// t is the unfrozen, one-based tick within the action.
export function attackFrame(body,id,move,t,progress=progressAt(move,t)) {
  const {facing,heading,character} = body
  const pose = {pose:id,move,character,moveTick:t,airborne:move.airborne,target:move.target,direction:heading}
  if (move.hover && body.y===0 && body.pose!=='land') pose.airborne = false
  const lift = move.vanish ? vanishHeight(move,t)
    : move.airborneFrames || move.riseFrames || move.groundRush ? riseOffset(id,move,t).y : 0
  const x = body.x+facing*approach(pose,progress)
  const y = 0-body.y-lift
  const actor = {...pose,x,y,facing,progress}
  if (move.vanish) actor.hidden = t>=move.invulnerable[0] && t<=move.invulnerable[1]
  const index = activeIndex(move,t)
  const attacks = []
  if (move.passive) return {actor,attacks,index:-1}
  if (move.sunShot) {
    const shot = shotBox(body,move.shotId ?? id,t-move.startup)
    if (shot) attacks.push(shot)
    return {actor,attacks,index:shot ? 0 : -1}
  }
  if (index < 0 || move.projectile) return {actor,attacks,index}
  if (move.airborne && body.toLand != null && body.toLand<=0) return {actor,attacks,index}
  const joints = samplePose(actor)
  const [tip,height] = joints.contact
  const at = (...coords) => worldBox(x,y,facing,...coords)
  const window = move.hits?.[index]
  const limit = reach(window?.range!=null ? window : move)-guard-(x-body.x)*facing
  if (move.grab) {
    attacks.push({...at(28,-185,limit,-75),grab:true})
    return {actor,attacks,index}
  }
  if (move.beam) {
    // Measure from the caster, even when a cornered target touches the wall.
    // The body boundary never truncates the beam. Air shots clip to the floor.
    const strip = beamShape(actor,joints,limit)
    if (strip) attacks.push(strip)
    return {actor,attacks,index}
  }
  if (id==='2KKK') {
    // Only the descending hip attacks. The tucked legs remain vulnerable.
    attacks.push(at(tip-34,height-22,Math.min(tip+21,limit),height+19))
    return {actor,attacks,index}
  }
  const edge = Math.min(tip+8,limit)
  const depth = joints.ring?.depth ?? (move.airborneFrames ? 39 : id.endsWith('K') ? 26 : 19)
  const inner = move.airborne ? Math.max(9,tip-96) : Math.min(edge-42,69)
  if (inner<edge) attacks.push(at(inner,height-depth,edge,Math.min(-1,height+depth)))
  if (move.crossUp) {
    const [heel,h] = joints.rearToe
    attacks.push({...at(heel-9,h-21,8,h+16),rear:true})
  }
  return {actor,attacks,index}
}

// The uppercut's protection applies only against incoming air strikes.
// Include attack extensions on the exposed forearms and legs of the moving rig.
export function movingHurtboxes(actor,move=actor.move,t=actor.moveTick,airStrike=false) {
  const interval = move?.invulnerable
  if (interval && t>=interval[0] && t<=interval[1]) return []
  const protectedOn = move?.antiAirFrames
  if (airStrike && protectedOn && t>=protectedOn[0] && t<=protectedOn[1]) return []
  const {x,y,facing} = actor
  if (actor.pose==='idle' && actor.character!=='ingrid') return hurtboxes(x,y,facing,actor.crouch)
  const p = samplePose(actor)
  function cover(a,b,r) {
    return worldBox(x,y,facing,Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,
      Math.max(a[0],b[0])+r,Math.min(-1,Math.max(a[1],b[1])+r))
  }
  const boxes = [cover(p.head,p.head,24),cover(p.hip,p.collar,21),
    cover(p.frontElbow,p.frontFist,12),cover(p.rearElbow,p.rearFist,12),
    cover(p.hip,p.frontKnee,11),cover(p.hip,p.rearKnee,11),
    cover(p.frontKnee,p.frontAnkle,10),cover(p.rearKnee,p.rearAnkle,10)]
  if (actor.character==='ingrid') {
    if (actor.pose==='2HP' && actor.whiff && t>=move.startup+move.active && t<=move.total) {
      // The exposed area persists during whiff recovery, even as the arm retracts.
      boxes.push(worldBox(x,y,facing,50,-138,172,-94))
    }
    boxes.push(cover(p.frontShoulder,p.frontElbow,10),cover(p.rearShoulder,p.rearElbow,10),
      cover(p.frontAnkle,p.frontToe,8),cover(p.rearAnkle,p.rearToe,8))
  }
  return boxes
}

export function collision(body,id,move,t,defender) {
  // The observed jump-in advantage bounds contact with a standing dummy.
  // A swing higher up can still reach an airborne target.
  if (move.airborne && !move.beam && !body.foeLift && !defender && body.toLand>move.hitstun-move.landingRecovery-move.hitRange[0]) return
  const {attacks,index} = attackFrame(body,id,move,t)
  const side = Math.sign(body.foe-body.x) || body.facing
  const crossUp = side!==body.facing
  // Grabs test the opposing body, never an outstretched limb or a jumping target.
  if (move.grab) {
    if (index<0 || crossUp || defender?.actor.airborne || defender?.actor.y<0 || Math.abs(body.foe-body.x)>reach(move)) return
    return {index,tick:t,side,crossUp}
  }
  const target = defender
    ? movingHurtboxes(defender.actor,defender.move,defender.tick,move.airborne)
    : hurtboxes(body.foe,-(body.foeLift ?? 0),-side)
  if (!attacks.some(a => !!a.rear===crossUp && target.some(b => overlaps(a,b)))) return
  return {index,tick:t,side,crossUp}
}
