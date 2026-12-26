import { lastImpact } from './contact.js'
import { collision } from './geometry.js'
import { phase } from './timing.js'
import { activeIndex, actionTick, uppercutOffset } from './track.js'
import { stage } from './movement.js'

// Training estimates in source distance units. The 5LP block distance is
// documented. On hit, fit the documented close routes without a hit limit.
const recoil = {
  '5LP':[.24,.333], '2LP':[.22,.30], '2LK':[.27,.35], '5LK':[.23,.31],
  '5MP':[.13,.21], '2MP':[.18,.24], '5HP':[.22,.28], '2MK':[.19,.29]
}
const weights = [6,5,4,3,2,1]

function pushAt(impact,frame) {
  if (!impact) return 0
  const {action,event} = impact
  const elapsed = frame-event.frame-event.stop-1
  if (elapsed<0 || elapsed>=weights.length) return 0
  if (event!==action.events.at(-1)) return 0
  const distance = recoil[action.id]?.[action.guard ? 1 : 0] ??
    (action.knockdown ? .52 : action.move.airborne ? .13 : .2)
  return event.side*stage.unit*distance*weights[elapsed]/21
}

function advanceRoot(body,id,move,t) {
  if (!move.airborneFrames) return
  const delta = uppercutOffset(id,move,t).x-uppercutOffset(id,move,t-1).x
  if (delta) body.move(body.facing*delta)
}

export function stepWorld(body,actions,frame,locked) {
  const actor = actions.findLast(a => a.start <= frame)
  const state = phase(actor,frame)
  const push = pushAt(lastImpact(actions,frame),frame)
  body.step({locked,frozen:state==='hitstop',push,
    rush:state==='rush' ? frame-actor.rush.moveAt : null})
  if (actor && state!=='hitstop') advanceRoot(body,actor.id,actor.move,actionTick(actor,frame))
}

// With a passive dummy the future until the next attack connects is
// deterministic. Project the locked ticks on a copy, including pending recoil,
// then probe each active window once. Live playback follows the same steps.
export function project(body,actions,frame,start,id,move) {
  const future = body.copy()
  for (let f=frame+1;f<start;f++) stepWorld(future,actions,f,true)
  const landing = move.airborne ? body.toLand : Infinity
  const end = Math.min(landing,move.startup+move.active-1)
  const contacts = []
  for (let t=1;t<=end;t++) {
    const f = start+t-1
    if (f>frame) {
      const push = contacts.length ? 0 : pushAt(lastImpact(actions,f),f)
      future.step({locked:true,push})
      advanceRoot(future,id,move,t)
    }
    const index = activeIndex(move,t)
    if (index<0 || contacts.at(-1)?.index===index) continue
    const hit = collision(future,id,move,t)
    if (hit) contacts.push(hit)
  }
  return {landing,contacts}
}
