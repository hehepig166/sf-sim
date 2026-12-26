// Ticks start at zero. First active counts toward startup. Ends are exclusive.
// The dummy outcome is set by the exercise; the renderer cannot cause a hit.
const stunBonus = { hit: 0, counter: 2, punish: 4, rush: 4, block: 0, burnout: 4, whiff: 0 }

export function strike(moves, id, start, press = start, outcome = 'hit') {
  const move = moves[id]
  if (!move) throw new Error('Unsupported move ' + id)
  if (!Object.hasOwn(stunBonus,outcome)) throw new Error('Unknown contact condition')
  const whiff = outcome === 'whiff', guard = outcome === 'block' || outcome === 'burnout'
  const contact = start + move.startup - 1
  const stop = whiff ? 0 : move.hitstop
  const freeze = move.projectile ? 0 : stop
  const recovery = contact + (move.active ?? 1) + freeze
  const conditional = guard ? move.blockRecovery : whiff ? move.whiffRecovery : undefined
  const end = recovery + (conditional ?? move.recovery)
  const knockdown = !whiff && !guard && move.hit == null
  const advantage = whiff ? null : guard ? move.block + stunBonus[outcome] : knockdown ? move.knockdown
    : move.hit + stunBonus[outcome]
  return {
    id, move, press, start, contact, outcome, guard, stop, knockdown, advantage,
    resume: contact + 1 + freeze, recovery, end,
    defenderEnd: whiff ? 0 : end + advantage
  }
}

// Execution and combo legality are different. A valid cancel can leave a gap.
// The parts of the cancel window before contact and rapid chain edges are tunable.
export function cancelWindow(prev, next, policy) {
  if (prev.outcome === 'whiff' || prev.knockdown) return null
  if (prev.move.specialCancel && prev.move.confirm != null && next.special) {
    return { kind:'cancel', open:Math.max(prev.start+1, prev.contact-policy.cancelBuffer),
      ready:prev.resume, close:prev.contact+prev.move.confirm-1 }
  }
  if (prev.move.chain && next.chain) {
    return { kind:'chain', open:Math.max(prev.start+1,prev.contact-policy.chainBuffer),
      ready:prev.end-policy.chainRecoveryCut, close:prev.end-policy.chainRecoveryCut }
  }
  return null
}

export function nextWindow(prev, moves, id, policy) {
  if (!prev || prev.knockdown || prev.outcome === 'whiff' || !moves[id]) return null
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
      actions.push(strike(moves, id, 0))
      continue
    }
    const w = nextWindow(prev, moves, id, policy)
    if (!w || w.open > w.close) throw new Error('Check route timing for ' + prev.id + ' → ' + id)
    const press = Math.floor((w.open + w.close) / 2)
    actions.push(strike(moves, id, Math.max(w.ready, press), press))
  }
  return actions
}

export function phase(action, frame) {
  if (!action || frame < action.start || frame >= action.end) return 'idle'
  if (frame < action.contact) return 'startup'
  if (frame === action.contact) return 'active'
  if (frame < action.resume) return 'hitstop'
  return frame < action.recovery ? 'active' : 'recovery'
}

export function defenderPhase(hit, frame) {
  if (!hit || frame < hit.contact || frame >= hit.defenderEnd) return 'idle'
  if (frame > hit.contact && frame <= hit.contact+hit.stop) return 'hitstop'
  if (hit.knockdown) return 'knockdown'
  return hit.guard ? 'blockstun' : 'hitstun'
}

export function poseProgress(action, frame) {
  const { start, contact, resume, recovery, end } = action
  if (frame < contact) return 0.4 * (frame - start + 1) / (contact - start + 1)
  if (frame < resume) return 0.4
  if (frame < recovery) return 0.4 + 0.2 * (frame - resume + 1) / (recovery - resume + 1)
  return 0.6 + 0.4 * (frame - recovery) / (end - recovery)
}
