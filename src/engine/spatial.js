import { positionThrow } from './throws.js'
import { vanishShift } from './ingrid-actions.js'
import { lastImpact } from './contact.js'
import { shotBox, shotLifetime } from './sun-shot.js'
import { collision, hurtboxes, overlaps } from './geometry.js'
import { phase } from './timing.js'
import { activeIndex, actionTick, riseOffset } from './track.js'
import { stage } from './movement.js'

// Training estimates in source distance units. The 5LP block distance is
// documented. On hit, fit the documented close routes without a hit limit.
const recoil = {
  '5LP':[.24,.333], '2LP':[.22,.30], '2LK':[.27,.35], '5LK':[.23,.31],
  '5MP':[.13,.21], '2MP':[.18,.24], '5HP':[.22,.28], '2MK':[.19,.29]
}
const weights = [6,5,4,3,2,1]

// The comparisons measure the final gap. Include the caster's remaining
// travel so her recovery doesn't eat the knockback. Keep launchers close
// for the aerial follow-up, and let a new hit replace the remaining drift.
function spacingPush(body,action,event,elapsed) {
  const {id,move,guard,launch} = action
  const duration = guard ? 6 : launch ? 54 : 24
  if (elapsed>=duration) return 0
  const remaining = move.riseFrames && !launch
    ? riseOffset(id,move,move.total).x-riseOffset(id,move,actionTick(action,event.frame)).x : 0
  const distance = stage.unit*(guard ? move.spacing.block : move.spacing.hit)+remaining
  const curve = t => launch ? t**4 : t*(2-t)
  const delta = distance*(curve((elapsed+1)/duration)-curve(elapsed/duration))
  // On block excess push returns to the attacker. Knockdown ends at the wall.
  return event.side*(guard ? delta : Math.min(delta,stage.edge-event.side*body.foe))
}

function pushAt(body,impact,frame) {
  if (!impact || impact.action.move.grab) return 0
  const {action,event} = impact
  const elapsed = frame-event.frame-event.stop-1
  if (elapsed<0 || event!==action.events.at(-1)) return 0
  if (action.juggle?.carry) {
    const duration = Math.min(28,action.juggle.land-event.frame-event.stop-1)
    if (elapsed>=duration) return 0
    const delta = action.juggle.carry*stage.unit*(2*(duration-elapsed)-1)/duration**2
    return event.side*Math.min(delta,stage.edge-event.side*body.foe)
  }
  if (action.move.spacing && (action.guard || action.knockdown) && (!action.juggle || action.launch)) {
    return spacingPush(body,action,event,elapsed)
  }
  if (elapsed>=weights.length) return 0
  const distance = action.move.impact ? (action.crumple ? .15 : action.guard ? 1.2 : 1.85) : recoil[action.id]?.[action.guard ? 1 : 0] ??
    (action.knockdown ? .52 : action.move.airborne ? .13 : .2)
  return event.side*stage.unit*distance*weights[elapsed]/21
}

function advanceRoot(body,id,move,t,connected) {
  // Rush normals keep a short taper of momentum. The profile is estimated.
  if (move.rushCarry && t<=8) body.move(body.facing*move.rushCarry*(9-t)/8)
  if (move.vanish) {
    if (t===move.invulnerable[1]+1) body.move(body.facing*vanishShift(move,body.gap))
    return
  }
  if (!move.airborneFrames && !move.riseFrames && !move.groundRush) return
  const delta = riseOffset(id,move,t).x-riseOffset(id,move,t-1).x
  // A connected advancing strike carries the opponent through the next
  // active window. A miss still stops against the standing body.
  if (delta) body.move(body.facing*delta,move.spacing && connected ? 1 : 0)
}

// The launch arc is an approximation. Keep its clock frozen during a
// follow-up's hitstop so the displayed dummy and the contact probe agree.
function launchHeight(actions,frame,impact=lastImpact(actions,frame)) {
  // A limited juggle begins on the last hit. Hold the incoming height
  // through freeze, then drop to the floor before an airborne hip bounce.
  if (impact?.event.lift || impact?.action.juggle || (impact?.action.caught && !impact.action.launch)) {
    const {action:a,event:e} = impact
    const start = e.frame+e.stop
    const fall = e.lift ? Math.max(1,5-e.elapsed) : 0
    if (frame<start+fall && fall) return e.lift*Math.min(1,(start+fall-frame)/fall)
    if (!a.juggle || e!==a.events.at(-1) || frame>=a.juggle.land) return 0
    const rise = start+fall
    const u = Math.max(0,(frame-rise)/(a.juggle.land-rise))
    return 4*u*(1-u)*a.juggle.height
  }
  return 0
}

export function stepWorld(body,actions,frame,locked) {
  const impact = lastImpact(actions,frame)
  body.foeLift = launchHeight(actions,frame,impact)
  const actor = actions.findLast(a => a.start <= frame)
  const state = phase(actor,frame)
  const push = pushAt(body,impact,frame)
  // A buffered action can start on the release tick. Finish the capture
  // first, so its new facing also applies to the first walk or jump.
  positionThrow(body,impact?.action,frame)
  body.step({locked:locked || actor?.launch===frame,frozen:state==='hitstop',push,
    rush:state==='rush' ? frame-actor.rush.moveAt : null})
  if (actor?.launch===frame) {
    // Enter the ordinary air input path on the first actionable tick.
    body.takeoff(0)
    body.jump.age = 16
    body.heading = 1
    body.pose = 'jump'
    body.y = body.jumpPoint(body.jump.age).y
    body.progress = (body.jump.age-body.rates.jumpPrep)/body.rates.jumpAir
    return
  }
  if (actor?.launch && frame>actor.launch) return
  if (actor && state!=='hitstop') {
    advanceRoot(body,actor.id,actor.move,actionTick(actor,frame),actor.outcome!=='whiff' && frame>actor.contact)
  }
}

function beforeStart(body,actions,frame,start) {
  const future = body.copy()
  for (let f=frame+1;f<start;f++) stepWorld(future,actions,f,true)
  const previous = actions.at(-1)
  if (start>frame && previous?.end===start) positionThrow(future,previous,start)
  return future
}

// Resolve the release position after pending recoil, then let the projectile
// move independently of the hands, even after the attacker recovers.
export function projectShot(body,actions,frame,start,id,move) {
  const future = beforeStart(body,actions,frame,start)
  for (let t=1;t<=move.startup;t++) {
    const f = start+t-1
    if (f>frame) future.step({locked:true,push:pushAt(future,lastImpact(actions,f),f)})
  }
  return shotFlight(future.snapshot(),id,move,actions,start+move.startup-1)
}

export function shotFlight(root,id,move,actions,release) {
  const life = shotLifetime(root,id,move)
  const active = actions.filter(a=>a.shotRoot && a.defenderEnd>release)
  const probe = {...root}
  for (let flight=0;flight<life;flight++) {
    // The earlier shot can push the target away or knock it down while
    // this one is in flight. Both casts keep their own release position.
    const frame = release+flight
    const prior = active.length && lastImpact(active,frame)
    if (prior) {
      if (flight) {
        const push = pushAt(probe,prior,frame)
        probe.foe = Math.max(-stage.edge,Math.min(stage.edge,probe.foe+push))
      }
      const {action,event} = prior
      if (action.knockdown && event===action.events.at(-1) && frame<event.until) continue
    }
    const target = hurtboxes(probe.foe,-root.foeLift,-root.facing)
    const rect = shotBox(root,id,flight,move)
    if (rect && target.some(box=>overlaps(rect,box))) return {root,flight,life}
  }
  return {root,life}
}

// With a passive dummy the future until the next attack connects is
// deterministic. Project the locked ticks on a copy, including pending recoil,
// then probe each active window once. Live playback follows the same steps.
export function project(body,actions,frame,start,id,move) {
  const future = beforeStart(body,actions,frame,start)
  const landing = move.airborne ? future.toLand-Number(start>frame) : Infinity
  const end = Math.min(landing,move.startup+move.active-1)
  const contacts = []
  for (let t=1;t<=end;t++) {
    const f = start+t-1
    if (f>frame) {
      const push = contacts.length ? 0 : pushAt(future,lastImpact(actions,f),f)
      future.step({locked:true,push})
      advanceRoot(future,id,move,t,contacts.length>0)
    }
    const index = activeIndex(move,t)
    if (index<0 || contacts.at(-1)?.index===index) continue
    const first = contacts[0]
    // Once a strike takes over the flight, advance from its catch height
    // on unfrozen ticks, just as live playback does after the first stop.
    future.foeLift = first?.lift ? first.lift*Math.max(0,1-(t-first.tick)/5) : launchHeight(actions,f)
    const hit = collision(future,id,move,t)
    if (hit) contacts.push(future.foeLift ? {...hit,lift:future.foeLift} : hit)
  }
  return {landing,contacts}
}
