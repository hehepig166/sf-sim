import { jabPhase } from './track.js'
import { attackFrame, movingHurtboxes, overlaps } from './geometry.js'

// A fixed jab lets the player isolate defensive actions at different distances.
// Use the very same limb and rectangle for the contact probe and rendering.
const jab = {startup:4,active:1,recovery:7,range:1.05}
export function dummyJab(body,tick,move) {
  const state = jabPhase(move,tick)
  if (!state) return
  const root = {x:body.foe,y:0,facing:-body.facing,heading:0}
  return attackFrame(root,'5LP',jab,state.tick)
}

export function defenseAt(move,tick) {
  if (tick<1) return
  if (move.armor && tick>=move.armor[0] && tick<=move.armor[1]) return 'armor'
  if (move.parry && tick<=move.active) return 'parry'
  if (move.veil && tick>=move.veil[0] && tick<=(move.trigger ?? move.veil[1])) return 'counter'
}

export function probeDefense(body,id,move) {
  const jabs = move.impact ? [10,22] : [10]
  const contacts = jabs.filter(tick=>{
    const incoming = dummyJab(body,tick,{jabs})
    const player = attackFrame(body,id,move,tick).actor
    return defenseAt(move,tick) && incoming.attacks.some(a=>movingHurtboxes(player).some(h=>overlaps(a,h)))
  })
  const test = {...move,jabs,absorbed:contacts}
  if (!move.veil || !contacts.length) return test
  const trigger = contacts[0]
  // The precise pause after catching a strike is unknown. The residual
  // duration of each published retaliation is placed before its startup.
  const od = id==='22KK'
  const active = od ? 6 : 3, recovery = 21, total = trigger+(od ? 40 : 45)
  return {...test,passive:false,trigger,active,recovery,total,startup:total-active-recovery+1}
}
