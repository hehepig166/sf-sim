// Local action ticks count from 1, and stop while the attacker is frozen.
// Scene positions, collision probes and the pose sampler share this clock.
export function actionTick(a, frame) {
  let elapsed = frame - a.start + 1
  if (!a.move.projectile) {
    for (const e of a.events) elapsed -= Math.max(0, Math.min(e.stop,frame-e.frame))
  }
  return elapsed
}

// Scheduled CPU jabs use the same local tick for graphics, meter and traces.
export function jabPhase(move,tick) {
  const contact = move?.jabs?.find(f=>tick>=f-3 && tick<=f+7)
  if (contact==null) return
  return {phase:tick===contact ? 'active' : tick<contact ? 'startup' : 'recovery',
    tick:tick-contact+4,left:contact+8-tick}
}

export function activeIndex(move,t) {
  if (move.projectile) return t === move.startup ? 0 : -1
  return (move.hits ?? [move]).findIndex(h => t>=h.startup && t<h.startup+h.active)
}

function uppercutProgress(move,t) {
  const [lift,last] = move.airborneFrames
  if (t < lift) return .4+.05*(t-move.startup)
  if (t <= last) {
    const u = (t-lift+1)/(last-lift+2)
    return u<.5 ? .5+.2*u : .6+.3*(u-.5)
  }
  const v = (t-last-1)/move.landingRecovery
  return .8+.2*v
}

export function progressAt(move,t) {
  if (move.charge || (move.vanish && move.passive)) return Math.min(1,t/move.total)
  const {startup,active,hits} = move
  if (t<startup) return .4*t/startup
  if (move.airborneFrames) return uppercutProgress(move,t)
  const recovery = startup+(active ?? 1)
  if (t>=recovery) {
    const duration = move.airborne ? 6 : move.recovery
    return Math.min(1,.6+.4*(t-recovery)/duration)
  }
  if (hits && !move.projectile) {
    if (move.beam || hits.length>2) return .4+.2*(t-startup)/active
    const second = hits[1].startup
    return t<second ? .4+.15*(t-startup)/(second-startup) : .55+.05*(t-second)/hits[1].active
  }
  return .4+.2*(t-startup)/(active ?? 1)
}

// Original arc heights and travel, separate from the published timing.
// Sun Rise travels before the second kick.
export function riseOffset(id,move,t) {
  if (move.groundRush) {
    const [first,last] = move.groundRush
    const u = Math.max(0,Math.min(1,(t-first)/(last-first)))
    return {x:192*u*u*(3-2*u),y:0}
  }
  if (move.airborneFrames) return uppercutOffset(id,move,t)
  const [lift,last] = move.riseFrames
  const u = Math.max(0,Math.min(1,(t-lift+1)/(last-lift+2)))
  const lead = lift===move.startup ? 0 : Math.max(0,Math.min(1,(t-move.startup)/(lift-move.startup)))
  const x = lead*lead*(3-2*lead)*216+34*u*(2-u)
  const y = 4*u*(1-u)*(id==='236LK' ? 122 : 146)
  if (!move.launched || t<=53) return {x,y}
  // The hit-only follow-through carries the caster up into a free jump.
  const v = Math.min(1,(t-53)/(move.airRelease-53))
  return {x,y:y*(1-v)+210*v}
}
const arcs = { '623LP':[95,30], '623MP':[129,45], '623HP':[148,60] }
export function uppercutOffset(id,move,t) {
  const [height,travel] = arcs[id]
  const [lift,last] = move.airborneFrames
  const u = Math.max(0,Math.min(1,(t-lift+1)/(last-lift+2)))
  return {y:4*height*u*(1-u),x:travel*u*(2-u)}
}
