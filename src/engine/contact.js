import { defenderPhase, phase } from './timing.js'

export function supports(outcome,id) {
  if (outcome === 'rush') return id.length === 3 && id !== '2HK'
  if (outcome !== 'counter' && outcome !== 'punish') return true
  return id.length === 3 && id !== '2HK' && !(id === '5HK' && outcome === 'punish')
}

// Later contacts on one move use the same scaling. Canceling the first hit
// removes any following contacts, even when previewing a completed exchange.
export function contacts(actions, i) {
  const a = actions[i]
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
    if (a.move.charge) {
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
    const scale = moves === 0 ? (['counter','punish'].includes(a.outcome) ? 120 : 100)
      : Math.max(10,moves === 1 ? 100-penalty : 100-moves*10-(penalty ? 10 : 0))
    for (const e of contacts(actions,i)) {
      if (e.frame > frame) break
      damage += Math.floor(e.damage*(rushed ? Math.floor(scale*85/100) : scale)/100)
      hits++
    }
    moves++
  }
  return { hits, damage }
}

export function inspect(actions, frame) {
  const actor = actions.findLast(a => a.start <= frame)
  const impact = lastImpact(actions,frame)
  const attacker = phase(actor,frame)
  const defender = defenderPhase(impact?.action,frame)
  return {
    frame, move:attacker === 'idle' ? null : actor.id, attacker, defender,
    readyIn:actor ? Math.max(0,(actor.rush?.ready ?? actor.end)-frame) : 0,
    dummyReadyIn:impact ? Math.max(0,impact.event.until-frame) : 0,
    ...totals(actions,frame)
  }
}
