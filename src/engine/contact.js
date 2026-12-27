import { jabPhase, actionTick } from './track.js'
import { defenderPhase, phase } from './timing.js'

export function supports(outcome,id) {
  if (['HPHK','LPLK','4LPLK','MPMK','4KKK','22K','22KK'].includes(id)) return outcome!=='rush'
  if (outcome === 'rush') return id.length === 3 && id !== '2HK'
  if (outcome !== 'counter' && outcome !== 'punish') return true
  return id.length === 3 && id !== '2HK' && !(id === '5HK' && outcome === 'punish')
}

// Later contacts on one move use the same scaling. Canceling the first hit
// removes any following contacts, even when previewing a completed exchange.
export function contacts(actions, i) {
  const a = actions[i]
  // A released Sun Shot keeps both contacts during a super cancel.
  if (a.shotRoot && actions[i+1]?.move.super) return a.events
  const cut = a.rush?.start ?? actions[i+1]?.start ?? Infinity
  return a.events.filter(e => e.frame < cut)
}

export function lastImpact(actions, frame) {
  for (let i=actions.length-1; i>=0; i--) {
    if (actions[i].outcome === 'whiff') continue
    const event = contacts(actions,i).findLast(e => e.frame<=frame)
    if (event) return {action:actions[i],event}
  }
}

export function totals(actions, frame) {
  let hits = 0, moves = 0, damage = 0, penalty = 0, rushed = false
  for (const [i,a] of actions.entries()) {
    if (a.start > frame) break
    if (a.move.charge || a.move.passive) {
      hits = moves = damage = 0
      rushed = false
      continue
    }
    if (a.contact > frame) break
    if (a.guard || a.outcome === 'whiff') {
      hits = moves = damage = 0
      continue
    }
    if (!moves) penalty = a.move.starterPenalty
    if (a.transition === 'rush') rushed = true
    let scale = moves === 0 ? (!a.move.grab && ['counter','punish'].includes(a.outcome) ? 120 : 100)
      : Math.max(10,moves === 1 ? 100-penalty : 100-moves*10-(penalty ? 10 : 0))
    if (a.move.super) {
      if (a.move.super===3 && a.transition==='cancel' && actions[i-1].id.length>3) scale-=10
      scale = Math.max(a.move.super===1 ? 30 : 50,scale)
    }
    for (const e of contacts(actions,i)) {
      if (e.frame > frame) break
      damage += Math.floor(e.damage*(rushed ? Math.floor(scale*85/100) : scale)/100)
      hits++
    }
    moves += a.move.scalingSteps ?? 1
  }
  return { hits, damage }
}

export function dummyState(actor,impact,frame) {
  const state = defenderPhase(impact?.action,frame)
  if (state==='idle' && actor?.move.jabs) {
    const jab = jabPhase(actor.move,actionTick(actor,frame))
    if (jab) return jab
  }
  return {phase:state,left:impact ? Math.max(0,impact.event.until-frame) : 0}
}

export function inspect(actions, frame) {
  const actor = actions.findLast(a => a.start <= frame)
  const impact = lastImpact(actions,frame)
  const attacker = phase(actor,frame)
  const cpu = dummyState(actor,impact,frame)
  return {
    frame, move:attacker === 'idle' ? null : actor.id, attacker, defender:cpu.phase,
    readyIn:actor ? Math.max(0,(actor.rush?.ready ?? actor.end)-frame) : 0,
    dummyReadyIn:cpu.left,
    ...totals(actions,frame)
  }
}
