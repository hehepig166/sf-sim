import { defenderPhase, phase } from './timing.js'

// Only the opener gets a counter bonus. The listed special cases require
// crumple / air / knockdown state and are intentionally unavailable.
export function supports(outcome,id) {
  if (outcome === 'rush') return id.length === 3 && id !== '2HK'
  if (outcome !== 'counter' && outcome !== 'punish') return true
  return id.length === 3 && id !== '2HK' && !(id === '5HK' && outcome === 'punish')
}

// Grounded, non-resource routes only. Compute damage from landed attacks,
// keeping queued inputs out of the HUD until their active tick.
export function totals(actions, frame) {
  let hits = 0, damage = 0, penalty = 0
  for (const a of actions) {
    if (a.contact > frame) break
    if (a.guard || a.outcome === 'whiff') {
      hits = damage = 0
      continue
    }
    if (hits === 0) penalty = a.move.starterPenalty
    const scale = hits === 0 ? (['counter','punish'].includes(a.outcome) ? 120 : 100)
      : Math.max(10, hits === 1 ? 100 - penalty : 100 - hits*10 - (penalty ? 10 : 0))
    damage += Math.floor(a.move.damage * scale / 100)
    hits++
  }
  return { hits, damage }
}

export function inspect(actions, frame) {
  const actor = actions.findLast(a => a.start <= frame)
  const contact = actions.findLast(a => a.contact <= frame)
  const attacker = phase(actor,frame)
  const defender = defenderPhase(contact,frame)
  return {
    frame, move:attacker === 'idle' ? null : actor.id, attacker, defender,
    readyIn:actor ? Math.max(0,actor.end-frame) : 0,
    dummyReadyIn:contact ? Math.max(0,contact.defenderEnd-frame) : 0,
    ...totals(actions, frame)
  }
}
