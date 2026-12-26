import { targetFor } from './targets.js'

// Zero-based ticks. First active counts toward startup, ends are exclusive.
const stunBonus = { hit:0, counter:2, punish:4, rush:4, block:0, burnout:4, whiff:0 }

export function strike(moves, id, start, press = start, outcome = 'hit', options = {}) {
  const move = options.move ?? moves[id]
  if (!move) throw new Error('Unsupported move ' + id)
  if (!Object.hasOwn(stunBonus,outcome)) throw new Error('Unknown contact condition')
  const whiff = outcome === 'whiff', guard = outcome === 'block' || outcome === 'burnout'
  const release = start+move.startup-1
  const landing = options.air?.landing ?? move.startup+move.active
  const delay = options.air?.delay ?? options.flight ?? 0
  const bonus = stunBonus[outcome] + (options.enhanced ? 4 : 0)
  const events = []
  let freeze = 0
  for (const hit of move.hits ?? [move]) {
    const rowStart = start+hit.startup-1
    if (move.airborne && (rowStart >= start+landing || rowStart+hit.active <= release+delay)) continue
    const frame = Math.max(rowStart,release+delay)+freeze
    const stop = whiff ? 0 : hit.hitstop
    if (!move.projectile) freeze += stop
    const activeEnd = rowStart+(hit.active ?? 1)+freeze
    const stun = guard ? hit.blockstun : hit.hitstun
    events.push({frame,stop,activeEnd,damage:hit.damage,until:stun == null ? null : frame+stop+stun+bonus})
  }
  const first = events[0], final = events.at(-1)
  const recovery = move.airborne ? start+landing+freeze : release+(move.active ?? 1)+freeze
  const conditional = guard ? move.blockRecovery : whiff ? move.whiffRecovery : undefined
  const end = recovery + (conditional ?? move.recovery ?? move.landingRecovery)
  const knockdown = !whiff && !guard && !!move.knockdown
  const advantage = whiff ? null : move.airborne ? final.until-end : knockdown ? move.knockdown
    : (guard ? move.block : move.hit)+bonus+delay
  const defenderEnd = whiff ? 0 : end+advantage
  final.until = defenderEnd
  return {
    id, move, press, start, release, events, contact:first.frame, outcome, guard,
    stop:first.stop, knockdown, advantage, defenderEnd, recovery, end,
    resume:first.frame+1+(move.projectile ? 0 : first.stop)
  }
}

// Keep execution windows distinct from gapless-combo deadlines.
export function cancelWindow(prev, next, policy, frame = prev.contact) {
  if (prev.outcome === 'whiff' || prev.knockdown || prev.rush) return null
  if (prev.move.specialCancel && next.special) {
    const hit = prev.events.findLast(e => e.frame <= frame) ?? prev.events[0]
    return { kind:'cancel', open:Math.max(prev.start+1,prev.contact-policy.cancelBuffer),
      ready:hit.frame+1+hit.stop, close:prev.contact+prev.move.confirm-1 }
  }
  if (prev.move.chain && next.chain) {
    return { kind:'chain', open:Math.max(prev.start+1,prev.contact-policy.chainBuffer),
      ready:prev.end-policy.chainRecoveryCut, close:prev.end-policy.chainRecoveryCut }
  }
  return null
}

export function nextWindow(prev, moves, id, policy) {
  if (!prev || prev.knockdown || prev.outcome === 'whiff' || !moves[id]) return null
  const target = targetFor(prev,id,moves,policy)
  if (target) return target.window
  const next = { ...moves[id], special:id.length > 3 }
  const deadline = prev.defenderEnd - next.startup
  const cancel = cancelWindow(prev, next, policy)
  const w = cancel ?? { kind:'link', open:prev.end-policy.linkBuffer, ready:prev.end, close:deadline }
  if (deadline < w.ready) return null
  return { ...w, close:Math.min(w.close,deadline) }
}

export function preview(moves, route, policy) {
  const actions = []
  for (const id of route) {
    const prev = actions.at(-1)
    if (!prev) {
      actions.push(strike(moves,id,0))
      continue
    }
    const w = nextWindow(prev,moves,id,policy)
    if (!w || w.open > w.close) throw new Error('Check route timing for '+prev.id+' → '+id)
    const press = Math.floor((w.open+w.close)/2)
    const target = targetFor(prev,id,moves,policy)
    const action = strike(moves,id,Math.max(w.ready,press),press,'hit',{move:target?.move})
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
  if (frame < a.release) return 'startup'
  if (a.move.projectile) return frame === a.release ? 'active' : 'recovery'
  if (frame >= a.recovery) return 'recovery'
  const event = a.events.findLast(e => e.frame<=frame)
  if (!event) return 'active'
  if (frame > event.frame && frame <= event.frame+event.stop) return 'hitstop'
  return frame < event.activeEnd ? 'active' : 'startup'
}

export function defenderPhase(hit, frame) {
  if (!hit || frame < hit.contact || hit.outcome === 'whiff') return 'idle'
  const event = hit.events.findLast(e => e.frame <= frame)
  if (frame >= event.until) return 'idle'
  if (hit.rush && frame >= hit.rush.start && frame < hit.rush.moveAt) return 'hitstop'
  if (frame > event.frame && frame <= event.frame+event.stop) return 'hitstop'
  if (hit.knockdown) return 'knockdown'
  return hit.guard ? 'blockstun' : 'hitstun'
}

export function poseProgress(a, frame) {
  const { start, release, recovery, end, events } = a
  if (frame < release) return .4*(frame-start+1)/(release-start+1)
  if (frame >= recovery) return .6+.4*(frame-recovery)/(end-recovery)
  if (a.move.projectile) return .4
  const event = events.findLast(e => e.frame<=frame) ?? events[0]
  const begin = event === events[0] ? .4 : .55
  const finish = event === events.at(-1) ? .6 : .55
  const resume = event.frame+event.stop
  if (frame <= resume) return begin
  const until = event === events.at(-1) ? recovery : events[1].frame
  return begin+(finish-begin)*(frame-resume)/(until-resume)
}
