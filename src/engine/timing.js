import { actionTick, activeIndex, progressAt } from './track.js'
import { throwDuration as captureTime } from './throws.js'
import { canJuggle, launchArc } from './juggle.js'
import { targetFor } from './targets.js'
import { withCrests } from './crests.js'

// Zero-based ticks. First active counts toward startup, ends are exclusive.
const stunBonus = { hit:0, counter:2, punish:4, rush:4, block:0, burnout:4, whiff:0 }

export function strike(moves, id, start, press = start, outcome = 'hit', options = {}) {
  let move = options.move ?? moves[id]
  if (!move) throw new Error('Unsupported move ' + id)
  if (!Object.hasOwn(stunBonus,outcome)) throw new Error('Unknown contact condition')
  if (move.grab && !['punish','whiff'].includes(outcome)) outcome = 'hit'
  const crumple = !!move.impact && (outcome==='punish' ||
    (!!move.absorbed?.length && ['hit','counter'].includes(outcome)))
  if (move.grab && outcome!=='whiff') {
    // The imported total covers a miss. Connected poses have a separate clock.
    const throwDuration = move.throwDuration ?? captureTime(move.backThrow)
    move = {...move,throwConnected:true,throwDuration,active:1,recovery:throwDuration,
      damage:outcome==='punish' ? move.punishDamage : move.damage}
  }
  const whiff = outcome === 'whiff', guard = outcome === 'block' || outcome === 'burnout'
  const release = start+move.startup-1
  const landing = options.air?.landing ?? move.startup+move.active
  const bonus = stunBonus[outcome] + (options.enhanced ? 4 : 0)
  const events = []
  let freeze = 0
  const windows = move.hits ?? [move]
  const contacts = options.contacts ?? windows.map((hit,index) => ({
    index, tick:hit.startup+(options.flight ?? 0)
  }))
  for (const {index,tick,side,crossUp,lift} of contacts) {
    const hit = windows[index]
    const frame = start+tick-1+freeze
    const late = tick-move.startup+1 >= move.lateActiveFrom
    const stop = whiff ? 0 : late ? move.lateHitstop : hit.hitstop
    if (!move.projectile) freeze += stop
    const activeEnd = start+hit.startup-1+(hit.active ?? 1)+freeze
    const stun = guard ? hit.blockstun : hit.hitstun
    const damage = late ? move.lateDamage : hit.damage
    events.push({frame,stop,activeEnd,damage,side,crossUp,
      ...(lift ? {lift,elapsed:tick-contacts[0].tick} : {}),until:stun == null ? null : frame+stop+stun+bonus})
  }
  // A confirmed heavy or OD launcher adds a fourth damage component.
  // Its exact sub-frame is unlisted. Use a follow-through after the last
  // published freeze, without adding another freeze or block window.
  if (move.finisher && !whiff && !guard && contacts.at(-1).index===windows.length-1) {
    const hit = events.at(-1)
    const frame = hit.frame+hit.stop+2
    hit.until = frame
    events.push({...hit,frame,linked:true,stop:0,damage:move.finisher,activeEnd:frame+1,until:null})
  }
  for (let i=0;i<events.length-1;i++) {
    events[i].until ??= events[i+1].frame
  }
  const first = events[0], final = events.at(-1)
  const delay = contacts.at(-1).tick-windows[contacts.at(-1).index].startup
  const recovery = move.airborne ? start+landing+freeze : release+(move.active ?? 1)+freeze
  // A later descending hit can still occur after the high shot's recovery
  // check. Charge bypasses the unheld high version's extra two ticks.
  const highShot = move.sunShot && (move.shotId ?? id)==='236HP'
  const missedCheck = highShot && !move.heldShot && (whiff || first.frame-start >= (move.shotId ? 34 : 39))
  const conditional = highShot ? (missedCheck ? move.whiffRecovery : undefined)
    : guard ? move.blockRecovery : whiff ? move.whiffRecovery : undefined
  const end = recovery + (conditional ?? move.recovery ?? move.landingRecovery)
  const partial = !whiff && contacts.at(-1).index < windows.length-1
  const knockdown = !crumple && !whiff && !guard && !!move.knockdown && !partial
  const useStun = (move.airborne && !knockdown) || partial
  const advantage = whiff ? null
    : crumple ? 21
    : useStun ? (final.until ?? final.frame+final.stop+1)-end
    : knockdown ? move.knockdown+(move.sunShot ? delay : 0)
    : (guard ? move.block : move.hit)+bonus+delay
  // Travel delays the defender's clock. Extra caster recovery cannot delay wake-up.
  const adjusted = missedCheck && !whiff ? advantage-(move.whiffRecovery-move.recovery) : advantage
  const defenderEnd = whiff ? 0 : end+adjusted
  final.until = defenderEnd
  const launch = knockdown && move.airRelease ? start+move.airRelease-1+freeze : null
  if (launch) move = {...move,launched:true}
  // Approximate the end of a limited juggle separately from wake-up.
  const caught = contacts[0].lift ?? 0
  const juggle = knockdown ? launchArc(move,contacts,defenderEnd,options.juggleCount) : null
  return {
    id, move, press, start, release, events, contact:first.frame, outcome, guard, juggle, caught,
    stop:first.stop, knockdown, crumple, advantage:adjusted, defenderEnd, recovery, end:launch ?? end, launch,
    resume:first.frame+1+(move.projectile ? 0 : first.stop)
  }
}

// Keep execution windows distinct from gapless-combo deadlines.
export function cancelWindow(prev, next, policy, frame = prev.contact) {
  if (prev.outcome === 'whiff' || prev.rush) return null
  if (next.super) {
    if (!prev.move.superConfirm || (next.super===1 && !prev.move.levelOneCancel)) return null
    const move = prev.move
    const from = move.projectile ? prev.release : prev.contact
    const hit = prev.events.findLast(e=>e.frame<=frame) ?? prev.events[0]
    const ready = move.projectile ? from+1 : hit.frame+1+hit.stop
    const close = move.beam ? ready+move.superConfirm-1 : from+move.superConfirm-1
    return {kind:'cancel',open:Math.max(prev.start+1,from-policy.cancelBuffer),ready,close}
  }
  if (prev.move.specialCancel && next.special) {
    const hit = prev.events.findLast(e => e.frame <= frame) ?? prev.events[0]
    return { kind:'cancel', open:Math.max(prev.start+1,prev.contact-policy.cancelBuffer),
      ready:hit.frame+1+hit.stop+(prev.move.cancelWait ?? 0), close:prev.contact+prev.move.confirm-1 }
  }
  if (prev.move.chain && next.chain) {
    return { kind:'chain', open:Math.max(prev.start+1,prev.contact-policy.chainBuffer),
      ready:prev.end-policy.chainRecoveryCut, close:prev.end-policy.chainRecoveryCut }
  }
  return null
}

export function nextWindow(prev, moves, id, policy) {
  if (!prev || prev.outcome === 'whiff' || !moves[id]) return null
  const target = targetFor(prev,id,moves,policy)
  if (target) return target.window
  if (prev.move.charge) return null
  if (moves[id].grab) return null
  const next = { ...moves[id], special:id.length > 3 }
  const juggle = canJuggle(prev.juggle,next)
  const deadline = (juggle ? prev.juggle.land : prev.defenderEnd) - next.startup
  const cancel = cancelWindow(prev, next, policy)
  const w = cancel ?? { kind:'link', open:prev.end-policy.linkBuffer, ready:prev.end, close:deadline }
  if (prev.knockdown && !cancel && !juggle) return null
  if (deadline < w.ready) return null
  return { ...w, close:Math.min(w.close,deadline) }
}

export function preview(moves, route, policy) {
  const actions = []
  for (const id of route) {
    const prev = actions.at(-1)
    if (!prev) {
      const move = withCrests(moves[id],policy.initialCrests ?? 0)
      actions.push(strike(moves,id,0,0,'hit',{move}))
      continue
    }
    const w = nextWindow(prev,moves,id,policy)
    if (!w || w.open > w.close) throw new Error('Check route timing for '+prev.id+' → '+id)
    const press = Math.floor((w.open+w.close)/2)
    const target = targetFor(prev,id,moves,policy)
    const action = strike(moves,id,Math.max(w.ready,press),press,'hit',{
      move:target?.move,juggleCount:prev.juggle?.count})
    if (target) action.target = target.key
    actions.push({...action,transition:w.kind})
  }
  return actions
}

export function phase(a, frame) {
  if (a?.rush && frame >= a.rush.start) {
    if (frame < a.rush.moveAt) return 'hitstop'
    return frame < a.rush.end ? 'rush' : 'idle'
  }
  if (!a || frame < a.start || frame >= a.end) return 'idle'
  if (a.move.veil && frame>=a.start+a.move.veil[0]-1 && frame<a.start+(a.move.trigger ?? a.move.veil[1])) return 'parry'
  if (a.move.parry && frame<a.recovery) return 'parry'
  if (a.move.vanish && a.move.passive && frame<a.recovery) return frame<a.release ? 'startup' : 'evade'
  if (a.move.charge) return frame<a.recovery ? 'charge' : 'recovery'
  const t = actionTick(a,frame)
  if (t < a.move.startup) return 'startup'
  if (a.move.throwConnected && frame>a.contact) return 'throwing'
  if (!a.move.projectile && a.events.some(e => frame>e.frame && frame<=e.frame+e.stop)) return 'hitstop'
  if (frame >= a.recovery) return 'recovery'
  if (activeIndex(a.move,t) >= 0) return 'active'
  return t<a.move.startup+(a.move.active ?? 1) ? 'startup' : 'recovery'
}

export function defenderPhase(hit, frame) {
  if (!hit || frame < hit.contact || hit.outcome === 'whiff') return 'idle'
  const event = hit.events.findLast(e => e.frame <= frame)
  if (frame >= event.until) return 'idle'
  if (hit.rush && frame >= hit.rush.start && frame < hit.rush.moveAt) return 'hitstop'
  if (frame > event.frame && frame <= event.frame+event.stop) return 'hitstop'
  if (hit.move.grab && frame<hit.end) return 'captured'
  if (hit.crumple) return 'crumple'
  if (hit.knockdown && event === hit.events.at(-1)) return 'knockdown'
  return hit.guard ? 'blockstun' : 'hitstun'
}

export function poseProgress(a, frame) {
  if (frame >= a.end) return 1
  if (a.move.charge) return Math.min(.5,(frame-a.start+1)/a.move.total)+Math.max(0,.5-(a.end-frame-1)/a.move.total)
  const t = actionTick(a,frame)
  if (frame >= a.recovery && !a.move.airborne && !a.move.airborneFrames) {
    return .6+.4*(frame-a.recovery)/(a.end-a.recovery)
  }
  return progressAt(a.move,t)
}
